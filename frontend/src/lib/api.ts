import type {
  CatalogProduct,
  Category,
  OrderMode,
  PublicSupplier,
  SupplierType,
  SupplierWithProducts,
} from './types';

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export interface ProductQueryParams {
  q?: string;
  category?: string;
  supplierType?: SupplierType | '';
  orderMode?: OrderMode | '';
  minVerificationLevel?: number;
  maxMoq?: number;
  maxPrice?: number;
  priceBasis?: string;
  sampleAvailable?: boolean;
  customBranding?: boolean;
  sort?: 'newest' | 'price_asc' | 'moq_asc';
}

export interface SupplierQueryParams {
  q?: string;
  supplierType?: SupplierType | '';
  city?: string;
  minVerificationLevel?: number;
  certification?: string;
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_URL}/api/categories`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.categories) ? data.categories : [];
  } catch {
    return [];
  }
}

export async function fetchProducts(params: ProductQueryParams = {}): Promise<CatalogProduct[]> {
  try {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.supplierType) qs.set('supplierType', params.supplierType);
    if (params.orderMode) qs.set('orderMode', params.orderMode);
    if (params.minVerificationLevel) {
      qs.set('minVerificationLevel', String(params.minVerificationLevel));
    }
    if (params.maxMoq) qs.set('maxMoq', String(params.maxMoq));
    if (params.maxPrice) qs.set('maxPrice', String(params.maxPrice));
    if (params.sampleAvailable) qs.set('sampleAvailable', 'true');
    if (params.customBranding) qs.set('customBranding', 'true');

    const res = await fetch(`${API_URL}/api/products?${qs.toString()}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.products) ? data.products : [];
  } catch {
    return [];
  }
}

export async function fetchSuppliers(
  params: SupplierQueryParams = {}
): Promise<SupplierWithProducts[]> {
  try {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.supplierType) qs.set('supplierType', params.supplierType);
    if (params.city) qs.set('city', params.city);
    if (params.minVerificationLevel) {
      qs.set('minVerificationLevel', String(params.minVerificationLevel));
    }

    const res = await fetch(`${API_URL}/api/suppliers?${qs.toString()}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.suppliers) ? data.suppliers : [];
  } catch {
    return [];
  }
}

export async function fetchProductBySlug(slug: string): Promise<CatalogProduct | null> {
  try {
    const res = await fetch(`${API_URL}/api/products/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.product ?? null;
  } catch {
    return null;
  }
}

export async function fetchSupplierBySlug(
  slug: string
): Promise<{ supplier: PublicSupplier; products: CatalogProduct[] } | null> {
  try {
    const res = await fetch(`${API_URL}/api/suppliers/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.supplier ? data : null;
  } catch {
    return null;
  }
}
