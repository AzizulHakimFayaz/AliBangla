import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, pool } from './index.js';
import {
  categories,
  productPriceTiers,
  products,
  sellerProfiles,
  users,
} from './schema.js';
import { env } from '../config/env.js';
import { generateVerificationCode, newId } from '../lib/ids.js';

const DEFAULT_CATEGORIES = [
  { slug: 'leather-goods', name: 'Leather Goods', displayOrder: 1 },
  { slug: 'jute-eco', name: 'Jute & Eco-Friendly', displayOrder: 2 },
  { slug: 'handicrafts', name: 'Handicrafts & Home Decor', displayOrder: 3 },
  { slug: 'ceramics', name: 'Ceramics & Tableware', displayOrder: 4 },
  { slug: 'knitwear-apparel', name: 'Knitwear & Apparel', displayOrder: 5 },
];

const SEED_SUPPLIERS = [
  {
    email: 'dhaka.leather@alibangla.com',
    fullName: 'Tariqul Islam',
    businessName: 'Bengal Hide & Craft Workshop',
    slug: 'bengal-hide-craft',
    supplierType: 'direct_factory' as const,
    city: 'Hazaribagh, Dhaka',
    bio: 'Direct leather goods factory operating 45 stitching machines and in-house brass debossing for US boutique and Amazon FBA brands since 2012.',
    phoneNumber: '+880 1711-284910',
    whatsappNumber: '+880 1711-284910',
    yearEstablished: 2012,
    employeeCountRange: '51-200' as const,
    monthlyCapacity: '8,500 bags / month',
    exportPort: 'Chattogram Sea / HSIA Dhaka Air',
    ercVerified: 1,
    oemCapabilities: ['Custom Logo Debossing', 'Private Packaging', 'Pattern & Tech Pack'],
    certifications: ['LWG', 'BSCI', 'SEDEX'],
    verificationLevel: 3,
    walkthroughVideoPath: 'seed/promo-workshop.jpg',
    avgResponseMinutes: 45,
  },
  {
    email: 'meghna.knit@alibangla.com',
    fullName: 'Kamrul Hasan',
    businessName: 'Meghna Organic Knitwear Ltd.',
    slug: 'meghna-organic-knitwear',
    supplierType: 'direct_factory' as const,
    city: 'Gazipur, Dhaka',
    bio: 'Vertical circular-knitting and garment factory supporting low-MOQ private label runs from 100 units per colorway with OEKO-TEX & GOTS organic cotton fleece.',
    phoneNumber: '+880 1713-552041',
    whatsappNumber: '+880 1713-552041',
    yearEstablished: 2009,
    employeeCountRange: '200+' as const,
    monthlyCapacity: '65,000 garments / month',
    exportPort: 'Chattogram Sea / HSIA Dhaka Air',
    ercVerified: 1,
    oemCapabilities: ['Custom Pantone Dyeing', 'Woven Neck Labels', 'Puff Print & Embroidery'],
    certifications: ['OEKO-TEX', 'GOTS', 'BSCI'],
    verificationLevel: 3,
    walkthroughVideoPath: 'seed/promo-oem.jpg',
    avgResponseMinutes: 35,
  },
  {
    email: 'dhamrai.ceramics@alibangla.com',
    fullName: 'Nusrat Jahan',
    businessName: 'Dhamrai Studio Ceramics',
    slug: 'dhamrai-studio-ceramics',
    supplierType: 'artisan_workshop' as const,
    city: 'Savar, Dhaka',
    bio: 'Small-batch wheel-thrown stoneware and terracotta artisan workshop offering lead-free reactive glazes, bottom logo stamping, and drop-tested FBA gift boxes.',
    phoneNumber: '+880 1819-604322',
    whatsappNumber: '+880 1819-604322',
    yearEstablished: 2017,
    employeeCountRange: '11-50' as const,
    monthlyCapacity: '12,000 ceramic pcs / month',
    exportPort: 'Chattogram Sea Port',
    ercVerified: 1,
    oemCapabilities: ['Custom Glaze Color', 'Bottom Stamp Logo', 'Drop-Tested Gift Boxes'],
    certifications: ['FDA_LEAD_FREE', 'SEDEX'],
    verificationLevel: 3,
    walkthroughVideoPath: 'seed/promo-workshop.jpg',
    avgResponseMinutes: 90,
  },
  {
    email: 'padma.jute@alibangla.com',
    fullName: 'Mahmudul Haque',
    businessName: 'Padma Golden Fiber Co.',
    slug: 'padma-golden-fiber',
    supplierType: 'direct_factory' as const,
    city: 'Narayanganj',
    bio: 'Eco-certified Bangladeshi jute mill and cut-and-sew manufacturer specializing in laminated shopping totes, custom-printed bags, and natural home baskets.',
    phoneNumber: '+880 1911-778230',
    whatsappNumber: '+880 1911-778230',
    yearEstablished: 2015,
    employeeCountRange: '51-200' as const,
    monthlyCapacity: '40,000 bags / month',
    exportPort: 'Chattogram Sea Port',
    ercVerified: 1,
    oemCapabilities: ['4-Color Screen Printing', 'Custom Handle Webbing', 'Woven Hangtags'],
    certifications: ['GOTS', 'SEDEX'],
    verificationLevel: 3,
    walkthroughVideoPath: 'seed/promo-workshop.jpg',
    avgResponseMinutes: 65,
  },
  {
    email: 'surma.cane@alibangla.com',
    fullName: 'Farhana Begum',
    businessName: 'Surma Artisan Cane & Bamboo',
    slug: 'surma-artisan-cane',
    supplierType: 'artisan_workshop' as const,
    city: 'Sylhet',
    bio: 'Cooperative of 35 master basketry and cane artisans crafting handwoven lighting shades, rattan trays, and sustainable home decor with low 50–75 piece MOQs.',
    phoneNumber: '+880 1716-391084',
    whatsappNumber: '+880 1716-391084',
    yearEstablished: 2018,
    employeeCountRange: '11-50' as const,
    monthlyCapacity: '3,500 craft units / month',
    exportPort: 'Chattogram Sea / HSIA Dhaka Air',
    ercVerified: 0,
    oemCapabilities: ['Custom Weave Size', 'UL-Listed US Cord Assembly', 'Eco Kraft Packaging'],
    certifications: ['BSCI'],
    verificationLevel: 2,
    walkthroughVideoPath: null,
    avgResponseMinutes: 120,
  },
  {
    email: 'delta.buying@alibangla.com',
    fullName: 'Rafiqul Alam',
    businessName: 'Delta Apparel & Craft Buying House',
    slug: 'delta-buying-house',
    supplierType: 'buying_house' as const,
    city: 'Uttara, Dhaka',
    bio: 'Licensed Dhaka buying house & QC office helping US Shopify and retail brands consolidate mixed apparel, leather, and jute orders across 14 audited partner factories.',
    phoneNumber: '+880 1715-882419',
    whatsappNumber: '+880 1715-882419',
    yearEstablished: 2014,
    employeeCountRange: '11-50' as const,
    monthlyCapacity: 'Multi-factory (100k+ pcs)',
    exportPort: 'Chattogram Sea / HSIA Dhaka Air',
    ercVerified: 1,
    oemCapabilities: ['Multi-Category Consolidation', 'AQL 2.5 On-Site QC', 'Tech Pack Sourcing'],
    certifications: ['BSCI', 'OEKO-TEX', 'SEDEX'],
    verificationLevel: 2,
    walkthroughVideoPath: null,
    avgResponseMinutes: 30,
  },
  {
    email: 'karnaphuli.export@alibangla.com',
    fullName: 'Sajjad Chowdhury',
    businessName: 'Karnaphuli Ready-Stock Exporters',
    slug: 'karnaphuli-exporters',
    supplierType: 'wholesale_exporter' as const,
    city: 'Chattogram',
    bio: 'Port-side Bangladeshi wholesale exporter stocking ready-to-ship organic blanks, jute totes, and home baskets directly sourced from local mills for 7-day dispatch.',
    phoneNumber: '+880 1817-940155',
    whatsappNumber: '+880 1817-940155',
    yearEstablished: 2016,
    employeeCountRange: '11-50' as const,
    monthlyCapacity: '25,000 stock units ready',
    exportPort: 'Chattogram Sea Port (Direct)',
    ercVerified: 1,
    oemCapabilities: ['Fast 7-Day Dispatch', 'Mixed Carton Lots', 'FBA Barcode Labeling'],
    certifications: ['SEDEX', 'OEKO-TEX'],
    verificationLevel: 2,
    walkthroughVideoPath: null,
    avgResponseMinutes: 40,
  },
];

