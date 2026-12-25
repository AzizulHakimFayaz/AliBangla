'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Scale, SlidersHorizontal, X } from 'lucide-react';
import type { SupplierType, SupplierWithProducts } from '@/lib/types';
import { SUPPLIER_TYPE_META } from '@/lib/catalog-data';
import { SupplierCard } from './SupplierCard';
import { SupplierTypeBadge } from './SupplierTypeBadge';
import { VerificationBadge } from './VerificationBadge';

const CITIES = ['Dhaka', 'Gazipur', 'Narayanganj', 'Chattogram', 'Savar', 'Sylhet'];
const CERTS = ['OEKO-TEX', 'LWG', 'GOTS', 'BSCI', 'SEDEX', 'FDA_LEAD_FREE'];

interface SuppliersClientProps {
  initialSuppliers: SupplierWithProducts[];
  initialQuery?: string;
  initialSupplierType?: string;
  initialCity?: string;
  initialMinLevel?: number;
}

export function SuppliersClient({
  initialSuppliers,
  initialQuery = '',
  initialSupplierType = '',
  initialCity = '',
  initialMinLevel = 1,
}: SuppliersClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [supplierType, setSupplierType] = useState<string>(initialSupplierType);
  const [city, setCity] = useState(initialCity);
  const [minLevel, setMinLevel] = useState(initialMinLevel);
  const [cert, setCert] = useState('');
  const [ercOnly, setErcOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const filtered = useMemo(() => {
    let list = [...initialSuppliers];
    if (query.trim()) {
      const term = query.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.businessName.toLowerCase().includes(term) ||
          s.city.toLowerCase().includes(term) ||
          s.bio.toLowerCase().includes(term) ||
          s.mainProducts.some((mp) => mp.toLowerCase().includes(term)) ||
          s.certifications.some((c) => c.toLowerCase().includes(term)) ||
          s.oemCapabilities.some((o) => o.toLowerCase().includes(term)) ||
          s.featuredProducts.some(
            (p) => p.title.toLowerCase().includes(term) || p.materials.toLowerCase().includes(term)
          )
      );
    }
    if (supplierType) list = list.filter((s) => s.supplierType === supplierType);
    if (city) list = list.filter((s) => s.city.toLowerCase().includes(city.toLowerCase()));
    if (minLevel > 1) list = list.filter((s) => s.verificationLevel >= minLevel);
    if (cert) list = list.filter((s) => s.certifications.includes(cert));
    if (ercOnly) list = list.filter((s) => s.ercVerified);
    return list;
  }, [initialSuppliers, query, supplierType, city, minLevel, cert, ercOnly]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedSuppliers = initialSuppliers.filter((s) => compareIds.includes(s.id));

  const activeCount =
    (supplierType ? 1 : 0) +
    (city ? 1 : 0) +
    (minLevel > 1 ? 1 : 0) +
    (cert ? 1 : 0) +
    (ercOnly ? 1 : 0);

  const resetAll = () => {
    setQuery('');
    setSupplierType('');
    setCity('');
    setMinLevel(1);
    setCert('');
    setErcOnly(false);
  };

  const filterForm = (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
          Search by Product, Material or Company
        </label>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. leather bag, hoodie, jute..."
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
          Seller Classification (Business Type)
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setSupplierType('')}
            className={`w-full rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
              supplierType === ''
                ? 'bg-[var(--bg-sage-tint)] font-semibold text-[var(--brand-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            All Supplier Classes
          </button>
          {(Object.keys(SUPPLIER_TYPE_META) as SupplierType[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSupplierType(key)}
              className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
                supplierType === key
                  ? 'bg-[var(--bg-sage-tint)] text-[var(--brand-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <span className="block text-xs font-semibold">{SUPPLIER_TYPE_META[key].shortLabel}</span>
              <span className="block text-[10px] text-[var(--text-muted)]">
                {SUPPLIER_TYPE_META[key].description}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
          Verification Tier
        </label>
        <select
          value={minLevel}
          onChange={(e) => setMinLevel(Number(e.target.value))}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-medium"
        >
          <option value={1}>All Verified Companies (Level 1+)</option>
          <option value={2}>Document Verified (Level 2+)</option>
          <option value={3}>Level 3 Video Verified Factories Only</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
            Manufacturing Hub
          </label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 text-xs font-medium"
          >
            <option value="">All Hubs</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
            Certification
          </label>
          <select
            value={cert}
            onChange={(e) => setCert(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 text-xs font-medium"
          >
            <option value="">Any Cert</option>
            {CERTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 border-t border-[var(--border-soft)] pt-4 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
        <input
          type="checkbox"
          checked={ercOnly}
          onChange={(e) => setErcOnly(e.target.checked)}
          className="h-4 w-4 rounded accent-[var(--brand-primary)]"
        />
        ERC Export License Verified Only
      </label>

      {(activeCount > 0 || query) && (
        <button
          type="button"
          onClick={resetAll}
          className="w-full rounded-lg border border-[var(--border-subtle)] py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
        >
          Reset Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-28 rounded-2xl border border-[var(--border-soft)] bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[var(--text-primary)]">
            Filter Bangladeshi Companies
          </h2>
          {filterForm}
        </div>
      </aside>

      {/* Results Column */}
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
              Filters
              {activeCount > 0 && (
                <span
                  className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {activeCount}
                </span>
              )}
            </button>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Showing{' '}
              <strong className="tabular-nums text-[var(--text-primary)]">{filtered.length}</strong>{' '}
              verified Bangladeshi companies
            </p>
          </div>

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Scale className="h-3.5 w-3.5" />
              Compare ({compareIds.length}/3)
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center">
            <p className="text-base font-semibold text-[var(--text-primary)]">
              No verified companies match those criteria.
            </p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Try broadening your search keyword or post an Open Sourcing Brief to invite factories.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-4 rounded-lg px-4 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filtered.map((supplier) => (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                selectedForCompare={compareIds.includes(supplier.id)}
                onToggleCompare={toggleCompare}
              />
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
              <h2 className="text-base font-bold text-[var(--text-primary)]">Filter Companies</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1 text-[var(--text-muted)]"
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
                Show {filtered.length} Companies
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Factory Comparison Modal */}
      {compareModalOpen && comparedSuppliers.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-5xl rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Side-by-Side Supplier Comparison
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Compare supplier class, verification level, capacity, ports, and certifications
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                aria-label="Close comparison"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-x-auto p-5">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-soft)]">
                    <th className="py-2 pr-4 font-semibold text-[var(--text-muted)] w-36">
                      Criteria
                    </th>
                    {comparedSuppliers.map((s) => (
                      <th key={s.id} className="px-3 py-2 font-bold text-[var(--text-primary)]">
                        <Link
                          href={`/suppliers/${s.slug}`}
                          className="hover:text-[var(--brand-primary)]"
                        >
                          {s.businessName}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--text-muted)]">
                      Seller Class
                    </td>
                    {comparedSuppliers.map((s) => (
                      <td key={s.id} className="px-3 py-3">
                        <SupplierTypeBadge type={s.supplierType} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--text-muted)]">
                      Verification
                    </td>
                    {comparedSuppliers.map((s) => (
                      <td key={s.id} className="px-3 py-3">
                        <VerificationBadge level={s.verificationLevel} compact />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--text-muted)]">Hub / City</td>
                    {comparedSuppliers.map((s) => (
                      <td key={s.id} className="px-3 py-3">
                        {s.city}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--text-muted)]">
                      Monthly Capacity
                    </td>
                    {comparedSuppliers.map((s) => (
                      <td key={s.id} className="px-3 py-3 font-medium">
                        {s.monthlyCapacity}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--text-muted)]">Export Port</td>
                    {comparedSuppliers.map((s) => (
                      <td key={s.id} className="px-3 py-3">
                        {s.exportPort}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--text-muted)]">Avg. Reply</td>
                    {comparedSuppliers.map((s) => (
                      <td key={s.id} className="px-3 py-3 tabular-nums">
                        ~{s.avgResponseMinutes} min
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--text-muted)]">
                      Certifications
                    </td>
                    {comparedSuppliers.map((s) => (
                      <td key={s.id} className="px-3 py-3">
                        {s.certifications.join(', ')}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
