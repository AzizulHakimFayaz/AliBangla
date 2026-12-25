import fs from 'node:fs/promises';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { and, desc, eq, gt, inArray, or, sql } from 'drizzle-orm';
import { env, uploadCorsOrigins } from './config/env.js';
import { db } from './db/index.js';
import {
  categories,
  conversations,
  messages,
  productPriceTiers,
  products,
  rfqQuotes,
  rfqs,
  savedProducts,
  sellerProfiles,
  uploadedFiles,
  users,
  verificationDocs,
} from './db/schema.js';
import { generateVerificationCode, newId, slugify } from './lib/ids.js';
import { sendMail } from './lib/mailer.js';
import { ensureUploadDirs, getBucketRoot, resolveSafePath } from './lib/storage.js';
import {
  signPrivateFileUrl,
  signUploadTicket,
  verifyPrivateFileSignature,
  verifyUploadTicket,
} from './lib/tokens.js';
import { authenticate, bffContext, requireRole, requireVerifiedEmail } from './middleware/auth.js';
import { HttpError, errorHandler } from './middleware/errorHandler.js';
import { authLimiter, generalApiLimiter, uploadLimiter } from './middleware/rateLimit.js';
import { toPublicSeller } from './serializers/seller.serializer.js';
import * as authService from './services/auth.service.js';
import * as facebookService from './services/facebook.service.js';
import { recomputeSellerVerificationLevel } from './services/verifications.service.js';
import {
  createQuoteSchema,
  createRfqSchema,
  loginSchema,
  productSchema,
  sellerProfileSchema,
  signupSchema,
} from './validators/schemas.js';

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
};

