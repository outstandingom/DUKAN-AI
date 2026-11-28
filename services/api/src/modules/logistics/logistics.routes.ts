import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { SupabaseRepository } from '../../db/supabase-repo.ts';
import { ThreePlService, type ThreePlProvider } from './threepl.service.ts';

export function createLogisticsRouter(
  store: CommerceStore,
  repo = new SupabaseRepository(),
  threePl = new ThreePlService()
): Router {
  const router = Router();

  router.get('/partners', (_req, res) => res.json({ partners: store.courierPartners }));

  // Register an independent delivery partner
  router.post('/partners', (req, res) => {
    const displayName = String(req.body?.displayName ?? '').trim();
    const vehicleType = String(req.body?.vehicleType ?? 'bike').trim();
    if (!displayName) return res.status(400).json({ error: 'displayName is required' });

    const partner = {
      id: `cour-${Date.now()}`,
      partnerType: 'independent' as const,
      providerName: 'internal' as const,
      displayName,
      vehicleType,
      city: 'Bhopal',
      isAvailable: true,
      totalEarningsInr: 0,
    };
    store.courierPartners.unshift(partner);
    res.status(201).json({ partner });
  });

  router.get('/assignments', (_req, res) => {
    res.json({ assignments: store.deliveryAssignments });
  });

  // Accept via independent partner OR dispatch via 3PL API (Porter / Dunzo / Shadowfax)
  router.post('/assignments/:id/accept', async (req, res) => {
    try {
      const job = store.deliveryAssignments.find((a) => a.id === req.params.id);
      if (!job) return res.status(404).json({ error: 'Assignment not found' });

      const partnerId = req.body?.courierPartnerId || 'cour-1';
      const partner = store.courierPartners.find((p) => p.id === partnerId);
      if (!partner) return res.status(404).json({ error: 'Courier partner not found' });

      job.courierPartnerId = partner.id;
      job.courierName = partner.displayName;
      job.providerMode = partner.partnerType === 'third_party_api' ? 'third_party_api' : 'independent';
      job.status = 'assigned';

      let threePlDispatch = null;
      if (partner.partnerType === 'third_party_api' && partner.providerName !== 'internal') {
        threePlDispatch = await threePl.dispatch(partner.providerName as ThreePlProvider, job);
      }

      void repo.persistDeliveryAssignment(job);
      res.json({ assignment: job, threePlDispatch });
    } catch (err) {
      res.status(502).json({ error: (err as Error).message });
    }
  });

  // 3PL Webhook Callback (Porter / Shadowfax / Dunzo live status updates)
  router.post('/3pl/webhook', (req, res) => {
    const secret = req.headers['x-webhook-secret'] as string | undefined;
    if (!threePl.verifyWebhookSecret(secret)) {
      return res.status(401).json({ error: 'Invalid 3PL webhook secret' });
    }
    const { assignmentCode, status } = req.body ?? {};
    const job = store.deliveryAssignments.find((a) => a.assignmentCode === assignmentCode);
    if (!job) return res.status(404).json({ error: 'Assignment not found' });

    if (['assigned', 'picked_up', 'in_transit', 'delivered', 'failed'].includes(status)) {
      job.status = status;
      if (status === 'delivered') job.deliveredAt = new Date().toISOString();
      void repo.persistDeliveryAssignment(job);
    }
    res.json({ ok: true, assignment: job });
  });

  router.post('/assignments/:id/pickup', (req, res) => {
    const job = store.deliveryAssignments.find((a) => a.id === req.params.id);
    if (!job) return res.status(404).json({ error: 'Assignment not found' });
    job.status = 'picked_up';
    res.json({ assignment: job });
  });

  router.post('/assignments/:id/deliver', (req, res) => {
    const job = store.deliveryAssignments.find((a) => a.id === req.params.id);
    if (!job) return res.status(404).json({ error: 'Assignment not found' });

    job.status = 'delivered';
    job.deliveredAt = new Date().toISOString();
    void repo.persistDeliveryAssignment(job);
    const partner = store.courierPartners.find((p) => p.id === job.courierPartnerId);
    if (partner) partner.totalEarningsInr += job.payoutInr;

    res.json({ assignment: job, partner });
  });

  return router;
}
