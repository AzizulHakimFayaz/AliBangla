import { CATEGORIES, PRODUCTS, SUPPLIERS } from './catalog-data';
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
    const res = await fetch(`${API_URL}/api/categories`, { next: { revalidate: 60 } });
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    if (Array.isArray(data.categories) && data.categories.length > 0) return data.categories;
  } catch {
    // Local fallback when MySQL backend is offline
  }
  return CATEGORIES;
}

export async function fetchProducts(params: ProductQueryParams = {}): Promise<CatalogProduct[]> {
  try {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.supplierType) qs.set('supplierType', params.supplierType);
    if (params.orderMode) qs.set('orderMode', params.orderMode);
    if (params.minVerificationLevel) qs.set('minVerificationLevel', String(params.minVerificationLevel));
    if (params.maxMoq) qs.set('maxMoq', String(params.maxMoq));
    if (params.maxPrice) qs.set('maxPrice', String(params.maxPrice));
    if (params.sampleAvailable) qs.set('sampleAvailable', 'true');
    if (params.customBranding) qs.set('customBranding', 'true');

    const res = await fetch(`${API_URL}/api/products?${qs.toString()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.products) && data.products.length > 0) return data.products;
    }
  } catch {
    // Fallback
  }

  let list = [...PRODUCTS];
  if (params.q) {
    const term = params.q.toLowerCase();
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(term) ||
        p.materials.toLowerCase().includes(term) ||
        p.categoryName.toLowerCase().includes(term) ||
        p.seller.businessName.toLowerCase().includes(term) ||
        p.seller.city.toLowerCase().includes(term)
    );
  }
  if (params.category) list = list.filter((p) => p.categorySlug === params.category);
  if (params.supplierType) list = list.filter((p) => p.seller.supplierType === params.supplierType);
  if (params.orderMode) list = list.filter((p) => p.orderMode === params.orderMode);
  if (params.minVerificationLevel) {
    list = list.filter((p) => p.seller.verificationLevel >= params.minVerificationLevel!);
  }
  if (params.maxMoq) list = list.filter((p) => p.moq <= params.maxMoq!);
  if (params.maxPrice) list = list.filter((p) => p.minPriceUsd <= params.maxPrice!);
  if (params.priceBasis) list = list.filter((p) => p.priceBasis === params.priceBasis);
  if (params.sampleAvailable) list = list.filter((p) => p.sampleAvailable);
  if (params.customBranding) list = list.filter((p) => p.customBranding);
  if (params.sort === 'price_asc') list.sort((a, b) => a.minPriceUsd - b.minPriceUsd);
  else if (params.sort === 'moq_asc') list.sort((a, b) => a.moq - b.moq);
  return list;
}

export async function fetchSuppliers(
  params: SupplierQueryParams = {}
): Promise<SupplierWithProducts[]> {
  try {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.supplierType) qs.set('supplierType', params.supplierType);
    if (params.city) qs.set('city', params.city);
    if (params.minVerificationLevel) qs.set('minVerificationLevel', String(params.minVerificationLevel));

    const res = await fetch(`${API_URL}/api/suppliers?${qs.toString()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.suppliers) && data.suppliers.length > 0) return data.suppliers;
    }
  } catch {
    // Fallback
  }

  let list: SupplierWithProducts[] = SUPPLIERS.map((s) => ({
    ...s,
    featuredProducts: PRODUCTS.filter((p) => p.sellerId === s.id),
  }));

  if (params.q) {
    const term = params.q.toLowerCase();
    list = list.filter(
      (s) =>
        s.businessName.toLowerCase().includes(term) ||
        s.city.toLowerCase().includes(term) ||
        s.bio.toLowerCase().includes(term) ||
        s.mainProducts.some((mp) => mp.toLowerCase().includes(term)) ||
        s.certifications.some((c) => c.toLowerCase().includes(term)) ||
        s.featuredProducts.some(
          (p) => p.title.toLowerCase().includes(term) || p.materials.toLowerCase().includes(term)
        )
    );
  }
  if (params.supplierType) list = list.filter((s) => s.supplierType === params.supplierType);
  if (params.city) {
    const c = params.city.toLowerCase();
    list = list.filter((s) => s.city.toLowerCase().includes(c));
  }
  if (params.minVerificationLevel) {
    list = list.filter((s) => s.verificationLevel >= params.minVerificationLevel!);
  }
  if (params.certification) {
    list = list.filter((s) => s.certifications.includes(params.certification!));
  }
  return list;
}

export async function fetchProductBySlug(slug: string): Promise<CatalogProduct | null> {
  try {
    const res = await fetch(`${API_URL}/api/products/${encodeURIComponent(slug)}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.product) return data.product;
    }
  } catch {
    // Fallback
  }
  return PRODUCTS.find((p) => p.slug === slug) ?? null;
}

export async function fetchSupplierBySlug(
  slug: string
): Promise<{ supplier: PublicSupplier; products: CatalogProduct[] } | null> {
  try {
    const res = await fetch(`${API_URL}/api/suppliers/${encodeURIComponent(slug)}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.supplier) return data;
    }
  } catch {
    // Fallback
  }
  const supplier = SUPPLIERS.find((s) => s.slug === slug);
  if (!supplier) return null;
  return {
    supplier,
    products: PRODUCTS.filter((p) => p.sellerId === supplier.id),
  };
}
