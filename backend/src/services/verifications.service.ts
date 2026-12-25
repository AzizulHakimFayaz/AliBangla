import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { sellerProfiles, users, verificationDocs } from '../db/schema.js';
import { deleteStoredFile, promotePrivateToPublic } from '../lib/storage.js';
import { sendMail } from '../lib/mailer.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function recomputeSellerVerificationLevel(sellerId: string) {
  const [seller] = await db
    .select()
    .from(sellerProfiles)
    .where(eq(sellerProfiles.id, sellerId))
    .limit(1);
  if (!seller) throw new HttpError(404, 'Seller profile not found');

  const [owner] = await db
    .select({ email: users.email, emailVerified: users.emailVerified })
    .from(users)
    .where(eq(users.id, seller.userId))
    .limit(1);

  const docs = await db
    .select()
    .from(verificationDocs)
    .where(and(eq(verificationDocs.sellerId, sellerId), eq(verificationDocs.status, 'approved')));

  const approvedTypes = new Set(docs.map((d) => d.docType));
  const hasLevel1 =
    Boolean(owner?.emailVerified) && Boolean(seller.phoneVerified) && approvedTypes.has('nid');
  const hasLevel2 =
    hasLevel1 &&
    (approvedTypes.has('trade_license') ||
      approvedTypes.has('bin_tin') ||
      approvedTypes.has('erc'));
  const approvedVideo = docs.find((d) => d.docType === 'walkthrough_video');
  const hasLevel3 = hasLevel2 && Boolean(approvedVideo);

  const nextLevel = hasLevel3 ? 3 : hasLevel2 ? 2 : hasLevel1 ? 1 : 0;
  const isPublished = nextLevel >= 1 ? 1 : 0;

  let walkthroughVideoPath = seller.walkthroughVideoPath;
  if (nextLevel >= 3 && approvedVideo) {
    const publicRel = `videos/${sellerId}/walkthrough.mp4`;
    walkthroughVideoPath = await promotePrivateToPublic(approvedVideo.storagePath, publicRel);
  } else if (nextLevel < 3 && walkthroughVideoPath) {
    await deleteStoredFile('public', walkthroughVideoPath);
    walkthroughVideoPath = null;
  }

  await db
    .update(sellerProfiles)
    .set({
      verificationLevel: nextLevel,
      isPublished,
      walkthroughVideoPath,
    })
    .where(eq(sellerProfiles.id, sellerId));

  if (owner?.email && nextLevel !== seller.verificationLevel) {
    void sendMail({
      to: owner.email,
      subject: `AliBangla Verification Updated: Level ${nextLevel}`,
      html: `<p>Your supplier verification level for <strong>${seller.businessName}</strong> is now <strong>Level ${nextLevel}</strong>.</p>`,
    });
  }

  return { verificationLevel: nextLevel, isPublished: Boolean(isPublished), walkthroughVideoPath };
}
