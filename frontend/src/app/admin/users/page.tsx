'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ExternalLink, Search, ShieldCheck, XCircle } from 'lucide-react';
import { AdminShell } from '@/components/dashboard/AdminShell';

interface AdminUserRow {
  id: string;
  email: string;
  role: 'buyer' | 'seller' | 'admin';
  fullName: string;
  companyName: string | null;
  country: string;
  emailVerified: boolean;
  createdAt: string;
  sellerProfile: {
    id: string;
    businessName: string;
    slug: string;
    supplierType: string;
    city: string;
    verificationLevel: number;
    isPublished: boolean;
    ercVerified: boolean;
  } | null;
}

export default function AdminUsersPage() {
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'buyer' | 'seller' | 'admin'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bff/admin/users', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load users');
        return;
      }
      setRows(Array.isArray(data.users) ? data.users : []);
    } catch {
      setError('Network error loading users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.companyName || '').toLowerCase().includes(q) ||
        (u.sellerProfile?.businessName || '').toLowerCase().includes(q) ||
        (u.sellerProfile?.city || '').toLowerCase().includes(q)
      );
    });
  }, [rows, query, roleFilter]);

  const toggleSellerField = async (
    sellerId: string,
    patch: { isPublished?: boolean; ercVerified?: boolean }
  ) => {
    setBusyId(sellerId);
    try {
      const res = await fetch(`/api/bff/admin/sellers/${sellerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        setRows((prev) =>
          prev.map((u) =>
            u.sellerProfile?.id === sellerId
              ? {
                  ...u,
                  sellerProfile: {
                    ...u.sellerProfile,
                    ...patch,
                  },
                }
              : u
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell title="Users & Suppliers" breadcrumbs={['Users & Suppliers']}>
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'seller', 'buyer', 'admin'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  roleFilter === r
                    ? 'text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
                style={roleFilter === r ? { backgroundColor: 'var(--brand-primary)' } : undefined}
              >
                {r === 'all' ? `All (${rows.length})` : r}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, factory..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-600 focus:bg-white"
            />
          </div>
        </div>

        {/* Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="pb-3 pr-4">Account</th>
                <th className="pb-3 pr-4">Role</th>
                <th className="pb-3 pr-4">Supplier Profile</th>
                <th className="pb-3 pr-4">Verification</th>
                <th className="pb-3 pr-4">Joined</th>
                <th className="pb-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading accounts from MariaDB...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-purple-50 text-purple-700'
                            : u.role === 'seller'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      {u.sellerProfile ? (
                        <div>
                          <Link
                            href={`/suppliers/${u.sellerProfile.slug}`}
                            className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-emerald-700"
                          >
                            {u.sellerProfile.businessName}
                            <ExternalLink className="h-3 w-3 text-slate-400" />
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            {u.sellerProfile.city} · {u.sellerProfile.supplierType.replace('_', ' ')}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">{u.companyName || '—'}</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4">
                      {u.sellerProfile ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            <ShieldCheck className="h-3 w-3" />
                            Level {u.sellerProfile.verificationLevel}
                          </span>
                          {u.sellerProfile.ercVerified && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              ERC
                            </span>
                          )}
                        </div>
                      ) : u.emailVerified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Email Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <XCircle className="h-3.5 w-3.5" /> Unverified
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 text-right">
                      {u.sellerProfile ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === u.sellerProfile.id}
                            onClick={() =>
                              toggleSellerField(u.sellerProfile!.id, {
                                isPublished: !u.sellerProfile!.isPublished,
                              })
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                              u.sellerProfile.isPublished
                                ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {u.sellerProfile.isPublished ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === u.sellerProfile.id}
                            onClick={() =>
                              toggleSellerField(u.sellerProfile!.id, {
                                ercVerified: !u.sellerProfile!.ercVerified,
                              })
                            }
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            {u.sellerProfile.ercVerified ? 'Revoke ERC' : 'Verify ERC'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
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
