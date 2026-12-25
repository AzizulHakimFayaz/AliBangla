'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, Building2, Search } from 'lucide-react';
import type { SupplierType, SupplierWithProducts } from '@/lib/types';
import { SUPPLIER_TYPE_META } from '@/lib/catalog-data';
import { SupplierCard } from '@/components/sellers/SupplierCard';

const TABS: Array<{ key: 'all' | SupplierType; label: string }> = [
  { key: 'all', label: 'All Verified Companies' },
  { key: 'direct_factory', label: 'Direct Factories' },
  { key: 'artisan_workshop', label: 'Artisan Workshops' },
  { key: 'buying_house', label: 'Buying Houses' },
  { key: 'wholesale_exporter', label: 'Wholesale Exporters' },
];

export function CompanyDirectorySection({ suppliers }: { suppliers: SupplierWithProducts[] }) {
  const [activeType, setActiveType] = useState<'all' | SupplierType>('all');
  const [productQuery, setProductQuery] = useState('');

  const filtered = useMemo(() => {
    let list = suppliers;
    if (activeType !== 'all') {
      list = list.filter((s) => s.supplierType === activeType);
    }
    if (productQuery.trim()) {
      const term = productQuery.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.businessName.toLowerCase().includes(term) ||
          s.city.toLowerCase().includes(term) ||
          s.mainProducts.some((mp) => mp.toLowerCase().includes(term)) ||
          s.certifications.some((c) => c.toLowerCase().includes(term)) ||
          s.featuredProducts.some(
            (p) => p.title.toLowerCase().includes(term) || p.materials.toLowerCase().includes(term)
          )
      );
    }
    return list.slice(0, 6);
  }, [suppliers, activeType, productQuery]);

  return (
    <section className="-mx-4 border-y border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-5 sm:mx-0 sm:rounded-2xl sm:border sm:p-6 lg:p-7 space-y-4 sm:space-y-5">
      {/* Header + Inline Search Company by Product */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)]">
            <Building2 className="h-4 w-4" />
            Verified Supplier Class Directory
          </span>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Find Verified Companies by Product or Seller Class
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-muted)]">
            Know exactly whether you are working with a Direct Factory, Artisan Workshop, Buying
            House, or Ready-Stock Exporter.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:min-w-[430px]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder="Search company by product (e.g. hoodie, leather, jute)..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-white py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)]"
            />
          </div>
          <Link
            href={
              productQuery.trim()
                ? `/suppliers?q=${encodeURIComponent(productQuery.trim())}`
                : activeType !== 'all'
                  ? `/suppliers?supplierType=${activeType}`
                  : '/suppliers'
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shrink-0"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Full Directory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Supplier Class Filter Tabs (Horizontal scroll on mobile) */}
      <div className="-mx-1 px-1">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const active = activeType === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveType(tab.key)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-white text-[var(--text-secondary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        {activeType !== 'all' && (
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            <strong>{SUPPLIER_TYPE_META[activeType].label}:</strong>{' '}
            {SUPPLIER_TYPE_META[activeType].description}
          </p>
        )}
      </div>

      {/* Company Cards Grid (1 col mobile, 2 col tablet/laptop, 3 col wide desktop) */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-soft)] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No companies match &ldquo;{productQuery}&rdquo; in this supplier class.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveType('all');
              setProductQuery('');
            }}
            className="mt-3 rounded-lg px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Show All Companies
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((supplier) => (
            <SupplierCard key={supplier.id} supplier={supplier} />
          ))}
        </div>
      )}
    </section>
  );
}