const SEED_PRODUCTS = [
  {
    sellerSlug: 'bengal-hide-craft',
    slug: 'full-grain-leather-weekender-duffel',
    title: 'Full-Grain Vegetable-Tanned Leather Weekender Duffel',
    categorySlug: 'leather-goods',
    description:
      'Hand-cut 1.8mm full-grain buffalo leather weekender with antique brass YKK zippers, reinforced saddle stitching, interior laptop sleeve, and cotton twill lining. Ready for debossed custom brand logo and custom dust bags.',
    materials: 'Full-grain vegetable-tanned leather, solid brass hardware, 100% cotton twill lining',
    moq: 50,
    priceBasis: 'FOB' as const,
    leadTimeDays: 25,
    sampleAvailable: 1,
    samplePriceUsd: '68.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/prod-leather-bag.jpg', 'seed/promo-oem.jpg', 'seed/hero-showcase.jpg'],
    tiers: [
      { minQty: 50, maxQty: 149, unitPriceUsd: '42.00' },
      { minQty: 150, maxQty: 499, unitPriceUsd: '38.00' },
      { minQty: 500, maxQty: null, unitPriceUsd: '34.50' },
    ],
  },
  {
    sellerSlug: 'padma-golden-fiber',
    slug: 'laminated-bengali-jute-market-tote',
    title: 'Heavy-Duty Laminated Bengali Jute Market Tote',
    categorySlug: 'jute-eco',
    description:
      'Structured 14x14 natural golden jute market tote with wipe-clean interior lamination and soft padded forest-green cotton webbing handles. Supports 4-color screen printing and woven brand tags.',
    materials: '100% natural Bangladeshi jute (14x14 weave), padded cotton canvas handles',
    moq: 200,
    priceBasis: 'FOB' as const,
    leadTimeDays: 18,
    sampleAvailable: 1,
    samplePriceUsd: '18.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/prod-jute-tote.jpg', 'seed/promo-workshop.jpg', 'seed/hero-showcase.jpg'],
    tiers: [
      { minQty: 200, maxQty: 499, unitPriceUsd: '3.90' },
      { minQty: 500, maxQty: 1999, unitPriceUsd: '3.30' },
      { minQty: 2000, maxQty: null, unitPriceUsd: '2.85' },
    ],
  },
  {
    sellerSlug: 'dhamrai-studio-ceramics',
    slug: 'minimalist-matte-stoneware-mug-set',
    title: 'Minimalist Matte Stoneware Coffee Mug Set (2-Pack)',
    categorySlug: 'ceramics',
    description:
      'High-fired 12oz stoneware mug duo in satin oatmeal cream and charcoal forest glaze. Dishwasher and microwave safe, FDA lead-free tested, packed in drop-tested gift boxes ready for Amazon FBA.',
    materials: 'High-fired stoneware clay, FDA lead-free matte reactive glaze',
    moq: 150,
    priceBasis: 'FOB' as const,
    leadTimeDays: 28,
    sampleAvailable: 1,
    samplePriceUsd: '28.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/prod-ceramic-mugs.jpg', 'seed/promo-workshop.jpg', 'seed/hero-showcase.jpg'],
    tiers: [
      { minQty: 150, maxQty: 499, unitPriceUsd: '6.90' },
      { minQty: 500, maxQty: 999, unitPriceUsd: '6.10' },
      { minQty: 1000, maxQty: null, unitPriceUsd: '5.40' },
    ],
  },
  {
    sellerSlug: 'meghna-organic-knitwear',
    slug: '400gsm-organic-cotton-heavyweight-hoodie',
    title: '400GSM Organic Combed Cotton Heavyweight Hoodie',
    categorySlug: 'knitwear-apparel',
    description:
      'Drop-shoulder boxy fit pullover hoodie knitted from 100% GOTS-certified organic ring-spun cotton French terry. Includes custom woven neck labels, embroidery/puff print options, and Pantone garment dyeing.',
    materials: '100% GOTS organic combed cotton French terry (400 GSM), 2x2 rib cuffs',
    moq: 100,
    priceBasis: 'FOB' as const,
    leadTimeDays: 22,
    sampleAvailable: 1,
    samplePriceUsd: '35.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/prod-cotton-hoodie.jpg', 'seed/promo-oem.jpg', 'seed/hero-showcase.jpg'],
    tiers: [
      { minQty: 100, maxQty: 299, unitPriceUsd: '14.50' },
      { minQty: 300, maxQty: 999, unitPriceUsd: '12.60' },
      { minQty: 1000, maxQty: null, unitPriceUsd: '11.20' },
    ],
  },
  {
    sellerSlug: 'surma-artisan-cane',
    slug: 'handwoven-bamboo-cane-table-lamp',
    title: 'Handwoven Bamboo & Cane Table Lamp with Walnut Base',
    categorySlug: 'handicrafts',
    description:
      'Artisan-woven natural rattan and Sylhet bamboo shade paired with a turned solid wood base and UL-listed US cord set (E26 socket). Ideal for boutique interior retailers and DTC home brands.',
    materials: 'Natural Sylhet bamboo & rattan cane, solid walnut-stained hardwood base, UL-listed US cord',
    moq: 75,
    priceBasis: 'FOB' as const,
    leadTimeDays: 30,
    sampleAvailable: 1,
    samplePriceUsd: '42.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/prod-cane-lamp.jpg', 'seed/promo-workshop.jpg', 'seed/hero-showcase.jpg'],
    tiers: [
      { minQty: 75, maxQty: 199, unitPriceUsd: '18.50' },
      { minQty: 200, maxQty: 499, unitPriceUsd: '16.40' },
      { minQty: 500, maxQty: null, unitPriceUsd: '14.80' },
    ],
  },
  {
    sellerSlug: 'bengal-hide-craft',
    slug: 'hand-stitched-full-grain-bifold-wallet',
    title: 'Hand-Stitched Espresso Full-Grain Bifold Wallet (RFID)',
    categorySlug: 'leather-goods',
    description:
      'Slim 6-slot full-grain cowhide bifold wallet with built-in RFID shielding, burnished edges, and waxed linen thread. Custom blind-debossed logo and matte rigid gift box packaging available.',
    materials: 'Full-grain cowhide leather, RFID shielding lining, waxed polyester thread',
    moq: 100,
    priceBasis: 'FOB' as const,
    leadTimeDays: 16,
    sampleAvailable: 1,
    samplePriceUsd: '22.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/prod-leather-wallet.jpg', 'seed/prod-leather-bag.jpg', 'seed/promo-oem.jpg'],
    tiers: [
      { minQty: 100, maxQty: 299, unitPriceUsd: '8.40' },
      { minQty: 300, maxQty: 999, unitPriceUsd: '7.10' },
      { minQty: 1000, maxQty: null, unitPriceUsd: '6.20' },
    ],
  },
  {
    sellerSlug: 'padma-golden-fiber',
    slug: 'handwoven-seagrass-jute-storage-basket',
    title: 'Handwoven Seagrass & Jute Storage Basket (Set of 3)',
    categorySlug: 'jute-eco',
    description:
      'Nestable set of 3 coiled jute and hogla seagrass storage baskets with riveted full-grain leather side handles. Ships nested to optimize US sea-freight cubic volume.',
    materials: 'Braided Bengali jute, hogla seagrass, vegetable-tanned leather handles',
    moq: 100,
    priceBasis: 'FOB' as const,
    leadTimeDays: 24,
    sampleAvailable: 1,
    samplePriceUsd: '34.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/prod-woven-basket.jpg', 'seed/prod-jute-tote.jpg', 'seed/promo-workshop.jpg'],
    tiers: [
      { minQty: 100, maxQty: 299, unitPriceUsd: '12.90' },
      { minQty: 300, maxQty: 799, unitPriceUsd: '11.20' },
      { minQty: 800, maxQty: null, unitPriceUsd: '9.80' },
    ],
  },
  {
    sellerSlug: 'karnaphuli-exporters',
    slug: 'ready-stock-blank-organic-hoodies',
    title: 'Ready-to-Ship Blank 400GSM Organic Hoodies (Mixed Sizes)',
    categorySlug: 'knitwear-apparel',
    description:
      'In-stock blank heavyweight organic cotton hoodies warehoused in Chattogram for 7-day dispatch. Ideal for US screen-printing studios, merch brands, and fast restocks.',
    materials: '100% OEKO-TEX combed cotton fleece (400 GSM), tear-away neck tag',
    moq: 50,
    priceBasis: 'FOB' as const,
    leadTimeDays: 7,
    sampleAvailable: 1,
    samplePriceUsd: '29.00',
    customBranding: 0,
    orderMode: 'ready_to_ship' as const,
    images: ['seed/prod-cotton-hoodie.jpg', 'seed/promo-oem.jpg'],
    tiers: [
      { minQty: 50, maxQty: 199, unitPriceUsd: '15.20' },
      { minQty: 200, maxQty: 499, unitPriceUsd: '13.60' },
      { minQty: 500, maxQty: null, unitPriceUsd: '12.40' },
    ],
  },
  {
    sellerSlug: 'delta-buying-house',
    slug: 'private-label-capsule-sourcing-bundle',
    title: 'Private Label Apparel & Leather Capsule Sourcing Bundle',
    categorySlug: 'knitwear-apparel',
    description:
      'Turnkey multi-SKU sourcing managed by our licensed Dhaka buying house with AQL 2.5 pre-shipment inspection across OEKO-TEX knitwear and LWG leather partners.',
    materials: 'Custom tech-pack fabrics (organic cotton, linen, vegetable-tanned leather)',
    moq: 100,
    priceBasis: 'FOB' as const,
    leadTimeDays: 25,
    sampleAvailable: 1,
    samplePriceUsd: '45.00',
    customBranding: 1,
    orderMode: 'made_to_order' as const,
    images: ['seed/promo-oem.jpg', 'seed/prod-cotton-hoodie.jpg'],
    tiers: [
      { minQty: 100, maxQty: 299, unitPriceUsd: '14.00' },
      { minQty: 300, maxQty: 999, unitPriceUsd: '10.50' },
      { minQty: 1000, maxQty: null, unitPriceUsd: '8.50' },
    ],
  },
  {
    sellerSlug: 'karnaphuli-exporters',
    slug: 'ready-stock-natural-jute-totes',
    title: 'Ready-Stock Natural Jute Promotional Totes (7-Day Ship)',
    categorySlug: 'jute-eco',
    description:
      'Plain blank laminated jute grocery totes ready in Chattogram port warehouse for immediate air or LCL sea shipment to US wholesalers and print shops.',
    materials: 'Natural Bengali jute, reinforced cotton webbing handles',
    moq: 100,
    priceBasis: 'FOB' as const,
    leadTimeDays: 7,
    sampleAvailable: 1,
    samplePriceUsd: '16.00',
    customBranding: 0,
    orderMode: 'ready_to_ship' as const,
    images: ['seed/prod-jute-tote.jpg', 'seed/prod-woven-basket.jpg'],
    tiers: [
      { minQty: 100, maxQty: 499, unitPriceUsd: '4.10' },
      { minQty: 500, maxQty: 1499, unitPriceUsd: '3.50' },
      { minQty: 1500, maxQty: null, unitPriceUsd: '3.10' },
    ],
  },
];

