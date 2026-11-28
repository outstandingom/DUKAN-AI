import type { NextFunction, Request, Response } from 'express';
import { AuthService, extractBearerToken } from './auth.service.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    email?: string;
    fullName: string;
    role: string;
  };
}

const authService = new AuthService();

/**
 * Verifies Supabase Bearer JWT and attaches `req.authUser`.
 * Returns 401 when missing or invalid.
 */
export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required: missing Bearer token' });
    }
    const user = await authService.getUserFromToken(token);
    req.authUser = user;
    next();
  } catch (err) {
    res.status(401).json({ error: (err as Error).message || 'Invalid or expired token' });
  }
}

/**
 * Enforces role-based access control on authenticated requests.
 * Returns 403 if the authenticated user does not hold one of `allowedRoles`.
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      return res.status(403).json({
        error: `Forbidden: requires role [${allowedRoles.join(', ')}], got '${req.authUser.role}'`,
      });
    }
    next();
  };
}
