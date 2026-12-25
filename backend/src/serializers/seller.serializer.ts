import type { sellerProfiles } from '../db/schema.js';

type SellerRow = typeof sellerProfiles.$inferSelect;

/** Strips private factory address & verification code; exposes phone/WhatsApp when seller opted in */
export function toPublicSeller(row: SellerRow) {
  const showContact = Boolean(row.showContactPublicly);
  return {
    id: row.id,
    businessName: row.businessName,
    slug: row.slug,
    supplierType: row.supplierType,
    city: row.city,
    bio: row.bio,
    phoneNumber: showContact ? row.phoneNumber : null,
    whatsappNumber: showContact ? row.whatsappNumber : null,
    showContactPublicly: showContact,
    yearEstablished: row.yearEstablished,
    employeeCountRange: row.employeeCountRange,
    monthlyCapacity: row.monthlyCapacity,
    exportPort: row.exportPort,
    ercVerified: Boolean(row.ercVerified),
    oemCapabilities: row.oemCapabilities ?? [],
    exportExperience: Boolean(row.exportExperience),
    certifications: row.certifications ?? [],
    verificationLevel: row.verificationLevel,
    walkthroughVideoPath: row.verificationLevel >= 3 ? row.walkthroughVideoPath : null,
    avgResponseMinutes: row.avgResponseMinutes,
    isPublished: Boolean(row.isPublished),
    createdAt: row.createdAt,
  };
}
