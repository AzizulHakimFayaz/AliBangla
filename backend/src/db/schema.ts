import {
  bigint,
  char,
  customType,
  datetime,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  smallint,
  text,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';

/** Parse-safe JSON column for MySQL 8 and MariaDB 10.6+ (MariaDB returns strings via mysql2) */
function jsonArray<T = string>(name: string) {
  return customType<{ data: T[]; driverData: string | T[] }>({
    dataType() {
      return 'json';
    },
    toDriver(value: T[]): string {
      return JSON.stringify(value ?? []);
    },
    fromDriver(value: string | T[]): T[] {
      if (Array.isArray(value)) return value;
      if (typeof value === 'string') {
        try {
          const parsed = JSON.parse(value);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
      return [];
    },
  })(name);
}

export const categories = mysqlTable('categories', {
  slug: varchar('slug', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 120 }).notNull().unique(),
  displayOrder: int('display_order').notNull().default(0),
});

export const users = mysqlTable('users', {
  id: char('id', { length: 36 }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  emailVerified: tinyint('email_verified').notNull().default(0),
  role: mysqlEnum('role', ['buyer', 'seller', 'admin']).notNull().default('buyer'),
  fullName: varchar('full_name', { length: 160 }).notNull(),
  companyName: varchar('company_name', { length: 160 }),
  businessType: mysqlEnum('business_type', [
    'amazon_fba',
    'shopify_dtc',
    'etsy_artisan',
    'boutique_retail',
    'wholesaler',
    'other',
  ]),
  storeUrl: varchar('store_url', { length: 500 }),
  country: char('country', { length: 2 }).notNull().default('US'),
  avatarPath: varchar('avatar_path', { length: 500 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  updatedAt: datetime('updated_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const refreshTokens = mysqlTable('refresh_tokens', {
  id: char('id', { length: 36 }).primaryKey(),
  userId: char('user_id', { length: 36 }).notNull(),
  tokenHash: char('token_hash', { length: 64 }).notNull().unique(),
  expiresAt: datetime('expires_at', { fsp: 3 }).notNull(),
  revokedAt: datetime('revoked_at', { fsp: 3 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const authTokens = mysqlTable('auth_tokens', {
  id: char('id', { length: 36 }).primaryKey(),
  userId: char('user_id', { length: 36 }).notNull(),
  purpose: mysqlEnum('purpose', ['email_verify', 'password_reset']).notNull(),
  tokenHash: char('token_hash', { length: 64 }).notNull().unique(),
  expiresAt: datetime('expires_at', { fsp: 3 }).notNull(),
  usedAt: datetime('used_at', { fsp: 3 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const uploadedFiles = mysqlTable('uploaded_files', {
  id: char('id', { length: 36 }).primaryKey(),
  ownerUserId: char('owner_user_id', { length: 36 }).notNull(),
  purpose: mysqlEnum('purpose', [
    'product_image',
    'verification_doc',
    'walkthrough_video',
    'rfq_reference',
    'message_attachment',
    'avatar',
  ]).notNull(),
  visibility: mysqlEnum('visibility', ['public', 'private']).notNull(),
  storagePath: varchar('storage_path', { length: 500 }).notNull().unique(),
  mimeType: varchar('mime_type', { length: 100 }).notNull(),
  sizeBytes: bigint('size_bytes', { mode: 'number', unsigned: true }).notNull(),
  ticketJti: char('ticket_jti', { length: 36 }).unique(),
  attachedAt: datetime('attached_at', { fsp: 3 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const sellerProfiles = mysqlTable('seller_profiles', {
  id: char('id', { length: 36 }).primaryKey(),
  userId: char('user_id', { length: 36 }).notNull().unique(),
  businessName: varchar('business_name', { length: 200 }).notNull(),
  slug: varchar('slug', { length: 220 }).notNull().unique(),
  supplierType: mysqlEnum('supplier_type', [
    'direct_factory',
    'artisan_workshop',
    'buying_house',
    'wholesale_exporter',
  ])
    .notNull()
    .default('direct_factory'),
  city: varchar('city', { length: 100 }).notNull(),
  factoryAddress: text('factory_address'),
  bio: text('bio'),
  phoneNumber: varchar('phone_number', { length: 32 }),
  whatsappNumber: varchar('whatsapp_number', { length: 32 }),
  showContactPublicly: tinyint('show_contact_publicly').notNull().default(1),
  phoneVerified: tinyint('phone_verified').notNull().default(0),
  yearEstablished: smallint('year_established', { unsigned: true }),
  employeeCountRange: mysqlEnum('employee_count_range', ['1-10', '11-50', '51-200', '200+']),
  monthlyCapacity: varchar('monthly_capacity', { length: 120 }),
  exportPort: varchar('export_port', { length: 120 }),
  ercVerified: tinyint('erc_verified').notNull().default(0),
  oemCapabilities: jsonArray<string>('oem_capabilities').notNull(),
  exportExperience: tinyint('export_experience').notNull().default(0),
  certifications: jsonArray<string>('certifications').notNull(),
  verificationCode: varchar('verification_code', { length: 16 }).notNull().unique(),
  verificationLevel: tinyint('verification_level', { unsigned: true }).notNull().default(0),
  walkthroughVideoPath: varchar('walkthrough_video_path', { length: 500 }),
  avgResponseMinutes: int('avg_response_minutes', { unsigned: true }),
  isPublished: tinyint('is_published').notNull().default(0),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  updatedAt: datetime('updated_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const verificationDocs = mysqlTable('verification_docs', {
  id: char('id', { length: 36 }).primaryKey(),
  sellerId: char('seller_id', { length: 36 }).notNull(),
  docType: mysqlEnum('doc_type', [
    'nid',
    'trade_license',
    'bin_tin',
    'erc',
    'walkthrough_video',
  ]).notNull(),
  storagePath: varchar('storage_path', { length: 500 }).notNull(),
  status: mysqlEnum('status', ['pending', 'approved', 'rejected']).notNull().default('pending'),
  reviewerNotes: text('reviewer_notes'),
  reviewedBy: char('reviewed_by', { length: 36 }),
  reviewedAt: datetime('reviewed_at', { fsp: 3 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const products = mysqlTable('products', {
  id: char('id', { length: 36 }).primaryKey(),
  sellerId: char('seller_id', { length: 36 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 280 }).notNull().unique(),
  categorySlug: varchar('category_slug', { length: 64 }).notNull(),
  description: text('description').notNull(),
  materials: varchar('materials', { length: 500 }).notNull(),
  moq: int('moq', { unsigned: true }).notNull(),
  minPriceUsd: decimal('min_price_usd', { precision: 10, scale: 2 }),
  maxPriceUsd: decimal('max_price_usd', { precision: 10, scale: 2 }),
  priceBasis: mysqlEnum('price_basis', ['EXW', 'FOB', 'CNF', 'DDP']).notNull().default('FOB'),
  leadTimeDays: int('lead_time_days', { unsigned: true }).notNull(),
  sampleAvailable: tinyint('sample_available').notNull().default(1),
  samplePriceUsd: decimal('sample_price_usd', { precision: 10, scale: 2 }),
  customBranding: tinyint('custom_branding').notNull().default(0),
  orderMode: mysqlEnum('order_mode', ['ready_to_ship', 'made_to_order'])
    .notNull()
    .default('made_to_order'),
  images: jsonArray<string>('images').notNull(),
  status: mysqlEnum('status', ['draft', 'active', 'archived', 'suspended']).notNull().default('draft'),
  moderationNotes: text('moderation_notes'),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  updatedAt: datetime('updated_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const productPriceTiers = mysqlTable(
  'product_price_tiers',
  {
    id: char('id', { length: 36 }).primaryKey(),
    productId: char('product_id', { length: 36 }).notNull(),
    minQty: int('min_qty', { unsigned: true }).notNull(),
    maxQty: int('max_qty', { unsigned: true }),
    unitPriceUsd: decimal('unit_price_usd', { precision: 10, scale: 2 }).notNull(),
  },
  (t) => [uniqueIndex('uq_product_min_qty').on(t.productId, t.minQty)]
);

export const savedProducts = mysqlTable(
  'saved_products',
  {
    buyerId: char('buyer_id', { length: 36 }).notNull(),
    productId: char('product_id', { length: 36 }).notNull(),
    createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (t) => [primaryKey({ columns: [t.buyerId, t.productId] })]
);

export const rfqs = mysqlTable('rfqs', {
  id: char('id', { length: 36 }).primaryKey(),
  buyerId: char('buyer_id', { length: 36 }).notNull(),
  rfqType: mysqlEnum('rfq_type', ['direct', 'open']).notNull(),
  targetSellerId: char('target_seller_id', { length: 36 }),
  productId: char('product_id', { length: 36 }),
  title: varchar('title', { length: 255 }).notNull(),
  categorySlug: varchar('category_slug', { length: 64 }).notNull(),
  targetQty: int('target_qty', { unsigned: true }).notNull(),
  targetPriceUsd: decimal('target_price_usd', { precision: 10, scale: 2 }),
  preferredPriceBasis: mysqlEnum('preferred_price_basis', ['EXW', 'FOB', 'CNF', 'DDP'])
    .notNull()
    .default('FOB'),
  destinationZip: varchar('destination_zip', { length: 20 }).notNull(),
  requirements: text('requirements').notNull(),
  referenceImages: jsonArray<string>('reference_images').notNull(),
  status: mysqlEnum('status', ['open', 'quoted', 'closed']).notNull().default('open'),
  acceptedQuoteId: char('accepted_quote_id', { length: 36 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  updatedAt: datetime('updated_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const rfqQuotes = mysqlTable(
  'rfq_quotes',
  {
    id: char('id', { length: 36 }).primaryKey(),
    rfqId: char('rfq_id', { length: 36 }).notNull(),
    sellerId: char('seller_id', { length: 36 }).notNull(),
    quotedUnitPriceUsd: decimal('quoted_unit_price_usd', { precision: 10, scale: 2 }).notNull(),
    priceBasis: mysqlEnum('price_basis', ['EXW', 'FOB', 'CNF', 'DDP']).notNull().default('FOB'),
    moq: int('moq', { unsigned: true }).notNull(),
    leadTimeDays: int('lead_time_days', { unsigned: true }).notNull(),
    shippingEstimateUsd: decimal('shipping_estimate_usd', { precision: 10, scale: 2 }),
    notes: text('notes'),
    status: mysqlEnum('status', ['sent', 'accepted', 'declined']).notNull().default('sent'),
    createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    updatedAt: datetime('updated_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (t) => [uniqueIndex('uq_quote_rfq_seller').on(t.rfqId, t.sellerId)]
);

export const conversations = mysqlTable(
  'conversations',
  {
    id: char('id', { length: 36 }).primaryKey(),
    buyerId: char('buyer_id', { length: 36 }).notNull(),
    sellerId: char('seller_id', { length: 36 }).notNull(),
    rfqId: char('rfq_id', { length: 36 }),
    productId: char('product_id', { length: 36 }),
    rfqKey: char('rfq_key', { length: 36 }).notNull().default(''),
    lastMessageAt: datetime('last_message_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
    createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (t) => [uniqueIndex('uq_conversation').on(t.buyerId, t.sellerId, t.rfqKey)]
);

export const messages = mysqlTable('messages', {
  id: char('id', { length: 36 }).primaryKey(),
  seq: bigint('seq', { mode: 'number', unsigned: true }).autoincrement().notNull().unique(),
  conversationId: char('conversation_id', { length: 36 }).notNull(),
  senderId: char('sender_id', { length: 36 }).notNull(),
  body: text('body').notNull(),
  attachments: jsonArray<string>('attachments').notNull(),
  readAt: datetime('read_at', { fsp: 3 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const facebookConnections = mysqlTable('facebook_connections', {
  id: char('id', { length: 36 }).primaryKey(),
  sellerId: char('seller_id', { length: 36 }).notNull().unique(),
  pageId: varchar('page_id', { length: 64 }).notNull(),
  pageName: varchar('page_name', { length: 200 }).notNull(),
  pageAccessTokenEnc: text('page_access_token_enc').notNull(),
  autoSyncEnabled: tinyint('auto_sync_enabled').notNull().default(1),
  lastSyncedAt: datetime('last_synced_at', { fsp: 3 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  updatedAt: datetime('updated_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
});

export const facebookImportedPosts = mysqlTable(
  'facebook_imported_posts',
  {
    id: char('id', { length: 36 }).primaryKey(),
    sellerId: char('seller_id', { length: 36 }).notNull(),
    fbPostId: varchar('fb_post_id', { length: 120 }).notNull(),
    rawMessage: text('raw_message').notNull(),
    rawImageUrls: jsonArray<string>('raw_image_urls').notNull(),
    extractedData: text('extracted_data').notNull(),
    status: mysqlEnum('status', ['detected', 'imported', 'ignored']).notNull().default('detected'),
    productId: char('product_id', { length: 36 }),
    postedAt: datetime('posted_at', { fsp: 3 }),
    createdAt: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  },
  (t) => [uniqueIndex('uq_fb_seller_post').on(t.sellerId, t.fbPostId)]
);
