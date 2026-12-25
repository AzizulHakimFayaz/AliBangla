import { and, isNull, lt, eq } from 'drizzle-orm';
import { db, pool } from '../db/index.js';
import { uploadedFiles } from '../db/schema.js';
import { deleteStoredFile } from '../lib/storage.js';

async function cleanupOrphans() {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const orphans = await db
    .select()
    .from(uploadedFiles)
    .where(and(isNull(uploadedFiles.attachedAt), lt(uploadedFiles.createdAt, cutoff)));

  for (const file of orphans) {
    await deleteStoredFile(file.visibility, file.storagePath);
    await db.delete(uploadedFiles).where(eq(uploadedFiles.id, file.id));
  }
  console.log(`Cleaned up ${orphans.length} orphaned upload(s).`);
}

cleanupOrphans()
  .then(() => pool.end())
  .catch((err) => {
    console.error('Orphan cleanup failed:', err);
    process.exit(1);
  });
