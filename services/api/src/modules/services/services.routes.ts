import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';

export function createServicesRouter(store: CommerceStore): Router {
  const router = Router();

  // Discover local services (e.g. "electrician near me available today")
  router.get('/', (req, res) => {
    const q = String(req.query.q ?? '').toLowerCase().trim();
    const availableOnly = req.query.availableToday === 'true';

    const items = store.serviceOfferings.filter((s) => {
      if (availableOnly && !s.availableToday) return false;
      if (!q) return true;
      return (
        s.category.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.providerName.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q)
      );
    });
    res.json({ services: items });
  });

  router.get('/bookings', (_req, res) => res.json({ bookings: store.serviceBookings }));

  router.post('/bookings', (req, res) => {
    const { serviceId, scheduledSlot, address, customerId } = req.body ?? {};
    const srv = store.serviceOfferings.find((s) => s.id === serviceId);
    if (!srv) return res.status(404).json({ error: 'Service offering not found' });

    const booking = {
      id: `bk-${Date.now()}`,
      bookingCode: `SRV-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: customerId || 'cust-1',
      serviceId: srv.id,
      serviceTitle: srv.title,
      providerBusinessId: srv.providerBusinessId,
      providerName: srv.providerName,
      scheduledSlot: scheduledSlot || 'Today, 5:00 PM - 6:00 PM',
      address: address || 'Arera Colony, Bhopal',
      estimatedFee: srv.baseVisitFee,
      status: 'confirmed' as const,
      createdAt: new Date().toISOString(),
    };
    store.serviceBookings.unshift(booking);
    res.status(201).json({ booking });
  });

  return router;
}
