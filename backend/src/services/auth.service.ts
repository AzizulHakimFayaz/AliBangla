import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../db/index.js';
import { authTokens, refreshTokens, sellerProfiles, users } from '../db/schema.js';
import { env } from '../config/env.js';
import { newId } from '../lib/ids.js';
import { sendMail } from '../lib/mailer.js';
import { generateOpaqueToken, hashToken, signAccessToken } from '../lib/tokens.js';
import { HttpError } from '../middleware/errorHandler.js';
import { recomputeSellerVerificationLevel } from './verifications.service.js';

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const REFRESH_GRACE_MS = 15 * 1000;

export async function issueSession(user: typeof users.$inferSelect) {
  const accessToken = await signAccessToken({
    sub: user.id,
    role: user.role,
    emailVerified: Boolean(user.emailVerified),
  });
  const { raw: refreshToken, hash } = generateOpaqueToken();
  await db.insert(refreshTokens).values({
    id: newId(),
    userId: user.id,
    tokenHash: hash,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      companyName: user.companyName,
      emailVerified: Boolean(user.emailVerified),
      country: user.country,
    },
  };
}

export async function signup(input: {
  email: string;
  password: string;
  role: 'buyer' | 'seller';
  fullName: string;
  companyName?: string;
  businessType?:
    | 'amazon_fba'
    | 'shopify_dtc'
    | 'etsy_artisan'
    | 'boutique_retail'
    | 'wholesaler'
    | 'other';
  storeUrl?: string;
  country?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) throw new HttpError(409, 'An account with this email already exists');

  const id = newId();
  const passwordHash = await bcrypt.hash(input.password, 12);

  await db.insert(users).values({
    id,
    email,
    passwordHash,
    emailVerified: !env.SMTP_HOST ? 1 : 0,
    role: input.role,
    fullName: input.fullName.trim(),
    companyName: input.companyName?.trim() || null,
    businessType: input.businessType ?? null,
    storeUrl: input.storeUrl?.trim() || null,
    country: (input.country || (input.role === 'seller' ? 'BD' : 'US')).toUpperCase(),
  });

  const { raw, hash } = generateOpaqueToken();
  await db.insert(authTokens).values({
    id: newId(),
    userId: id,
    purpose: 'email_verify',
    tokenHash: hash,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${raw}`;
  void sendMail({
    to: email,
    subject: 'Verify your AliBangla account',
    html: `<p>Welcome to AliBangla, ${input.fullName}.</p><p>Verify your email: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
    text: `Verify your email: ${verifyUrl}`,
  });

  const [created] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return issueSession(created);
}

export async function login(emailInput: string, password: string) {
  const email = emailInput.trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) throw new HttpError(401, 'Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new HttpError(401, 'Invalid email or password');

  return issueSession(user);
}

export async function rotateRefreshToken(rawToken: string) {
  const hash = hashToken(rawToken);
  const [record] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hash))
    .limit(1);

  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw new HttpError(401, 'Invalid or expired refresh token');
  }

  // 15-second grace window prevents false reuse logouts across concurrent tabs/polls
  if (record.revokedAt) {
    const elapsed = Date.now() - record.revokedAt.getTime();
    if (elapsed > REFRESH_GRACE_MS) {
      throw new HttpError(401, 'Refresh token has been revoked');
    }
  } else {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, record.id));
  }

  const [user] = await db.select().from(users).where(eq(users.id, record.userId)).limit(1);
  if (!user) throw new HttpError(401, 'Account no longer exists');

  return issueSession(user);
}

export async function revokeRefreshToken(rawToken: string) {
  const hash = hashToken(rawToken);
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.tokenHash, hash), isNull(refreshTokens.revokedAt)));
}

export async function verifyEmailToken(rawToken: string) {
  const hash = hashToken(rawToken);
  const [token] = await db
    .select()
    .from(authTokens)
    .where(
      and(
        eq(authTokens.tokenHash, hash),
        eq(authTokens.purpose, 'email_verify'),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!token) throw new HttpError(400, 'Verification link is invalid or expired');

  await db.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, token.id));
  await db.update(users).set({ emailVerified: 1 }).where(eq(users.id, token.userId));

  const [seller] = await db
    .select({ id: sellerProfiles.id })
    .from(sellerProfiles)
    .where(eq(sellerProfiles.userId, token.userId))
    .limit(1);
  if (seller) {
    await recomputeSellerVerificationLevel(seller.id);
  }
  return { ok: true };
}

export async function requestPasswordReset(emailInput: string) {
  const email = emailInput.trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) return { ok: true };

  const { raw, hash } = generateOpaqueToken();
  await db.insert(authTokens).values({
    id: newId(),
    userId: user.id,
    purpose: 'password_reset',
    tokenHash: hash,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });

  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${raw}`;
  void sendMail({
    to: email,
    subject: 'Reset your AliBangla password',
    html: `<p>Reset your password within 1 hour: <a href="${resetUrl}">${resetUrl}</a></p>`,
    text: `Reset your password: ${resetUrl}`,
  });

  return { ok: true };
}

export async function resetPassword(rawToken: string, newPassword: string) {
  const hash = hashToken(rawToken);
  const [token] = await db
    .select()
    .from(authTokens)
    .where(
      and(
        eq(authTokens.tokenHash, hash),
        eq(authTokens.purpose, 'password_reset'),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!token) throw new HttpError(400, 'Password reset link is invalid or expired');

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.update(users).set({ passwordHash }).where(eq(users.id, token.userId));
  await db.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, token.id));
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.userId, token.userId), isNull(refreshTokens.revokedAt)));

  return { ok: true };
}