async function seed() {
  for (const cat of DEFAULT_CATEGORIES) {
    await db
      .insert(categories)
      .values(cat)
      .onDuplicateKeyUpdate({ set: { name: cat.name, displayOrder: cat.displayOrder } });
  }

  const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  const [existingAdmin] = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
    await db.insert(users).values({
      id: newId(),
      email: adminEmail,
      passwordHash,
      emailVerified: 1,
      role: 'admin',
      fullName: 'AliBangla Admin',
      country: 'US',
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  }

  // Seed verified Bangladeshi suppliers into MariaDB
  const sellerIdBySlug = new Map<string, string>();
  const defaultSellerPassword = await bcrypt.hash('Supplier123!', 10);

  for (const sup of SEED_SUPPLIERS) {
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, sup.email))
      .limit(1);

    const userId = existingUser ? existingUser.id : newId();
    if (!existingUser) {
      await db.insert(users).values({
        id: userId,
        email: sup.email,
        passwordHash: defaultSellerPassword,
        emailVerified: 1,
        role: 'seller',
        fullName: sup.fullName,
        companyName: sup.businessName,
        country: 'BD',
      });
    }

    const [existingProfile] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.slug, sup.slug))
      .limit(1);

    const sellerId = existingProfile ? existingProfile.id : newId();
    if (!existingProfile) {
      await db.insert(sellerProfiles).values({
        id: sellerId,
        userId,
        businessName: sup.businessName,
        slug: sup.slug,
        supplierType: sup.supplierType,
        city: sup.city,
        bio: sup.bio,
        phoneNumber: sup.phoneNumber,
        whatsappNumber: sup.whatsappNumber,
        showContactPublicly: 1,
        phoneVerified: 1,
        yearEstablished: sup.yearEstablished,
        employeeCountRange: sup.employeeCountRange,
        monthlyCapacity: sup.monthlyCapacity,
        exportPort: sup.exportPort,
        ercVerified: sup.ercVerified,
        oemCapabilities: sup.oemCapabilities,
        exportExperience: 1,
        certifications: sup.certifications,
        verificationCode: generateVerificationCode(),
        verificationLevel: sup.verificationLevel,
        walkthroughVideoPath: sup.walkthroughVideoPath,
        avgResponseMinutes: sup.avgResponseMinutes,
        isPublished: 1,
      });
      console.log(`Seeded supplier: ${sup.businessName}`);
    }
    sellerIdBySlug.set(sup.slug, sellerId);
  }

  // Seed wholesale products & price tiers into MariaDB
  for (const prod of SEED_PRODUCTS) {
    const [existingProd] = await db
      .select()
      .from(products)
      .where(eq(products.slug, prod.slug))
      .limit(1);
    if (existingProd) continue;

    const sellerId = sellerIdBySlug.get(prod.sellerSlug);
    if (!sellerId) continue;

    const productId = newId();
    const prices = prod.tiers.map((t) => Number(t.unitPriceUsd));
    await db.insert(products).values({
      id: productId,
      sellerId,
      title: prod.title,
      slug: prod.slug,
      categorySlug: prod.categorySlug,
      description: prod.description,
      materials: prod.materials,
      moq: prod.moq,
      minPriceUsd: Math.min(...prices).toFixed(2),
      maxPriceUsd: Math.max(...prices).toFixed(2),
      priceBasis: prod.priceBasis,
      leadTimeDays: prod.leadTimeDays,
      sampleAvailable: prod.sampleAvailable,
      samplePriceUsd: prod.samplePriceUsd,
      customBranding: prod.customBranding,
      orderMode: prod.orderMode,
      images: prod.images,
      status: 'active',
    });

    for (const tier of prod.tiers) {
      await db.insert(productPriceTiers).values({
        id: newId(),
        productId,
        minQty: tier.minQty,
        maxQty: tier.maxQty,
        unitPriceUsd: tier.unitPriceUsd,
      });
    }
    console.log(`Seeded product: ${prod.title}`);
  }

  // Copy tracked seed-assets images into the active UPLOAD_DIR/public/seed/ (works with Railway Volumes)
  const seedAssetsDir = path.resolve(process.cwd(), 'seed-assets');
  const targetSeedDir = path.resolve(env.UPLOAD_DIR, 'public', 'seed');
  try {
    await fs.mkdir(targetSeedDir, { recursive: true });
    const assetFiles = await fs.readdir(seedAssetsDir);
    for (const file of assetFiles) {
      const dest = path.join(targetSeedDir, file);
      try {
        await fs.access(dest);
      } catch {
        await fs.copyFile(path.join(seedAssetsDir, file), dest);
      }
    }
  } catch {
    // seed-assets optional
  }

  console.log('Database seed complete.');
}

seed()
  .then(() => pool.end())
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
