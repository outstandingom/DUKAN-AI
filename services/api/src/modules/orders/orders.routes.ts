import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { AuthService, extractBearerToken } from '../auth/auth.service.ts';
import { OrderService } from './order.service.ts';

export function createOrdersRouter(
  store: CommerceStore,
  orderService = new OrderService(),
  authService = new AuthService()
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
      res.status(201).json({ orders: orderService.createOrder(store, { customerId, items }) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  return router;
}
