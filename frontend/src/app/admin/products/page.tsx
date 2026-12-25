'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ExternalLink, Package, Search } from 'lucide-react';
import { AdminShell } from '@/components/dashboard/AdminShell';
import { resolveMediaUrl } from '@/lib/media';

interface AdminProductRow {
  id: string;
  title: string;
  slug: string;
  categorySlug: string;
  moq: number;
  minPriceUsd: number;
  maxPriceUsd: number;
  priceBasis: string;
  orderMode: string;
  status: 'draft' | 'active' | 'archived' | 'suspended';
  moderationNotes: string | null;
  images: string[];
  createdAt: string;
  seller: {
    id: string;
    businessName: string;
    slug: string;
    city: string;
    verificationLevel: number;
  };
}

export default function AdminProductsPage() {
  const [rows, setRows] = useState<AdminProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'suspended'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bff/admin/products', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load products');
        return;
      }
      setRows(Array.isArray(data.products) ? data.products : []);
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
    return rows.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.seller.businessName.toLowerCase().includes(q) ||
        p.categorySlug.toLowerCase().includes(q)
      );
    });
  }, [rows, query, statusFilter]);

  const setProductStatus = async (
    productId: string,
    status: 'active' | 'draft' | 'suspended' | 'archived'
  ) => {
    setBusyId(productId);
    try {
      const res = await fetch(`/api/bff/admin/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setRows((prev) => prev.map((p) => (p.id === productId ? { ...p, status } : p)));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell title="Products Moderation" breadcrumbs={['Products']}>
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'active', 'draft', 'suspended'] as const).map((s) => (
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
                {s === 'all' ? `All (${rows.length})` : s}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product, factory, category..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-600 focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="pb-3 pr-4">Product</th>
                <th className="pb-3 pr-4">Supplier</th>
                <th className="pb-3 pr-4">USD Tier & MOQ</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Loading products from MariaDB...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No matching products found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                          {p.images[0] ? (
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
                          <p className="text-[11px] text-slate-500 capitalize">
                            {p.categorySlug.replace('-', ' ')} · {p.orderMode.replace(/_/g, ' ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-800">{p.seller.businessName}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.seller.city} · L{p.seller.verificationLevel}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums">
                      <p className="font-semibold text-slate-900">
                        ${p.minPriceUsd.toFixed(2)} – ${p.maxPriceUsd.toFixed(2)} {p.priceBasis}
                      </p>
                      <p className="text-[11px] text-slate-500">MOQ {p.moq} units</p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          p.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.status === 'suspended'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {p.status !== 'active' && (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setProductStatus(p.id, 'active')}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Activate
                          </button>
                        )}
                        {p.status !== 'suspended' && (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setProductStatus(p.id, 'suspended')}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
