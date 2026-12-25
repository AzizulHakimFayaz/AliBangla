import crypto from 'node:crypto';

const VERIFICATION_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function newId(): string {
  return crypto.randomUUID();
}

export function generateVerificationCode(): string {
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += VERIFICATION_ALPHABET[crypto.randomInt(0, VERIFICATION_ALPHABET.length)];
  }
  return `AB-${suffix}`;
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const tail = crypto.randomBytes(3).toString('hex');
  return `${base || 'item'}-${tail}`;
}
