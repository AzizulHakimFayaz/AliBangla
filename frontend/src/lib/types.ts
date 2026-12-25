export type PriceBasis = 'EXW' | 'FOB' | 'CNF' | 'DDP';

export type SupplierType =
  | 'direct_factory'
  | 'artisan_workshop'
  | 'buying_house'
  | 'wholesale_exporter';

export type OrderMode = 'ready_to_ship' | 'made_to_order';

export interface Category {
  slug: string;
  name: string;
  displayOrder: number;
  productCount?: number;
}

export interface PriceTier {
  minQty: number;
  maxQty: number | null;
  unitPriceUsd: number;
}

export interface PublicSupplier {
  id: string;
  businessName: string;
  slug: string;
  supplierType: SupplierType;
  city: string;
  bio: string;
  yearEstablished: number;
  employeeCountRange: '1-10' | '11-50' | '51-200' | '200+';
  monthlyCapacity: string;
  exportPort: string;
  ercVerified: boolean;
  oemCapabilities: string[];
  mainProducts: string[];
  phoneNumber: string | null;
  whatsappNumber: string | null;
  showContactPublicly?: boolean;
  exportExperience: boolean;
  certifications: string[];
  verificationLevel: 0 | 1 | 2 | 3;
  walkthroughVideoPath: string | null;
  avgResponseMinutes: number;
  isPublished: boolean;
}

export interface CatalogProduct {
  id: string;
  sellerId: string;
  title: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  description: string;
  materials: string;
  moq: number;
  minPriceUsd: number;
  maxPriceUsd: number;
  priceBasis: PriceBasis;
  leadTimeDays: number;
  sampleAvailable: boolean;
  samplePriceUsd: number | null;
  customBranding: boolean;
  orderMode: OrderMode;
  images: string[];
  badge?: string;
  priceTiers: PriceTier[];
  seller: PublicSupplier;
}

export interface SupplierWithProducts extends PublicSupplier {
  featuredProducts: CatalogProduct[];
}

export interface RfqDraftItem {
  id: string;
  productId?: string;
  productTitle: string;
  supplierName: string;
  targetQty: number;
  priceBasis: PriceBasis;
  destinationZip: string;
  requirements: string;
  createdAt: string;
  status: 'open' | 'quoted' | 'closed';
}
