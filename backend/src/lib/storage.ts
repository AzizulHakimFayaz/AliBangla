import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

export type BucketVisibility = 'public' | 'private';

const uploadRoot = path.resolve(process.cwd(), env.UPLOAD_DIR);

export function getBucketRoot(visibility: BucketVisibility): string {
  return path.join(uploadRoot, visibility);
}

export function resolveSafePath(visibility: BucketVisibility, relativePath: string): string {
  const bucketRoot = getBucketRoot(visibility);
  const cleaned = relativePath.replace(/^[/\\]+/, '');
  const resolved = path.resolve(bucketRoot, cleaned);
  if (!resolved.startsWith(bucketRoot + path.sep) && resolved !== bucketRoot) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

export async function ensureUploadDirs(): Promise<void> {
  await fs.mkdir(getBucketRoot('public'), { recursive: true });
  await fs.mkdir(getBucketRoot('private'), { recursive: true });
}

export async function promotePrivateToPublic(
  privateRelPath: string,
  publicRelPath: string
): Promise<string> {
  const src = resolveSafePath('private', privateRelPath);
  const dest = resolveSafePath('public', publicRelPath);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
  return publicRelPath.replace(/\\/g, '/');
}

export async function deleteStoredFile(
  visibility: BucketVisibility,
  relativePath: string
): Promise<void> {
  try {
    const full = resolveSafePath(visibility, relativePath);
    await fs.unlink(full);
  } catch {
    // Ignore already-deleted files
  }
}
