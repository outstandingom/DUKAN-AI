import { Router } from 'express';
import { AuthService, extractBearerToken } from './auth.service.ts';

export function createAuthRouter(authService = new AuthService()): Router {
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
      });
      res.status(201).json(result);
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg.includes('not configured') ? 503 : 400).json({ error: msg });
    }
  });

  router.post('/login', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim();
      const password = String(req.body?.password ?? '');
      if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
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
