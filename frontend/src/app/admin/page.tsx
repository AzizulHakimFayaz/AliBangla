'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ClipboardList,
  Factory,
  Package,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { AdminShell } from '@/components/dashboard/AdminShell';
import {
  DonutChartCard,
  RecentActivityCard,
  SummaryBarChartCard,
  type ActivityDayRow,
  type RecentFeedItem,
} from '@/components/dashboard/DashboardCharts';

interface AdminOverviewData {
  users: { total: number; buyers: number; sellers: number; admins: number };
  suppliers: {
    total: number;
    published: number;
    level3: number;
    byType: {
      direct_factory: number;
      artisan_workshop: number;
      buying_house: number;
      wholesale_exporter: number;
    };
  };
  products: { total: number; active: number; draft: number; suspended: number };
  verifications: { pending: number; approved: number; rejected: number };
  rfqs: { total: number; open: number; quoted: number; closed: number; quotesTotal: number };
  activity7d: ActivityDayRow[];
  recentItems: RecentFeedItem[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bff/admin/overview', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Could not load admin dashboard');
        return;
      }
      setData(json);
    } catch {
      setError('Could not connect to backend API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <AdminShell
      title="Dashboard"
      breadcrumbs={['Overview']}
      pendingOverride={data?.verifications.pending}
      headerAction={
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : data ? (
        <div className="space-y-5">
          {/* Row 1: 3 Top KPI Cards (Shopper / Metrix Bento Layout) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Card 1: Users */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Users className="h-4.5 w-4.5" />
                </span>
                <Link
                  href="/admin/users"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-emerald-700"
                >
                  Manage <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">Total Users</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.users.total}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Buyers</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.users.buyers}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Sellers</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-emerald-700">
                    {data.users.sellers}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Suppliers */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Factory className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs font-medium text-slate-400">Verified Network</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">Suppliers</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.suppliers.total}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Published</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-emerald-700">
                    {data.suppliers.published}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Level 3</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.suppliers.level3}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: RFQs */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <ClipboardList className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs font-medium text-slate-400">All Time</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">All RFQs</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.rfqs.total}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Open</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-amber-600">
                    {data.rfqs.open}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Quotes</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-emerald-700">
                    {data.rfqs.quotesTotal}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2 & 3: Asymmetric 12-Col Bento Grid */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Left 8 Columns */}
            <div className="space-y-4 xl:col-span-8">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Donut Chart: Supplier Classes */}
                <DonutChartCard
                  title="Supplier Classes"
                  periodLabel="Live DB"
                  centerLabel="Suppliers"
                  slices={[
                    {
                      label: 'Direct Factory',
                      value: data.suppliers.byType.direct_factory,
                      color: '#047857',
                    },
                    {
                      label: 'Artisan',
                      value: data.suppliers.byType.artisan_workshop,
                      color: '#D97706',
                    },
                    {
                      label: 'Buying House',
                      value: data.suppliers.byType.buying_house,
                      color: '#0F172A',
                    },
                    {
                      label: 'Exporter',
                      value: data.suppliers.byType.wholesale_exporter,
                      color: '#10B981',
                    },
                  ]}
                />

                {/* Stacked Middle-Right Cards */}
                <div className="flex flex-col gap-4">
                  {/* Solid Brand Accent Card: Products */}
                  <Link
                    href="/admin/products"
                    className="flex flex-1 flex-col justify-between rounded-2xl p-5 text-white shadow-sm transition-transform hover:-translate-y-0.5"
                    style={{
                      background: 'linear-gradient(135deg, #047857 0%, #065F46 100%)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                        <Package className="h-4.5 w-4.5 text-white" />
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-100">
                        Moderate <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-medium text-emerald-100/90">All Products</p>
                        <p className="mt-1 tabular-nums text-2xl font-bold">{data.products.total}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-emerald-100/90">Active</p>
                        <p className="mt-1 tabular-nums text-2xl font-bold">
                          {data.products.active}
                          <span className="ml-1.5 text-xs font-medium text-emerald-200">
                            {data.products.total > 0
                              ? `${Math.round((data.products.active / data.products.total) * 100)}%`
                              : '0%'}
                          </span>
                        </p>
                      </div>
                    </div>
                  </Link>

                  {/* White Bottom Card: Verification Queue */}
                  <Link
                    href="/admin/verifications"
                    className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-colors hover:border-emerald-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                        <ShieldAlert className="h-4.5 w-4.5" />
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                        Review Queue <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-medium text-rose-500">Pending Docs</p>
                        <p className="mt-1 tabular-nums text-2xl font-bold text-slate-900">
                          {data.verifications.pending}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-400">Approved</p>
                        <p className="mt-1 tabular-nums text-2xl font-bold text-emerald-700">
                          {data.verifications.approved}
                        </p>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>

              {/* Bottom Wide 7-Day Activity Capsule Bar Chart */}
              <SummaryBarChartCard
                title="Platform Summary"
                data={data.activity7d}
                series={[
                  { key: 'products', label: 'New Products' },
                  { key: 'users', label: 'New Users' },
                  { key: 'rfqs', label: 'RFQs Posted' },
                ]}
              />
            </div>

            {/* Right 4 Columns: Recent Activity Feed */}
            <div className="xl:col-span-4">
              <RecentActivityCard
                title="Recent Listings & Queue"
                items={data.recentItems}
                emptyText="No recent products or verification requests yet."
                viewAllHref="/admin/products"
              />
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
