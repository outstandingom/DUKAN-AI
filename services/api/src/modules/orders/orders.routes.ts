import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { SupabaseRepository } from '../../db/supabase-repo.ts';
import { AuthService, extractBearerToken } from '../auth/auth.service.ts';
import { OrderService } from './order.service.ts';

export function createOrdersRouter(
  store: CommerceStore,
  orderService = new OrderService(),
  authService = new AuthService(),
  repo = new SupabaseRepository()
): Router {
  const router = Router();

  router.get('/', (_req, res) => res.json({ orders: store.orders }));

  router.post('/', async (req, res) => {
    try {
      let customerId = req.body?.customerId as string | undefined;
      const token = extractBearerToken(req.headers.authorization);
      if (token) {
        try {
          const user = await authService.getUserFromToken(token);
          customerId = user.id;
        } catch {
          // Allow guest checkout fallback if token is invalid/expired
        }
      }
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      const deliveryPartner = req.body?.deliveryPartner as string | undefined;
      const deliveryFee = Number(req.body?.deliveryFee) || 0;
      const created = orderService.createOrder(store, { customerId, items, deliveryPartner, deliveryFee });
      for (const ord of created) void repo.persistOrder(ord);
      res.status(201).json({ orders: created });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Retailer accepts, rejects, or dispatches a B2C order (and dispatches to courier pool)
  router.post('/:id/status', (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const status = req.body?.status;
    if (!['accepted', 'rejected', 'dispatched', 'delivered'].includes(status)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    order.status = status;
    if (status === 'accepted') {
      store.deliveryAssignments.unshift({
        id: `del-${Date.now()}`,
        assignmentCode: `DEL-${Math.floor(500 + Math.random() * 499)}`,
        sourceType: 'b2c_order',
        sourceId: order.id,
        courierPartnerId: null,
        courierName: null,
        providerMode: 'independent',
        pickupAddress: `${order.shopName}, Bhopal`,
        dropoffAddress: 'Customer Address, Bhopal',
        payoutInr: 45,
        status: 'open',
        podOtp: String(Math.floor(1000 + Math.random() * 9000)),
        createdAt: new Date().toISOString(),
      });
    }
    res.json({ order });
  });

  return router;
}
