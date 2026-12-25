import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  role: z.enum(['buyer', 'seller']).default('buyer'),
  fullName: z.string().min(2).max(160),
  companyName: z.string().max(160).optional(),
  businessType: z
    .enum(['amazon_fba', 'shopify_dtc', 'etsy_artisan', 'boutique_retail', 'wholesaler', 'other'])
    .optional(),
  storeUrl: z.string().url().max(500).optional().or(z.literal('')),
  country: z.string().length(2).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const sellerProfileSchema = z.object({
  businessName: z.string().min(2).max(200),
  supplierType: z
    .enum(['direct_factory', 'artisan_workshop', 'buying_house', 'wholesale_exporter'])
    .default('direct_factory'),
  city: z.string().min(2).max(100),
  factoryAddress: z.string().max(1000).optional(),
  bio: z.string().max(3000).optional(),
  phoneNumber: z.string().min(7).max(32).optional(),
  whatsappNumber: z.string().min(7).max(32).optional(),
  showContactPublicly: z.boolean().optional(),
  yearEstablished: z.coerce.number().int().min(1900).max(2100).optional(),
  employeeCountRange: z.enum(['1-10', '11-50', '51-200', '200+']).optional(),
  monthlyCapacity: z.string().max(120).optional(),
  exportPort: z.string().max(120).optional(),
  oemCapabilities: z.array(z.string().max(80)).max(12).optional(),
  exportExperience: z.boolean().optional(),
  certifications: z.array(z.string().max(64)).max(15).optional(),
});

const priceTierSchema = z.object({
  minQty: z.coerce.number().int().positive(),
  maxQty: z.coerce.number().int().positive().nullable(),
  unitPriceUsd: z.coerce.number().positive(),
});

export const productSchema = z
  .object({
    title: z.string().min(3).max(255),
    categorySlug: z.string().min(2).max(64),
    description: z.string().min(20).max(10000),
    materials: z.string().min(2).max(500),
    moq: z.coerce.number().int().positive(),
    priceBasis: z.enum(['EXW', 'FOB', 'CNF', 'DDP']).default('FOB'),
    leadTimeDays: z.coerce.number().int().positive(),
    sampleAvailable: z.boolean().default(true),
    samplePriceUsd: z.coerce.number().min(0).nullable().optional(),
    customBranding: z.boolean().default(false),
    orderMode: z.enum(['ready_to_ship', 'made_to_order']).default('made_to_order'),
    status: z.enum(['draft', 'active', 'archived']).default('draft'),
    imageFileIds: z.array(z.string().uuid()).max(12).optional().default([]),
    priceTiers: z.array(priceTierSchema).min(1).max(8),
  })
  .superRefine((data, ctx) => {
    const tiers = data.priceTiers;
    if (tiers[0].minQty !== data.moq) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceTiers', 0, 'minQty'],
        message: 'First price tier minQty must equal product MOQ',
      });
    }
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      const isLast = i === tiers.length - 1;
      if (!isLast && t.maxQty === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['priceTiers', i, 'maxQty'],
          message: 'Only the last tier may have an open upper bound',
        });
      }
      if (t.maxQty !== null && t.maxQty < t.minQty) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['priceTiers', i, 'maxQty'],
          message: 'maxQty must be >= minQty',
        });
      }
      if (i > 0) {
        const prev = tiers[i - 1];
        if (prev.maxQty !== null && t.minQty !== prev.maxQty + 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['priceTiers', i, 'minQty'],
            message: 'Price tiers must be contiguous and non-overlapping',
          });
        }
      }
    }
  });

export const createRfqSchema = z
  .object({
    rfqType: z.enum(['direct', 'open']),
    targetSellerId: z.string().uuid().nullable().optional(),
    productId: z.string().uuid().nullable().optional(),
    title: z.string().min(3).max(255),
    categorySlug: z.string().min(2).max(64),
    targetQty: z.coerce.number().int().positive(),
    targetPriceUsd: z.coerce.number().positive().nullable().optional(),
    preferredPriceBasis: z.enum(['EXW', 'FOB', 'CNF', 'DDP']).default('FOB'),
    destinationZip: z.string().min(3).max(20),
    requirements: z.string().min(10).max(5000),
    referenceFileIds: z.array(z.string().uuid()).max(8).optional().default([]),
  })
  .superRefine((d, ctx) => {
    if (d.rfqType === 'direct' && !d.targetSellerId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetSellerId'],
        message: 'Direct RFQ requires targetSellerId',
      });
    }
    if (d.rfqType === 'open' && d.targetSellerId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetSellerId'],
        message: 'Open RFQ cannot specify targetSellerId',
      });
    }
  });

export const createQuoteSchema = z.object({
  quotedUnitPriceUsd: z.coerce.number().positive(),
  priceBasis: z.enum(['EXW', 'FOB', 'CNF', 'DDP']).default('FOB'),
  moq: z.coerce.number().int().positive(),
  leadTimeDays: z.coerce.number().int().positive(),
  shippingEstimateUsd: z.coerce.number().min(0).nullable().optional(),
  notes: z.string().max(3000).optional(),
});