export function createApp() {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

  app.use(helmet());
  app.use(bffContext);

  // Public media route (cross-origin allowed so Vercel frontend renders images & videos)
  app.use(
    '/media',
    (_req, res, next) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', 'sandbox');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      next();
    },
    express.static(getBucketRoot('public'))
  );

  // Private HMAC-signed file streaming (supports HTTP Range for video preview; exempt from strict API limiter)
  app.get('/api/files/private', async (req, res, next) => {
    try {
      const relPath = String(req.query.path || '');
      const exp = Number(req.query.exp || 0);
      const sig = String(req.query.sig || '');
      if (!relPath || !verifyPrivateFileSignature(relPath, exp, sig)) {
        throw new HttpError(403, 'Invalid or expired file link');
      }
      const fullPath = resolveSafePath('private', relPath);
      await fs.access(fullPath);
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', 'sandbox');
      res.sendFile(fullPath);
    } catch (err) {
      next(err);
    }
  });

  // Direct ticket-authenticated upload endpoint with CORS (OPTIONS preflight + POST)
  const uploadCors = cors({
    origin(origin, cb) {
      if (!origin || uploadCorsOrigins.includes(origin)) return cb(null, true);
      return cb(new HttpError(403, 'Origin not allowed for upload'));
    },
    methods: ['POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Upload-Ticket'],
  });
  app.use('/api/uploads', uploadCors);

  app.post('/api/uploads', uploadLimiter, async (req, res, next) => {
    try {
      const rawTicket = req.header('x-upload-ticket');
      if (!rawTicket) throw new HttpError(401, 'Missing upload ticket');
      const ticket = await verifyUploadTicket(rawTicket);

      const contentLength = Number(req.header('content-length') || 0);
      if (contentLength > ticket.maxBytes + 64 * 1024) {
        throw new HttpError(413, 'File exceeds ticket size limit');
      }

      const [existingJti] = await db
        .select({ id: uploadedFiles.id })
        .from(uploadedFiles)
        .where(eq(uploadedFiles.ticketJti, ticket.jti))
        .limit(1);
      if (existingJti) throw new HttpError(409, 'Upload ticket already used');

      const visibility =
        ticket.purpose === 'verification_doc' || ticket.purpose === 'walkthrough_video'
          ? 'private'
          : 'public';
      const subDir =
        ticket.purpose === 'walkthrough_video'
          ? `pending-videos/${ticket.sub}`
          : ticket.purpose === 'verification_doc'
            ? `docs/${ticket.sub}`
            : `products/${ticket.sub}`;

      const destDir = resolveSafePath(visibility, subDir);
      await fs.mkdir(destDir, { recursive: true });

      const uploader = multer({
        limits: { fileSize: ticket.maxBytes, files: 1 },
        fileFilter(_r, file, cb) {
          if (!ALLOWED_MIME_EXT[file.mimetype] || !ticket.mimeTypes.includes(file.mimetype)) {
            return cb(new HttpError(400, `Unsupported file type: ${file.mimetype}`));
          }
          cb(null, true);
        },
        storage: multer.diskStorage({
          destination: (_r, _f, cb) => cb(null, destDir),
          filename: (_r, file, cb) => cb(null, `${newId()}${ALLOWED_MIME_EXT[file.mimetype]}`),
        }),
      }).single('file');

      await new Promise<void>((resolve, reject) => {
        uploader(req, res, (err) => (err ? reject(err) : resolve()));
      });

      if (!req.file) throw new HttpError(400, 'No file provided');
      const relPath = path.posix.join(subDir, req.file.filename);
      const fileId = newId();

      try {
        await db.insert(uploadedFiles).values({
          id: fileId,
          ownerUserId: ticket.sub,
          purpose: ticket.purpose,
          visibility,
          storagePath: relPath,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
          ticketJti: ticket.jti,
        });
      } catch (dbErr) {
        await fs.unlink(req.file.path).catch(() => {});
        throw dbErr;
      }

      res.status(201).json({ fileId, storagePath: relPath, visibility });
    } catch (err) {
      next(err);
    }
  });

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', generalApiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'alibangla-backend', timestamp: new Date().toISOString() });
  });

  // --- AUTH ---
  app.post('/api/auth/signup', authLimiter, async (req, res, next) => {
    try {
      const data = signupSchema.parse(req.body);
      const session = await authService.signup(data);
      res.status(201).json(session);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/login', authLimiter, async (req, res, next) => {
    try {
      const data = loginSchema.parse(req.body);
      const session = await authService.login(data.email, data.password);
      res.json(session);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/refresh', authLimiter, async (req, res, next) => {
    try {
      const token = String(req.body?.refreshToken || '');
      if (!token) throw new HttpError(400, 'Missing refreshToken');
      const session = await authService.rotateRefreshToken(token);
      res.json(session);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/logout', async (req, res, next) => {
    try {
      if (req.body?.refreshToken) {
        await authService.revokeRefreshToken(String(req.body.refreshToken));
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/verify-email', authLimiter, async (req, res, next) => {
    try {
      const token = String(req.body?.token || '');
      res.json(await authService.verifyEmailToken(token));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/forgot-password', authLimiter, async (req, res, next) => {
    try {
      const email = String(req.body?.email || '');
      res.json(await authService.requestPasswordReset(email));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/reset-password', authLimiter, async (req, res, next) => {
    try {
      const token = String(req.body?.token || '');
      const password = String(req.body?.password || '');
      if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
      res.json(await authService.resetPassword(token, password));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/auth/me', authenticate, async (req, res, next) => {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, req.user!.sub)).limit(1);
      if (!user) throw new HttpError(404, 'User not found');
      let sellerProfile = null;
      if (user.role === 'seller') {
        const [sp] = await db
          .select()
          .from(sellerProfiles)
          .where(eq(sellerProfiles.userId, user.id))
          .limit(1);
        sellerProfile = sp ?? null;
      }
      res.json({
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          companyName: user.companyName,
          businessType: user.businessType,
          storeUrl: user.storeUrl,
          country: user.country,
          emailVerified: Boolean(user.emailVerified),
        },
        sellerProfile,
      });
    } catch (err) {
      next(err);
    }
  });

  // --- UPLOAD TICKETS ---
  app.post('/api/uploads/tickets', authenticate, uploadLimiter, async (req, res, next) => {
    try {
      const purpose = String(req.body?.purpose || '');
      const sizeBytes = Number(req.body?.sizeBytes || 0);
      const mimeType = String(req.body?.mimeType || '');

      const rules: Record<string, { maxBytes: number; mimes: string[]; roles?: string[] }> = {
        product_image: {
          maxBytes: env.MAX_IMAGE_MB * 1024 * 1024,
          mimes: ['image/jpeg', 'image/png', 'image/webp'],
          roles: ['seller'],
        },
        verification_doc: {
          maxBytes: env.MAX_DOC_MB * 1024 * 1024,
          mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
          roles: ['seller'],
        },
        walkthrough_video: {
          maxBytes: env.MAX_VIDEO_MB * 1024 * 1024,
          mimes: ['video/mp4', 'video/quicktime'],
          roles: ['seller'],
        },
        rfq_reference: {
          maxBytes: env.MAX_IMAGE_MB * 1024 * 1024,
          mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
          roles: ['buyer'],
        },
        message_attachment: {
          maxBytes: env.MAX_IMAGE_MB * 1024 * 1024,
          mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
        },
        avatar: {
          maxBytes: env.MAX_IMAGE_MB * 1024 * 1024,
          mimes: ['image/jpeg', 'image/png', 'image/webp'],
        },
      };

      const rule = rules[purpose];
      if (!rule) throw new HttpError(400, 'Invalid upload purpose');
      if (rule.roles && !rule.roles.includes(req.user!.role)) {
        throw new HttpError(403, 'Role not permitted for this upload type');
      }
      if (!rule.mimes.includes(mimeType)) {
        throw new HttpError(400, `Unsupported MIME type: ${mimeType}`);
      }
      if (sizeBytes <= 0 || sizeBytes > rule.maxBytes) {
        throw new HttpError(413, `File size must be <= ${Math.round(rule.maxBytes / 1048576)}MB`);
      }

      const ticket = await signUploadTicket({
        jti: newId(),
        sub: req.user!.sub,
        purpose: purpose as any,
        maxBytes: rule.maxBytes,
        mimeTypes: rule.mimes,
      });

      res.json({ uploadUrl: `${env.PUBLIC_BACKEND_URL}/api/uploads`, ticket });
    } catch (err) {
      next(err);
    }
  });

  // --- PUBLIC CATEGORIES & CATALOG ---
  app.get('/api/categories', async (_req, res, next) => {
    try {
      const rows = await db.select().from(categories).orderBy(categories.displayOrder);
      res.json({ categories: rows });
    } catch (err) {
      next(err);
    }
  });

  const serializeProduct = (
    p: typeof products.$inferSelect,
    sellerRow: typeof sellerProfiles.$inferSelect,
    catNameMap: Map<string, string>,
    tiers: Array<typeof productPriceTiers.$inferSelect> = []
  ) => ({
    id: p.id,
    sellerId: p.sellerId,
    title: p.title,
    slug: p.slug,
    categorySlug: p.categorySlug,
    categoryName: catNameMap.get(p.categorySlug) ?? p.categorySlug,
    description: p.description,
    materials: p.materials,
    moq: p.moq,
    minPriceUsd: p.minPriceUsd ? Number(p.minPriceUsd) : 0,
    maxPriceUsd: p.maxPriceUsd ? Number(p.maxPriceUsd) : 0,
    priceBasis: p.priceBasis,
    leadTimeDays: p.leadTimeDays,
    sampleAvailable: Boolean(p.sampleAvailable),
    samplePriceUsd: p.samplePriceUsd !== null ? Number(p.samplePriceUsd) : null,
    customBranding: Boolean(p.customBranding),
    orderMode: p.orderMode,
    images: p.images ?? [],
    status: p.status,
    badge:
      p.orderMode === 'ready_to_ship'
        ? 'Ready to Ship'
        : sellerRow.verificationLevel >= 3
          ? 'Level 3 Video'
          : sellerRow.verificationLevel === 2
            ? 'Level 2 Docs'
            : 'Verified',
    priceTiers: tiers.map((t) => ({
      minQty: t.minQty,
      maxQty: t.maxQty,
      unitPriceUsd: Number(t.unitPriceUsd),
    })),
    seller: toPublicSeller(sellerRow),
  });

  app.get('/api/products', async (req, res, next) => {
    try {
      const q = String(req.query.q || '').trim();
      const category = String(req.query.category || '').trim();
      const minLevel = Number(req.query.minVerificationLevel || 1);
      const maxMoq = req.query.maxMoq ? Number(req.query.maxMoq) : null;
      const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
      const sampleOnly = req.query.sampleAvailable === 'true';
      const customBrandingOnly = req.query.customBranding === 'true';
      const supplierType = String(req.query.supplierType || '').trim();
      const orderMode = String(req.query.orderMode || '').trim();

      const conditions = [
        eq(products.status, 'active'),
        eq(sellerProfiles.isPublished, 1),
        sql`${sellerProfiles.verificationLevel} >= ${Math.max(1, minLevel)}`,
      ];

      if (category) conditions.push(eq(products.categorySlug, category));
      if (supplierType) conditions.push(sql`${sellerProfiles.supplierType} = ${supplierType}`);
      if (orderMode) conditions.push(sql`${products.orderMode} = ${orderMode}`);
      if (maxMoq) conditions.push(sql`${products.moq} <= ${maxMoq}`);
      if (maxPrice) conditions.push(sql`${products.minPriceUsd} <= ${maxPrice}`);
      if (sampleOnly) conditions.push(eq(products.sampleAvailable, 1));
      if (customBrandingOnly) conditions.push(eq(products.customBranding, 1));
      if (q) {
        if (q.length >= 3) {
          conditions.push(
            sql`MATCH(${products.title}, ${products.materials}, ${products.description}) AGAINST (${q} IN NATURAL LANGUAGE MODE)`
          );
        } else {
          const like = `%${q}%`;
          conditions.push(sql`(${products.title} LIKE ${like} OR ${products.materials} LIKE ${like})`);
        }
      }

      const [rows, catRows] = await Promise.all([
        db
          .select({ product: products, seller: sellerProfiles })
          .from(products)
          .innerJoin(sellerProfiles, eq(products.sellerId, sellerProfiles.id))
          .where(and(...conditions))
          .orderBy(desc(products.createdAt))
          .limit(60),
        db.select().from(categories),
      ]);

      const catMap = new Map(catRows.map((c) => [c.slug, c.name]));
      const prodIds = rows.map((r) => r.product.id);
      const allTiers =
        prodIds.length > 0
          ? await db
              .select()
              .from(productPriceTiers)
              .where(inArray(productPriceTiers.productId, prodIds))
              .orderBy(productPriceTiers.minQty)
          : [];
      const tiersByProd = new Map<string, Array<typeof productPriceTiers.$inferSelect>>();
      for (const t of allTiers) {
        const arr = tiersByProd.get(t.productId) ?? [];
        arr.push(t);
        tiersByProd.set(t.productId, arr);
      }

      res.json({
        products: rows.map((r) =>
          serializeProduct(r.product, r.seller, catMap, tiersByProd.get(r.product.id) ?? [])
        ),
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/products/:slug', async (req, res, next) => {
    try {
      const [row] = await db
        .select({ product: products, seller: sellerProfiles })
        .from(products)
        .innerJoin(sellerProfiles, eq(products.sellerId, sellerProfiles.id))
        .where(
          and(
            eq(products.slug, String(req.params.slug)),
            eq(products.status, 'active'),
            eq(sellerProfiles.isPublished, 1),
            sql`${sellerProfiles.verificationLevel} >= 1`
          )
        )
        .limit(1);

      if (!row) throw new HttpError(404, 'Product not found');

      const [tiers, catRows] = await Promise.all([
        db
          .select()
          .from(productPriceTiers)
          .where(eq(productPriceTiers.productId, row.product.id))
          .orderBy(productPriceTiers.minQty),
        db.select().from(categories),
      ]);
      const catMap = new Map(catRows.map((c) => [c.slug, c.name]));

      res.json({
        product: serializeProduct(row.product, row.seller, catMap, tiers),
      });
    } catch (err) {
      next(err);
    }
  });

  // Verified Company / Factory Directory Search
  app.get('/api/suppliers', async (req, res, next) => {
    try {
      const q = String(req.query.q || '').trim();
      const supplierType = String(req.query.supplierType || '').trim();
      const city = String(req.query.city || '').trim();
      const minLevel = Number(req.query.minVerificationLevel || 1);

      const conditions = [
        eq(sellerProfiles.isPublished, 1),
        sql`${sellerProfiles.verificationLevel} >= ${Math.max(1, minLevel)}`,
      ];
      if (supplierType) conditions.push(sql`${sellerProfiles.supplierType} = ${supplierType}`);
      if (city) conditions.push(sql`${sellerProfiles.city} LIKE ${`%${city}%`}`);
      if (q) {
        const like = `%${q}%`;
        conditions.push(
          sql`(${sellerProfiles.businessName} LIKE ${like} OR ${sellerProfiles.bio} LIKE ${like} OR ${sellerProfiles.city} LIKE ${like} OR EXISTS (SELECT 1 FROM products p WHERE p.seller_id = ${sellerProfiles.id} AND p.status = 'active' AND (p.title LIKE ${like} OR p.materials LIKE ${like})))`
        );
      }

      const [sellers, catRows] = await Promise.all([
        db
          .select()
          .from(sellerProfiles)
          .where(and(...conditions))
          .orderBy(desc(sellerProfiles.verificationLevel), desc(sellerProfiles.createdAt))
          .limit(48),
        db.select().from(categories),
      ]);
      const catMap = new Map(catRows.map((c) => [c.slug, c.name]));

      const result = await Promise.all(
        sellers.map(async (s) => {
          const sampleProducts = await db
            .select()
            .from(products)
            .where(and(eq(products.sellerId, s.id), eq(products.status, 'active')))
            .orderBy(desc(products.createdAt))
            .limit(3);
          return {
            ...toPublicSeller(s),
            mainProducts: sampleProducts.map((p) => p.title),
            featuredProducts: sampleProducts.map((p) => serializeProduct(p, s, catMap, [])),
          };
        })
      );

      res.json({ suppliers: result });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/suppliers/:slug', async (req, res, next) => {
    try {
      const [seller] = await db
        .select()
        .from(sellerProfiles)
        .where(
          and(
            eq(sellerProfiles.slug, String(req.params.slug)),
            eq(sellerProfiles.isPublished, 1),
            sql`${sellerProfiles.verificationLevel} >= 1`
          )
        )
        .limit(1);

      if (!seller) throw new HttpError(404, 'Supplier not found');

      const [sellerProducts, catRows] = await Promise.all([
        db
          .select()
          .from(products)
          .where(and(eq(products.sellerId, seller.id), eq(products.status, 'active')))
          .orderBy(desc(products.createdAt)),
        db.select().from(categories),
      ]);
      const catMap = new Map(catRows.map((c) => [c.slug, c.name]));

      res.json({
        supplier: {
          ...toPublicSeller(seller),
          mainProducts: sellerProducts.map((p) => p.title),
        },
        products: sellerProducts.map((p) => serializeProduct(p, seller, catMap, [])),
      });
    } catch (err) {
      next(err);
    }
  });

  // --- SELLER ONBOARDING & PRODUCT MANAGEMENT ---
  app.put('/api/sellers/me', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const data = sellerProfileSchema.parse(req.body);
      const [existing] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);

      if (!existing) {
        const id = newId();
        await db.insert(sellerProfiles).values({
          id,
          userId: req.user!.sub,
          businessName: data.businessName,
          slug: slugify(data.businessName),
          supplierType: data.supplierType,
          city: data.city,
          factoryAddress: data.factoryAddress ?? null,
          bio: data.bio ?? null,
          phoneNumber: data.phoneNumber ?? null,
          whatsappNumber: data.whatsappNumber ?? null,
          showContactPublicly: data.showContactPublicly === false ? 0 : 1,
          yearEstablished: data.yearEstablished ?? null,
          employeeCountRange: data.employeeCountRange ?? null,
          monthlyCapacity: data.monthlyCapacity ?? null,
          exportPort: data.exportPort ?? null,
          oemCapabilities: data.oemCapabilities ?? [],
          exportExperience: data.exportExperience ? 1 : 0,
          certifications: data.certifications ?? [],
          verificationCode: generateVerificationCode(),
        });
        const [created] = await db.select().from(sellerProfiles).where(eq(sellerProfiles.id, id));
        res.status(201).json({ sellerProfile: created });
        return;
      }

      await db
        .update(sellerProfiles)
        .set({
          businessName: data.businessName,
          supplierType: data.supplierType ?? existing.supplierType,
          city: data.city,
          factoryAddress: data.factoryAddress ?? existing.factoryAddress,
          bio: data.bio ?? existing.bio,
          phoneNumber: data.phoneNumber ?? existing.phoneNumber,
          whatsappNumber: data.whatsappNumber ?? existing.whatsappNumber,
          showContactPublicly:
            data.showContactPublicly !== undefined
              ? data.showContactPublicly
                ? 1
                : 0
              : existing.showContactPublicly,
          yearEstablished: data.yearEstablished ?? existing.yearEstablished,
          employeeCountRange: data.employeeCountRange ?? existing.employeeCountRange,
          monthlyCapacity: data.monthlyCapacity ?? existing.monthlyCapacity,
          exportPort: data.exportPort ?? existing.exportPort,
          oemCapabilities: data.oemCapabilities ?? existing.oemCapabilities,
          exportExperience:
            data.exportExperience !== undefined
              ? data.exportExperience
                ? 1
                : 0
              : existing.exportExperience,
          certifications: data.certifications ?? existing.certifications,
        })
        .where(eq(sellerProfiles.id, existing.id));

      const [updated] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.id, existing.id));
      res.json({ sellerProfile: updated });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/seller/products', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const [seller] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) {
        res.json({ products: [] });
        return;
      }
      const [rows, catRows] = await Promise.all([
        db
          .select()
          .from(products)
          .where(eq(products.sellerId, seller.id))
          .orderBy(desc(products.createdAt)),
        db.select().from(categories),
      ]);
      const catMap = new Map(catRows.map((c) => [c.slug, c.name]));
      res.json({ products: rows.map((p) => serializeProduct(p, seller, catMap, [])) });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/verifications/docs', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const [seller] = await db
        .select({ id: sellerProfiles.id })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) {
        res.json({ docs: [] });
        return;
      }
      const docs = await db
        .select()
        .from(verificationDocs)
        .where(eq(verificationDocs.sellerId, seller.id))
        .orderBy(desc(verificationDocs.createdAt));
      res.json({ docs });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/verifications/docs', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const docType = String(req.body?.docType || '');
      const fileId = String(req.body?.fileId || '');
      if (!['nid', 'trade_license', 'bin_tin', 'erc', 'walkthrough_video'].includes(docType)) {
        throw new HttpError(400, 'Invalid docType');
      }
      const [seller] = await db
        .select({ id: sellerProfiles.id })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) throw new HttpError(400, 'Complete Step 1 of seller onboarding first');

      const [file] = await db
        .select()
        .from(uploadedFiles)
        .where(and(eq(uploadedFiles.id, fileId), eq(uploadedFiles.ownerUserId, req.user!.sub)))
        .limit(1);
      if (!file) throw new HttpError(400, 'Uploaded file not found');

      // Supersede any previous pending doc of the same type
      await db
        .update(verificationDocs)
        .set({ status: 'rejected', reviewerNotes: 'Superseded by newer submission' })
        .where(
          and(
            eq(verificationDocs.sellerId, seller.id),
            sql`${verificationDocs.docType} = ${docType}`,
            eq(verificationDocs.status, 'pending')
          )
        );

      const id = newId();
      await db.insert(verificationDocs).values({
        id,
        sellerId: seller.id,
        docType: docType as any,
        storagePath: file.storagePath,
        status: 'pending',
      });
      await db
        .update(uploadedFiles)
        .set({ attachedAt: new Date() })
        .where(eq(uploadedFiles.id, file.id));

      res.status(201).json({ id, docType, status: 'pending' });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/seller/products', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const data = productSchema.parse(req.body);
      const [seller] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) throw new HttpError(400, 'Complete seller onboarding before creating products');
      if (data.status === 'active' && seller.verificationLevel < 1) {
        throw new HttpError(403, 'Complete Level 1 verification before publishing active products');
      }

      const productId = newId();
      const prices = data.priceTiers.map((t) => t.unitPriceUsd);
      const minPrice = Math.min(...prices).toFixed(2);
      const maxPrice = Math.max(...prices).toFixed(2);

      await db.transaction(async (tx) => {
        const ownedFiles = await tx
          .select()
          .from(uploadedFiles)
          .where(
            and(
              eq(uploadedFiles.ownerUserId, req.user!.sub),
              eq(uploadedFiles.purpose, 'product_image')
            )
          );
        const byId = new Map(ownedFiles.map((f) => [f.id, f]));
        const paths = data.imageFileIds.map((fid) => {
          const found = byId.get(fid);
          if (!found) throw new HttpError(400, `Invalid image file ID: ${fid}`);
          return found.storagePath;
        });

        await tx.insert(products).values({
          id: productId,
          sellerId: seller.id,
          title: data.title,
          slug: slugify(data.title),
          categorySlug: data.categorySlug,
          description: data.description,
          materials: data.materials,
          moq: data.moq,
          minPriceUsd: minPrice,
          maxPriceUsd: maxPrice,
          priceBasis: data.priceBasis,
          leadTimeDays: data.leadTimeDays,
          sampleAvailable: data.sampleAvailable ? 1 : 0,
          samplePriceUsd:
            data.samplePriceUsd !== undefined && data.samplePriceUsd !== null
              ? data.samplePriceUsd.toFixed(2)
              : null,
          customBranding: data.customBranding ? 1 : 0,
          orderMode: data.orderMode,
          images: paths,
          status: data.status,
        });

        for (const tier of data.priceTiers) {
          await tx.insert(productPriceTiers).values({
            id: newId(),
            productId,
            minQty: tier.minQty,
            maxQty: tier.maxQty,
            unitPriceUsd: tier.unitPriceUsd.toFixed(2),
          });
        }
      });

      res.status(201).json({ id: productId });
    } catch (err) {
      next(err);
    }
  });

  // --- RFQs, QUOTES & SAVED PRODUCTS ---
  app.get('/api/saved-products', authenticate, requireRole('buyer'), async (req, res, next) => {
    try {
      const [rows, catRows] = await Promise.all([
        db
          .select({ product: products, seller: sellerProfiles })
          .from(savedProducts)
          .innerJoin(products, eq(savedProducts.productId, products.id))
          .innerJoin(sellerProfiles, eq(products.sellerId, sellerProfiles.id))
          .where(eq(savedProducts.buyerId, req.user!.sub))
          .orderBy(desc(savedProducts.createdAt)),
        db.select().from(categories),
      ]);
      const catMap = new Map(catRows.map((c) => [c.slug, c.name]));
      res.json({
        savedIds: rows.map((r) => r.product.id),
        products: rows.map((r) => serializeProduct(r.product, r.seller, catMap, [])),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post(
    '/api/saved-products/:productId',
    authenticate,
    requireRole('buyer'),
    async (req, res, next) => {
      try {
        await db
          .insert(savedProducts)
          .values({ buyerId: req.user!.sub, productId: String(req.params.productId) })
          .onDuplicateKeyUpdate({ set: { buyerId: req.user!.sub } });
        res.status(201).json({ saved: true });
      } catch (err) {
        next(err);
      }
    }
  );

  app.delete(
    '/api/saved-products/:productId',
    authenticate,
    requireRole('buyer'),
    async (req, res, next) => {
      try {
        await db
          .delete(savedProducts)
          .where(
            and(
              eq(savedProducts.buyerId, req.user!.sub),
              eq(savedProducts.productId, String(req.params.productId))
            )
          );
        res.json({ saved: false });
      } catch (err) {
        next(err);
      }
    }
  );

  app.get('/api/rfqs', authenticate, async (req, res, next) => {
    try {
      if (req.user!.role === 'buyer') {
        const rows = await db
          .select({ rfq: rfqs, targetSeller: sellerProfiles })
          .from(rfqs)
          .leftJoin(sellerProfiles, eq(rfqs.targetSellerId, sellerProfiles.id))
          .where(eq(rfqs.buyerId, req.user!.sub))
          .orderBy(desc(rfqs.createdAt));

        const rfqIds = rows.map((r) => r.rfq.id);
        const quotes =
          rfqIds.length > 0
            ? await db
                .select({ quote: rfqQuotes, seller: sellerProfiles })
                .from(rfqQuotes)
                .innerJoin(sellerProfiles, eq(rfqQuotes.sellerId, sellerProfiles.id))
                .where(inArray(rfqQuotes.rfqId, rfqIds))
            : [];

        res.json({
          rfqs: rows.map((r) => ({
            ...r.rfq,
            targetPriceUsd: r.rfq.targetPriceUsd ? Number(r.rfq.targetPriceUsd) : null,
            supplierName: r.targetSeller
              ? r.targetSeller.businessName
              : 'Open Brief (All Verified Factories)',
            quotes: quotes
              .filter((q) => q.quote.rfqId === r.rfq.id)
              .map((q) => ({
                ...q.quote,
                quotedUnitPriceUsd: Number(q.quote.quotedUnitPriceUsd),
                shippingEstimateUsd: q.quote.shippingEstimateUsd
                  ? Number(q.quote.shippingEstimateUsd)
                  : null,
                sellerName: q.seller.businessName,
                sellerSlug: q.seller.slug,
              })),
          })),
        });
        return;
      }

      if (req.user!.role === 'seller') {
        const [seller] = await db
          .select()
          .from(sellerProfiles)
          .where(eq(sellerProfiles.userId, req.user!.sub))
          .limit(1);
        if (!seller || seller.verificationLevel < 1) {
          res.json({ rfqs: [] });
          return;
        }
        const rows = await db
          .select()
          .from(rfqs)
          .where(
            or(
              eq(rfqs.targetSellerId, seller.id),
              and(eq(rfqs.rfqType, 'open'), sql`${rfqs.status} IN ('open', 'quoted')`)
            )
          )
          .orderBy(desc(rfqs.createdAt));
        res.json({ rfqs: rows });
        return;
      }

      const allRows = await db.select().from(rfqs).orderBy(desc(rfqs.createdAt)).limit(50);
      res.json({ rfqs: allRows });
    } catch (err) {
      next(err);
    }
  });

  app.post(
    '/api/rfqs',
    authenticate,
    requireRole('buyer'),
    requireVerifiedEmail,
    async (req, res, next) => {
      try {
        const data = createRfqSchema.parse(req.body);
        const rfqId = newId();
        await db.insert(rfqs).values({
          id: rfqId,
          buyerId: req.user!.sub,
          rfqType: data.rfqType,
          targetSellerId: data.targetSellerId ?? null,
          productId: data.productId ?? null,
          title: data.title,
          categorySlug: data.categorySlug,
          targetQty: data.targetQty,
          targetPriceUsd: data.targetPriceUsd ? data.targetPriceUsd.toFixed(2) : null,
          preferredPriceBasis: data.preferredPriceBasis,
          destinationZip: data.destinationZip,
          requirements: data.requirements,
          referenceImages: [],
          status: 'open',
        });
        res.status(201).json({ id: rfqId });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/rfqs/:rfqId/quotes',
    authenticate,
    requireRole('seller'),
    requireVerifiedEmail,
    async (req, res, next) => {
      try {
        const data = createQuoteSchema.parse(req.body);
        const [seller] = await db
          .select()
          .from(sellerProfiles)
          .where(eq(sellerProfiles.userId, req.user!.sub))
          .limit(1);
        if (!seller || seller.verificationLevel < 1) {
          throw new HttpError(403, 'Verified supplier account required to submit quotes');
        }
        const [rfq] = await db.select().from(rfqs).where(eq(rfqs.id, String(req.params.rfqId))).limit(1);
        if (!rfq || rfq.status === 'closed') throw new HttpError(404, 'Open RFQ not found');
        if (rfq.rfqType === 'direct' && rfq.targetSellerId !== seller.id) {
          throw new HttpError(403, 'Not authorized to quote this direct RFQ');
        }

        const quoteId = newId();
        await db.transaction(async (tx) => {
          await tx.insert(rfqQuotes).values({
            id: quoteId,
            rfqId: rfq.id,
            sellerId: seller.id,
            quotedUnitPriceUsd: data.quotedUnitPriceUsd.toFixed(2),
            priceBasis: data.priceBasis,
            moq: data.moq,
            leadTimeDays: data.leadTimeDays,
            shippingEstimateUsd:
              data.shippingEstimateUsd !== undefined && data.shippingEstimateUsd !== null
                ? data.shippingEstimateUsd.toFixed(2)
                : null,
            notes: data.notes ?? null,
          });
          if (rfq.status === 'open') {
            await tx.update(rfqs).set({ status: 'quoted' }).where(eq(rfqs.id, rfq.id));
          }
        });
        res.status(201).json({ id: quoteId });
      } catch (err) {
        next(err);
      }
    }
  );

  // --- MESSAGING (POLLING WITH MONOTONIC SEQ + EXPLICIT READ) ---
  app.get('/api/conversations', authenticate, async (req, res, next) => {
    try {
      let rows;
      if (req.user!.role === 'seller') {
        const [seller] = await db
          .select({ id: sellerProfiles.id })
          .from(sellerProfiles)
          .where(eq(sellerProfiles.userId, req.user!.sub))
          .limit(1);
        if (!seller) {
          res.json({ conversations: [] });
          return;
        }
        rows = await db
          .select({ conv: conversations, buyer: users, seller: sellerProfiles, product: products })
          .from(conversations)
          .innerJoin(users, eq(conversations.buyerId, users.id))
          .innerJoin(sellerProfiles, eq(conversations.sellerId, sellerProfiles.id))
          .leftJoin(products, eq(conversations.productId, products.id))
          .where(eq(conversations.sellerId, seller.id))
          .orderBy(desc(conversations.lastMessageAt));
      } else {
        rows = await db
          .select({ conv: conversations, buyer: users, seller: sellerProfiles, product: products })
          .from(conversations)
          .innerJoin(users, eq(conversations.buyerId, users.id))
          .innerJoin(sellerProfiles, eq(conversations.sellerId, sellerProfiles.id))
          .leftJoin(products, eq(conversations.productId, products.id))
          .where(eq(conversations.buyerId, req.user!.sub))
          .orderBy(desc(conversations.lastMessageAt));
      }

      res.json({
        conversations: rows.map((r) => ({
          id: r.conv.id,
          buyerId: r.conv.buyerId,
          buyerName: r.buyer.companyName || r.buyer.fullName,
          sellerId: r.conv.sellerId,
          sellerName: r.seller.businessName,
          sellerCity: r.seller.city,
          sellerSlug: r.seller.slug,
          productTitle: r.product?.title || 'Direct Factory Inquiry',
          lastMessageAt: r.conv.lastMessageAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/conversations', authenticate, requireRole('buyer'), async (req, res, next) => {
    try {
      const sellerId = String(req.body?.sellerId || '');
      const rfqId = req.body?.rfqId ? String(req.body.rfqId) : null;
      const productId = req.body?.productId ? String(req.body.productId) : null;
      if (!sellerId) throw new HttpError(400, 'sellerId is required');

      const rfqKey = rfqId ?? '';
      const [existing] = await db
        .select()
        .from(conversations)
        .where(
          and(
            eq(conversations.buyerId, req.user!.sub),
            eq(conversations.sellerId, sellerId),
            eq(conversations.rfqKey, rfqKey)
          )
        )
        .limit(1);

      if (existing) {
        res.json({ id: existing.id });
        return;
      }

      const id = newId();
      await db.insert(conversations).values({
        id,
        buyerId: req.user!.sub,
        sellerId,
        rfqId,
        productId,
        rfqKey,
      });
      res.status(201).json({ id });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/conversations/:id/messages', authenticate, async (req, res, next) => {
    try {
      const body = String(req.body?.body || '').trim();
      if (!body) throw new HttpError(400, 'Message body cannot be empty');

      const [conv] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, String(req.params.id)))
        .limit(1);
      if (!conv) throw new HttpError(404, 'Conversation not found');

      const [seller] = await db
        .select({ userId: sellerProfiles.userId })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.id, conv.sellerId))
        .limit(1);
      if (conv.buyerId !== req.user!.sub && seller?.userId !== req.user!.sub) {
        throw new HttpError(403, 'Forbidden');
      }

      const id = newId();
      const now = new Date();
      await db.insert(messages).values({
        id,
        conversationId: conv.id,
        senderId: req.user!.sub,
        body,
        attachments: [],
        createdAt: now,
      });
      await db
        .update(conversations)
        .set({ lastMessageAt: now })
        .where(eq(conversations.id, conv.id));

      const [created] = await db.select().from(messages).where(eq(messages.id, id)).limit(1);
      res.status(201).json({ message: created });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/conversations/:id/messages', authenticate, async (req, res, next) => {
    try {
      const afterSeq = Number(req.query.afterSeq || 0);
      const [conv] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, String(req.params.id)))
        .limit(1);
      if (!conv) throw new HttpError(404, 'Conversation not found');

      const [seller] = await db
        .select({ userId: sellerProfiles.userId })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.id, conv.sellerId))
        .limit(1);
      if (conv.buyerId !== req.user!.sub && seller?.userId !== req.user!.sub) {
        throw new HttpError(403, 'Forbidden');
      }

      const rows = await db
        .select()
        .from(messages)
        .where(and(eq(messages.conversationId, conv.id), gt(messages.seq, afterSeq)))
        .orderBy(messages.seq)
        .limit(100);

      const [readRow] = await db
        .select({ maxSeq: sql<number>`COALESCE(MAX(${messages.seq}), 0)` })
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conv.id),
            eq(messages.senderId, req.user!.sub),
            sql`${messages.readAt} IS NOT NULL`
          )
        );

      res.json({ messages: rows, partnerLastReadSeq: Number(readRow?.maxSeq ?? 0) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/conversations/:id/read', authenticate, async (req, res, next) => {
    try {
      await db
        .update(messages)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(messages.conversationId, String(req.params.id)),
            sql`${messages.senderId} <> ${req.user!.sub}`,
            sql`${messages.readAt} IS NULL`
          )
        );
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // --- OFFICIAL FACEBOOK PAGE AUTO-SYNC ---
  app.get('/api/facebook/status', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const [seller] = await db
        .select({ id: sellerProfiles.id })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) {
        res.json({ configured: Boolean(env.META_APP_ID && env.META_APP_SECRET), connection: null, posts: [] });
        return;
      }
      res.json(await facebookService.getSellerFacebookState(seller.id));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/facebook/connect', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const [seller] = await db
        .select({ id: sellerProfiles.id })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) throw new HttpError(400, 'Complete Step 1 of seller onboarding first');
      res.json({ oauthUrl: facebookService.buildFacebookOAuthUrl(seller.id) });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/facebook/callback', async (req, res, next) => {
    try {
      const code = String(req.query.code || '');
      const state = String(req.query.state || '');
      if (!code || !state) throw new HttpError(400, 'Missing Facebook OAuth code or state');
      await facebookService.handleOAuthCallback(code, state);
      res.redirect(`${env.FRONTEND_URL}/dashboard/seller/facebook?connected=1`);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/facebook/sync', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const [seller] = await db
        .select({ id: sellerProfiles.id })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) throw new HttpError(404, 'Seller profile not found');
      res.json(await facebookService.syncConnectedPagePosts(seller.id));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/facebook/posts/:id/import', authenticate, requireRole('seller'), async (req, res, next) => {
    try {
      const [seller] = await db
        .select({ id: sellerProfiles.id })
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, req.user!.sub))
        .limit(1);
      if (!seller) throw new HttpError(404, 'Seller profile not found');
      res.status(201).json(await facebookService.importDetectedPostToProduct(seller.id, String(req.params.id)));
    } catch (err) {
      next(err);
    }
  });

  // --- ADMIN VERIFICATION QUEUE ---
  app.get('/api/admin/verifications', authenticate, requireRole('admin'), async (_req, res, next) => {
    try {
      const docs = await db
        .select({ doc: verificationDocs, seller: sellerProfiles })
        .from(verificationDocs)
        .innerJoin(sellerProfiles, eq(verificationDocs.sellerId, sellerProfiles.id))
        .where(eq(verificationDocs.status, 'pending'))
        .orderBy(verificationDocs.createdAt);

      res.json({
        items: docs.map((d) => ({
          ...d.doc,
          signedUrl: signPrivateFileUrl(d.doc.storagePath, 300),
          seller: {
            id: d.seller.id,
            businessName: d.seller.businessName,
            city: d.seller.city,
            phoneNumber: d.seller.phoneNumber,
            whatsappNumber: d.seller.whatsappNumber,
            phoneVerified: Boolean(d.seller.phoneVerified),
            verificationCode: d.seller.verificationCode,
            verificationLevel: d.seller.verificationLevel,
          },
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post(
    '/api/admin/verifications/:id/review',
    authenticate,
    requireRole('admin'),
    async (req, res, next) => {
      try {
        const status = req.body?.status === 'approved' ? 'approved' : 'rejected';
        const reviewerNotes = String(req.body?.reviewerNotes || '').trim();
        if (status === 'rejected' && !reviewerNotes) {
          throw new HttpError(400, 'Rejection reason is required');
        }
        const [doc] = await db
          .select()
          .from(verificationDocs)
          .where(eq(verificationDocs.id, String(req.params.id)))
          .limit(1);
        if (!doc) throw new HttpError(404, 'Verification document not found');

        await db
          .update(verificationDocs)
          .set({
            status,
            reviewerNotes: reviewerNotes || null,
            reviewedBy: req.user!.sub,
            reviewedAt: new Date(),
          })
          .where(eq(verificationDocs.id, doc.id));

        if (req.body?.confirmPhone === true) {
          await db
            .update(sellerProfiles)
            .set({ phoneVerified: 1 })
            .where(eq(sellerProfiles.id, doc.sellerId));
        }

        const result = await recomputeSellerVerificationLevel(doc.sellerId);
        res.json({ ok: true, ...result });
      } catch (err) {
        next(err);
      }
    }
  );

  app.use(errorHandler);
  void ensureUploadDirs();
  return app;
}
