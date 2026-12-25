import crypto from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { env } from '../config/env.js';

const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const fileKey = new TextEncoder().encode(env.FILE_SIGNING_SECRET);

export interface AccessTokenPayload {
  sub: string;
  role: 'buyer' | 'seller' | 'admin';
  emailVerified: boolean;
}

export interface UploadTicketPayload {
  jti: string;
  sub: string;
  purpose:
    | 'product_image'
    | 'verification_doc'
    | 'walkthrough_video'
    | 'rfq_reference'
    | 'message_attachment'
    | 'avatar';
  maxBytes: number;
  mimeTypes: string[];
}

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({ role: payload.role, emailVerified: payload.emailVerified })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(accessKey);
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  const { payload } = await jwtVerify(token, accessKey);
  return {
    sub: String(payload.sub),
    role: payload.role as AccessTokenPayload['role'],
    emailVerified: Boolean(payload.emailVerified),
  };
}

export function generateOpaqueToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = hashToken(raw);
  return { raw, hash };
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function signUploadTicket(payload: UploadTicketPayload): Promise<string> {
  return new SignJWT({
    purpose: payload.purpose,
    maxBytes: payload.maxBytes,
    mimeTypes: payload.mimeTypes,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(payload.jti)
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(fileKey);
}

export async function verifyUploadTicket(ticket: string): Promise<UploadTicketPayload> {
  const { payload } = await jwtVerify(ticket, fileKey);
  return {
    jti: String(payload.jti),
    sub: String(payload.sub),
    purpose: payload.purpose as UploadTicketPayload['purpose'],
    maxBytes: Number(payload.maxBytes),
    mimeTypes: Array.isArray(payload.mimeTypes) ? (payload.mimeTypes as string[]) : [],
  };
}

export function signPrivateFileUrl(relativePath: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = crypto
    .createHmac('sha256', env.FILE_SIGNING_SECRET)
    .update(`${relativePath}:${exp}`)
    .digest('hex');
  const params = new URLSearchParams({ path: relativePath, exp: String(exp), sig });
  return `${env.PUBLIC_BACKEND_URL}/api/files/private?${params.toString()}`;
}

export function verifyPrivateFileSignature(relativePath: string, exp: number, sig: string): boolean {
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = crypto
    .createHmac('sha256', env.FILE_SIGNING_SECRET)
    .update(`${relativePath}:${exp}`)
    .digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
