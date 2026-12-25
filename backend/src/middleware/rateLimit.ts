import rateLimit from 'express-rate-limit';
import type { Request } from 'express';

const keyGenerator = (req: Request) => req.trustedClientIp || req.ip || '127.0.0.1';

export const generalApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator,
  message: { error: 'Upload rate limit exceeded. Please wait a few minutes.' },
});
