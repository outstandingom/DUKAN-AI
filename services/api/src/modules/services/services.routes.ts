import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { SupabaseRepository } from '../../db/supabase-repo.ts';

export function createServicesRouter(store: CommerceStore, repo = new SupabaseRepository()): Router {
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

  // Register a new local service offering (Service Provider flow)
  router.post('/', (req, res) => {
    const { providerName, category, title, locality, baseVisitFee } = req.body ?? {};
    if (!title || !category) {
      return res.status(400).json({ error: 'title and category are required' });
    }
    const offering = {
      id: `srv-${Date.now()}`,
      providerBusinessId: 'biz-ramesh',
      providerName: String(providerName || 'City Verified Pro').trim(),
      category,
      title: String(title).trim(),
      locality: String(locality || 'Arera Colony').trim(),
      distanceKm: 0.9,
      baseVisitFee: Number(baseVisitFee) || 199,
      availableToday: true,
      verificationStatus: 'verified' as const,
    };
    store.serviceOfferings.unshift(offering);
    res.status(201).json({ service: offering });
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
    void repo.persistServiceBooking(booking);
    res.status(201).json({ booking });
  });

  return router;
}
