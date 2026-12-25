'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ClipboardList,
  Facebook,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SellerShell } from '@/components/dashboard/SellerShell';
import {
  DonutChartCard,
  RecentActivityCard,
  SummaryBarChartCard,
  type ActivityDayRow,
  type RecentFeedItem,
} from '@/components/dashboard/DashboardCharts';

interface SellerOverviewData {
  profile: {
    id: string;
    businessName: string;
    slug: string;
    supplierType: string;
    city: string;
    verificationLevel: number;
    avgResponseMinutes: number | null;
    isPublished: boolean;
  } | null;
  products: {
    total: number;
    active: number;
    draft: number;
    archived: number;
    savedCount: number;
    readyToShip: number;
    madeToOrder: number;
  };
  rfqs: {
    incoming: number;
    open: number;
    quoted: number;
    acceptedQuotes: number;
  };
  messages: {
    conversations: number;
    unreadCount: number;
  };
  verifications: {
    pending: number;
    approved: number;
    rejected: number;
  };
  facebook: {
    connected: boolean;
    pageName: string | null;
    detectedPosts: number;
  };
  activity7d: ActivityDayRow[];
  recentItems: RecentFeedItem[];
}

export default function SellerDashboardPage() {
  const [data, setData] = useState<SellerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bff/seller/overview', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Could not load seller dashboard');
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
    <SellerShell
      title="Dashboard"
      breadcrumbs={['Overview']}
      openRfqsOverride={data?.rfqs.open}
      unreadOverride={data?.messages.unreadCount}
      headerAction={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            href="/dashboard/seller/products/new"
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </Link>
        </div>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {data && !data.profile && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-sm font-bold text-amber-950">Complete Your Factory Profile</p>
              <p className="text-xs text-amber-800">
                Set up your business class, city, and verification documents to start publishing wholesale products.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/seller/onboarding"
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Complete Onboarding →
          </Link>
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
          {/* Row 1: 3 Top KPI Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Card 1: Catalog & Buyer Interest */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Package className="h-4.5 w-4.5" />
                </span>
                <Link
                  href="/dashboard/seller/products"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-emerald-700"
                >
                  Catalog <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">Active SKUs</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.products.active}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Drafts</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-amber-600">
                    {data.products.draft}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Buyer Saves</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-emerald-700">
                    {data.products.savedCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: RFQ Pipeline */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <ClipboardList className="h-4.5 w-4.5" />
                </span>
                <Link
                  href="/dashboard/seller/rfqs"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-emerald-700"
                >
                  Quote RFQs <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">Incoming</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.rfqs.incoming}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Quoted</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.rfqs.quoted}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Accepted</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-emerald-700">
                    {data.rfqs.acceptedQuotes}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Factory Trust & Inbox */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <Link
                  href="/dashboard/seller/onboarding"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-emerald-700"
                >
                  Verification <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">Trust Tier</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-emerald-700">
                    Level {data.profile?.verificationLevel ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Avg. Reply</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-slate-900">
                    {data.profile?.avgResponseMinutes ? `${data.profile.avgResponseMinutes}m` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Unread Msgs</p>
                  <p className="mt-1 tabular-nums text-xl font-bold text-rose-600">
                    {data.messages.unreadCount}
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
                {/* Donut Chart: Catalog Mix */}
                <DonutChartCard
                  title="Catalog Fulfillment Mix"
                  periodLabel="Live DB"
                  centerLabel="Products"
                  slices={[
                    { label: 'Made-to-Order', value: data.products.madeToOrder, color: '#047857' },
                    { label: 'Ready-to-Ship', value: data.products.readyToShip, color: '#D97706' },
                    { label: 'Drafts', value: data.products.draft, color: '#0F172A' },
                  ]}
                />

                {/* Stacked Middle-Right Cards */}
                <div className="flex flex-col gap-4">
                  {/* Solid Brand Accent Card: My Products */}
                  <Link
                    href="/dashboard/seller/products"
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
                        Manage SKUs <ArrowUpRight className="h-3.5 w-3.5" />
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

                  {/* White Bottom Card: Facebook Auto-Sync & Verification Docs */}
                  <Link
                    href="/dashboard/seller/facebook"
                    className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-colors hover:border-emerald-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Facebook className="h-4.5 w-4.5" />
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                        {data.facebook.connected ? 'Page Connected' : 'Connect Page'}{' '}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-400">FB Detected Posts</p>
                        <p className="mt-1 tabular-nums text-2xl font-bold text-slate-900">
                          {data.facebook.detectedPosts}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-400">Docs Approved</p>
                        <p className="mt-1 tabular-nums text-2xl font-bold text-emerald-700">
                          {data.verifications.approved}
                          {data.verifications.pending > 0 && (
                            <span className="ml-1.5 text-xs font-medium text-amber-600">
                              +{data.verifications.pending} pending
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>

              {/* Bottom Wide 7-Day Activity Capsule Bar Chart */}
              <SummaryBarChartCard
                title="Sourcing Activity"
                data={data.activity7d}
                series={[
                  { key: 'rfqs', label: 'Incoming RFQs' },
                  { key: 'messages', label: 'Messages' },
                  { key: 'products', label: 'Products Added' },
                ]}
              />
            </div>

            {/* Right 4 Columns: Recent RFQs & Products Feed */}
            <div className="xl:col-span-4">
              <RecentActivityCard
                title="Recent RFQs & Listings"
                items={data.recentItems}
                emptyText="No RFQs or products yet. Add your first product to start receiving buyer inquiries."
                viewAllHref="/dashboard/seller/rfqs"
              />
            </div>
          </div>
        </div>
      ) : null}
    </SellerShell>
  );
}
