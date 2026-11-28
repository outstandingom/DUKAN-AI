import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { requireAuth, requireRole } from '../auth/rbac.middleware.ts';

export function createAdminRouter(store: CommerceStore): Router {
  const router = Router();
  router.use(requireAuth, requireRole('admin'));

  router.get('/overview', (_req, res) => {
    res.json({
      businesses: store.businesses,
      disputes: store.disputes,
      commissions: store.commissions,
      stats: {
        totalBusinesses: store.businesses.length,
        pendingVerifications: store.businesses.filter((b) => b.verificationStatus === 'pending').length,
        b2cOrders: store.orders.length,
        b2bProcurements: store.procurementRequests.length,
        serviceBookings: store.serviceBookings.length,
        openDeliveries: store.deliveryAssignments.filter((d) => d.status !== 'delivered').length,
      },
    });
  });

  router.post('/businesses/:id/verify', (req, res) => {
    const biz = store.businesses.find((b) => b.id === req.params.id);
    if (!biz) return res.status(404).json({ error: 'Business not found' });
    biz.verificationStatus = req.body?.status === 'suspended' ? 'suspended' : 'verified';
    res.json({ business: biz });
  });

  router.post('/disputes/:id/resolve', (req, res) => {
    const d = store.disputes.find((x) => x.id === req.params.id);
    if (!d) return res.status(404).json({ error: 'Dispute not found' });
    d.status = 'resolved';
    res.json({ dispute: d });
  });

  return router;
}
