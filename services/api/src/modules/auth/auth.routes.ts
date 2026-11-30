import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { AuthService, extractBearerToken } from './auth.service.ts';

export function createAuthRouter(store?: CommerceStore, authService = new AuthService(store)): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim();
      const password = String(req.body?.password ?? '');
      if (!email || password.length < 6) {
        return res.status(400).json({ error: 'Valid email and password (min 6 chars) are required' });
      }
      const result = await authService.register({
        email,
        password,
        fullName: String(req.body?.fullName ?? '').trim(),
        phoneNumber: String(req.body?.phoneNumber ?? '').trim(),
        role: req.body?.role,
        shopName: req.body?.shopName ? String(req.body.shopName).trim() : undefined,
        locality: req.body?.locality ? String(req.body.locality).trim() : undefined,
        address: req.body?.address ? String(req.body.address).trim() : undefined,
        lat: req.body?.lat !== undefined ? Number(req.body.lat) : undefined,
        lng: req.body?.lng !== undefined ? Number(req.body.lng) : undefined,
        vehicleType: req.body?.vehicleType,
        serviceCategory: req.body?.serviceCategory,
        baseVisitFee: req.body?.baseVisitFee !== undefined ? Number(req.body.baseVisitFee) : undefined,
      });
      res.status(201).json(result);
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg.includes('not configured') ? 503 : 400).json({ error: msg });
    }
  });

  router.post('/demo-login', async (req, res) => {
    try {
      const role = String(req.body?.role ?? 'customer').trim();
      const customName = req.body?.fullName ? String(req.body.fullName).trim() : undefined;
      const result = await authService.demoLogin(role, customName);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  router.post('/login', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim();
      const password = String(req.body?.password ?? '');
      if (!email && req.body?.role) {
        return res.json(await authService.demoLogin(String(req.body.role)));
      }
      if (!email) return res.status(400).json({ error: 'Email or role is required' });
      res.json(await authService.login(email, password));
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg.includes('not configured') ? 503 : 401).json({ error: msg });
    }
  });

  router.get('/me', async (req, res) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      if (!token) return res.status(401).json({ error: 'Missing Bearer token' });
      res.json({ user: await authService.getUserFromToken(token) });
    } catch (err) {
      res.status(401).json({ error: (err as Error).message });
    }
  });

  router.post('/logout', async (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    if (token) await authService.logout(token);
    res.json({ ok: true });
  });

  return router;
}
