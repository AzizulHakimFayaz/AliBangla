'use client';

import { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { CatalogProduct, Category, SupplierType } from '@/lib/types';
import { SUPPLIER_TYPE_META } from '@/lib/catalog-data';
import { ProductCard } from './ProductCard';

interface CatalogClientProps {
  initialProducts: CatalogProduct[];
  categories: Category[];
  initialCategory?: string;
  initialQuery?: string;
  initialSupplierType?: string;
  initialOrderMode?: string;
  initialMinLevel?: number;
  initialSampleOnly?: boolean;
  initialCustomBranding?: boolean;
  initialSort?: string;
}

export function CatalogClient({
  initialProducts,
  categories,
  initialCategory = '',
  initialQuery = '',
  initialSupplierType = '',
  initialOrderMode = '',
  initialMinLevel = 1,
  initialSampleOnly = false,
  initialCustomBranding = false,
  initialSort = 'newest',
}: CatalogClientProps) {
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [supplierType, setSupplierType] = useState(initialSupplierType);
  const [orderMode, setOrderMode] = useState(initialOrderMode);
  const [minLevel, setMinLevel] = useState(initialMinLevel);
  const [maxMoq, setMaxMoq] = useState<string>('');
  const [priceBasis, setPriceBasis] = useState<string>('');
  const [sampleOnly, setSampleOnly] = useState(initialSampleOnly);
  const [customBranding, setCustomBranding] = useState(initialCustomBranding);
  const [sort, setSort] = useState(initialSort);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    let list = [...initialProducts];
    if (query.trim()) {
      const term = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(term) ||
          p.materials.toLowerCase().includes(term) ||
          p.seller.businessName.toLowerCase().includes(term) ||
          p.seller.city.toLowerCase().includes(term) ||
          p.seller.certifications.some((c) => c.toLowerCase().includes(term))
      );
    }
    if (category) list = list.filter((p) => p.categorySlug === category);
    if (supplierType) list = list.filter((p) => p.seller.supplierType === supplierType);
    if (orderMode) list = list.filter((p) => p.orderMode === orderMode);
    if (minLevel > 1) list = list.filter((p) => p.seller.verificationLevel >= minLevel);
    if (maxMoq) list = list.filter((p) => p.moq <= Number(maxMoq));
    if (priceBasis) list = list.filter((p) => p.priceBasis === priceBasis);
    if (sampleOnly) list = list.filter((p) => p.sampleAvailable);
    if (customBranding) list = list.filter((p) => p.customBranding);

    if (sort === 'price_asc') list.sort((a, b) => a.minPriceUsd - b.minPriceUsd);
    if (sort === 'moq_asc') list.sort((a, b) => a.moq - b.moq);
    return list;
  }, [
    initialProducts,
    query,
    category,
    supplierType,
    orderMode,
    minLevel,
    maxMoq,
    priceBasis,
    sampleOnly,
    customBranding,
    sort,
  ]);

  const activeFilterCount =
    (category ? 1 : 0) +
    (supplierType ? 1 : 0) +
    (orderMode ? 1 : 0) +
    (minLevel > 1 ? 1 : 0) +
    (maxMoq ? 1 : 0) +
    (priceBasis ? 1 : 0) +
    (sampleOnly ? 1 : 0) +
    (customBranding ? 1 : 0);

  const resetAll = () => {
    setCategory('');
    setQuery('');
    setSupplierType('');
    setOrderMode('');
    setMinLevel(1);
    setMaxMoq('');
    setPriceBasis('');
    setSampleOnly(false);
    setCustomBranding(false);
    setSort('newest');
  };

  const filterForm = (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
          Keyword Search
        </label>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Material, city, or cert..."
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">Category</p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium ${
              category === ''
                ? 'bg-[var(--bg-sage-tint)] font-semibold text-[var(--brand-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium ${
                category === cat.slug
                  ? 'bg-[var(--bg-sage-tint)] font-semibold text-[var(--brand-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
          Seller Class (Factory vs. Trader)
        </label>
        <select
          value={supplierType}
          onChange={(e) => setSupplierType(e.target.value)}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="">All Supplier Classes</option>
          {(Object.keys(SUPPLIER_TYPE_META) as SupplierType[]).map((st) => (
            <option key={st} value={st}>
              {SUPPLIER_TYPE_META[st].shortLabel}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
          Fulfillment / Order Mode
        </label>
        <select
          value={orderMode}
          onChange={(e) => setOrderMode(e.target.value)}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="">All Order Modes</option>
          <option value="ready_to_ship">Ready to Ship (Fast Dispatch)</option>
          <option value="made_to_order">Made to Order (Custom OEM)</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
          Supplier Verification Tier
        </label>
        <select
          value={minLevel}
          onChange={(e) => setMinLevel(Number(e.target.value))}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-medium"
        >
          <option value={1}>All Verified Suppliers (Level 1+)</option>
          <option value={2}>Document Verified (Level 2+)</option>
          <option value={3}>Level 3 Video Verified Only</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
            Max MOQ
          </label>
          <select
            value={maxMoq}
            onChange={(e) => setMaxMoq(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 text-xs font-medium"
          >
            <option value="">Any MOQ</option>
            <option value="50">≤ 50 pcs</option>
            <option value="100">≤ 100 pcs</option>
            <option value="200">≤ 200 pcs</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
            Price Basis
          </label>
          <select
            value={priceBasis}
            onChange={(e) => setPriceBasis(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 text-xs font-medium"
          >
            <option value="">Any Term</option>
            <option value="FOB">FOB</option>
            <option value="EXW">EXW</option>
            <option value="CNF">CNF</option>
            <option value="DDP">DDP</option>
          </select>
        </div>
      </div>

      <div className="space-y-2.5 border-t border-[var(--border-soft)] pt-4">
        <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={sampleOnly}
            onChange={(e) => setSampleOnly(e.target.checked)}
            className="h-4 w-4 rounded accent-[var(--brand-primary)]"
          />
          Paid Sample Available
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={customBranding}
            onChange={(e) => setCustomBranding(e.target.checked)}
            className="h-4 w-4 rounded accent-[var(--brand-primary)]"
          />
          Private Label / Custom Branding
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetAll}
          className="w-full rounded-lg border border-[var(--border-subtle)] py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
        >
          Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-28 rounded-2xl border border-[var(--border-soft)] bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[var(--text-primary)]">Filter Catalog</h2>
          {filterForm}
        </div>
      </aside>

      {/* Main Catalog Grid */}
      <div className="min-w-0">
        {/* Top Controls Bar (Mobile Filter Trigger + Count + Sort) */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
              Filters
              {activeFilterCount > 0 && (
                <span
                  className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Showing <strong className="tabular-nums text-[var(--text-primary)]">{filtered.length}</strong>{' '}
              verified wholesale SKUs
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="text-xs text-[var(--text-muted)]">
              Sort:
            </label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Lowest Unit Price (USD)</option>
              <option value="moq_asc">Lowest MOQ</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center">
            <p className="text-base font-semibold text-[var(--text-primary)]">
              No verified products match those filters.
            </p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Try relaxing the MOQ or verification filter, or post an Open Sourcing Brief.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-4 rounded-lg px-4 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      {/* Mobile & Tablet Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-4">
              <h2 className="text-base font-bold text-[var(--text-primary)]">Filter Catalog</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterForm}</div>
            <div className="border-t border-[var(--border-soft)] p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full rounded-lg py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Show {filtered.length} Products
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
