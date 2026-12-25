'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ExternalLink, Package, Plus, Search, Trash2 } from 'lucide-react';
import { SellerShell } from '@/components/dashboard/SellerShell';
import { resolveMediaUrl } from '@/lib/media';
import type { CatalogProduct } from '@/lib/types';

export default function SellerProductsPage() {
  const [items, setItems] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'archived'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bff/seller/products', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load products');
        return;
      }
      setItems(Array.isArray(data.products) ? data.products : []);
    } catch {
      setError('Network error loading products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      const st = (p as CatalogProduct & { status?: string }).status || 'active';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.materials.toLowerCase().includes(q)
      );
    });
  }, [items, query, statusFilter]);

  const updateStatus = async (id: string, status: 'active' | 'draft' | 'archived') => {
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`/api/bff/seller/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not update product status');
        return;
      }
      setItems((prev) =>
        prev.map((p) => (p.id === id ? ({ ...p, status } as CatalogProduct) : p))
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this product listing permanently?')) return;
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`/api/bff/seller/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((prev) => prev.filter((p) => p.id !== id));
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Could not delete product');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SellerShell
      title="My Products"
      breadcrumbs={['Products']}
      headerAction={
        <Link
          href="/dashboard/seller/products/new"
          className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Product
        </Link>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'active', 'draft', 'archived'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  statusFilter === s
                    ? 'text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={statusFilter === s ? { backgroundColor: 'var(--brand-primary)' } : undefined}
              >
                {s === 'all' ? `All (${items.length})` : s}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SKU title, material..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-600 focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="pb-3 pr-4">Product</th>
                <th className="pb-3 pr-4">USD Tier Price</th>
                <th className="pb-3 pr-4">MOQ & Lead Time</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Loading your catalog...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No products found. Click &ldquo;Add Product&rdquo; to publish your first wholesale SKU.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const status = (p as CatalogProduct & { status?: string }).status || 'active';
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                            {p.images?.[0] ? (
                              <Image
                                src={resolveMediaUrl(p.images[0])}
                                alt={p.title}
                                fill
                                sizes="44px"
                                className="object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/products/${p.slug}`}
                              className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-emerald-700"
                            >
                              <span className="max-w-[260px] truncate">{p.title}</span>
                              <ExternalLink className="h-3 w-3 text-slate-400 shrink-0" />
                            </Link>
                            <p className="text-[11px] text-slate-500">
                              {p.categoryName} · {p.orderMode.replace(/_/g, ' ')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 tabular-nums font-semibold text-slate-900">
                        ${Number(p.minPriceUsd).toFixed(2)} – ${Number(p.maxPriceUsd).toFixed(2)}{' '}
                        <span className="font-normal text-slate-400">{p.priceBasis}</span>
                      </td>
                      <td className="py-3.5 pr-4 tabular-nums text-slate-600">
                        MOQ {p.moq} · {p.leadTimeDays} days
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            status === 'active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : status === 'draft'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {status !== 'active' ? (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => updateStatus(p.id, 'active')}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Publish
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => updateStatus(p.id, 'draft')}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              Pause
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleDelete(p.id)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            title="Delete product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </SellerShell>
  );
}
