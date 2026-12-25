import type { Category, SupplierType } from './types';

/** Static UI classification metadata & guide copy (all catalog/supplier data comes from MariaDB) */
export const SUPPLIER_TYPE_META: Record<
  SupplierType,
  { label: string; shortLabel: string; description: string; badgeBg: string; badgeText: string }
> = {
  direct_factory: {
    label: 'Direct Factory / Manufacturer',
    shortLabel: 'Direct Factory',
    description: 'Owns machinery & production floor (verified via 60s video)',
    badgeBg: '#ECFDF5',
    badgeText: '#065F46',
  },
  artisan_workshop: {
    label: 'Artisan Workshop / Cooperative',
    shortLabel: 'Artisan Workshop',
    description: 'Small-batch handmade craft studio ideal for low MOQs',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
  },
  buying_house: {
    label: 'Buying House / Sourcing Agent',
    shortLabel: 'Buying House',
    description: 'Licensed Dhaka sourcing office managing QA across multiple mills',
    badgeBg: '#EFF6FF',
    badgeText: '#1E40AF',
  },
  wholesale_exporter: {
    label: 'Wholesale Trader / Exporter',
    shortLabel: 'Wholesale Exporter',
    description: 'Ready-stock bulk exporter for fast shipping without long lead times',
    badgeBg: '#F3E8FF',
    badgeText: '#6B21A8',
  },
};

export const CATEGORIES: Category[] = [
  { slug: 'leather-goods', name: 'Leather Goods', displayOrder: 1 },
  { slug: 'jute-eco', name: 'Jute & Eco-Friendly', displayOrder: 2 },
  { slug: 'handicrafts', name: 'Handicrafts & Home Decor', displayOrder: 3 },
  { slug: 'ceramics', name: 'Ceramics & Tableware', displayOrder: 4 },
  { slug: 'knitwear-apparel', name: 'Knitwear & Apparel', displayOrder: 5 },
];

export const SOURCING_GUIDES = [
  {
    id: 'guide-1',
    title: 'Direct Factory vs. Buying House vs. Exporter: Which Fits Your Brand?',
    category: 'Supplier Classes',
    date: 'Dec 18, 2026',
    image: '/images/promo-workshop.jpg',
    excerpt:
      'Learn when to work directly with a Dhaka manufacturer versus consolidating mixed low-MOQ orders through a licensed buying house.',
  },
  {
    id: 'guide-2',
    title: 'EXW vs. FOB Chattogram: Pricing Guide for US Brands',
    category: 'Logistics',
    date: 'Dec 12, 2026',
    image: '/images/prod-leather-bag.jpg',
    excerpt:
      'Understand exactly what is included in factory-gate EXW quotes versus port-delivered FOB Dhaka/Chattogram pricing before ordering.',
  },
  {
    id: 'guide-3',
    title: 'How Coded 60-Second Workshop Videos Eliminate Fake Middlemen',
    category: 'Verification',
    date: 'Dec 05, 2026',
    image: '/images/prod-ceramic-mugs.jpg',
    excerpt:
      'Every Level 3 factory holds up a unique verification code on camera before panning across live sewing, tanning, or kiln lines.',
  },
];

export const CERTIFICATIONS_AND_HUBS = [
  { label: 'OEKO-TEX', sub: 'Textile Safety' },
  { label: 'LWG Gold', sub: 'Leather Standard' },
  { label: 'GOTS', sub: 'Organic Fiber' },
  { label: 'BSCI', sub: 'Ethical Audit' },
  { label: 'SEDEX', sub: 'Supply Chain' },
  { label: 'DHAKA', sub: 'Leather & Apparel' },
  { label: 'CHATTOGRAM', sub: 'Export Port' },
  { label: 'NARAYANGANJ', sub: 'Knit & Jute Hub' },
];
