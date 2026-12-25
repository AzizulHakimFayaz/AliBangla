import type { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { verifyAccessToken, type AccessTokenPayload } from '../lib/tokens.js';

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
      trustedClientIp?: string;
      isTrustedBff?: boolean;
    }
  }
}

export function bffContext(req: Request, _res: Response, next: NextFunction) {
  const bffHeader = req.header('x-bff-secret');
  if (bffHeader) {
    const a = Buffer.from(bffHeader, 'utf8');
    const b = Buffer.from(env.BFF_SHARED_SECRET, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      req.isTrustedBff = true;
      const clientIp = req.header('x-client-ip')?.trim();
      if (clientIp) req.trustedClientIp = clientIp;
    }
  }
  if (!req.trustedClientIp) {
    req.trustedClientIp = req.ip || '127.0.0.1';
  }
  next();
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    req.user = await verifyAccessToken(header.slice(7));
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired access token' });
  }
}

export function requireRole(...roles: Array<'buyer' | 'seller' | 'admin'>) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden for your account role' });
      return;
    }
    next();
  };
}

export function requireVerifiedEmail(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.emailVerified) {
    res.status(403).json({ error: 'Please verify your email address to perform this action' });
    return;
  }
  next();
}
