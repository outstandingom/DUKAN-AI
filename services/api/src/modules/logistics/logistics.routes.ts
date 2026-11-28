import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { SupabaseRepository } from '../../db/supabase-repo.ts';

export function createLogisticsRouter(store: CommerceStore, repo = new SupabaseRepository()): Router {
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
  router.post('/assignments/:id/accept', (req, res) => {
    const job = store.deliveryAssignments.find((a) => a.id === req.params.id);
    if (!job) return res.status(404).json({ error: 'Assignment not found' });

    const partnerId = req.body?.courierPartnerId || 'cour-1';
    const partner = store.courierPartners.find((p) => p.id === partnerId);
    if (!partner) return res.status(404).json({ error: 'Courier partner not found' });

    job.courierPartnerId = partner.id;
    job.courierName = partner.displayName;
    job.providerMode = partner.partnerType === 'third_party_api' ? 'third_party_api' : 'independent';
    job.status = 'assigned';
    res.json({ assignment: job });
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
