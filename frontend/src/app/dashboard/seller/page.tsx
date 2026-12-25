'use client';

import Link from 'next/link';
import {
  ClipboardList,
  Clock,
  Facebook,
  MessageSquare,
  Package,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { PRODUCTS } from '@/lib/catalog-data';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

export default function SellerDashboardPage() {
  const { importedSellerProducts } = useMarketplace();
  const myProducts = [...importedSellerProducts, ...PRODUCTS.slice(0, 4)];

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-8">
      {/* Verification Status Banner */}
      <div
        className="flex flex-col gap-4 rounded-2xl border border-[#CFE0D6] p-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ backgroundColor: 'var(--bg-sage-tint)' }}
      >
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-6 w-6 shrink-0 text-[var(--brand-primary)] mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              3-Tier Factory Verification Status: Level 3 (Video Verified)
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Your NID, Trade License/ERC, and coded 60-second workshop walkthrough are approved.
              Listings are live to US buyers.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/seller/onboarding"
          className="shrink-0 rounded-xl border border-[var(--brand-primary)] bg-white px-4 py-2 text-center text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--bg-surface)]"
        >
          Manage Verification Docs
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Seller Portal</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/seller/facebook"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166FE5] transition-colors"
          >
            <Facebook className="h-4 w-4" />
            Connect Facebook Page
          </Link>
          <Link
            href="/dashboard/seller/products/new"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="h-4 w-4" />
            Add Wholesale Product
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <Package className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">{myProducts.length}</p>
          <p className="text-xs text-[var(--text-muted)]">Active Products</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <ClipboardList className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">6</p>
          <p className="text-xs text-[var(--text-muted)]">Pending RFQs</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <MessageSquare className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">3</p>
          <p className="text-xs text-[var(--text-muted)]">Unread Messages</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <Clock className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">45m</p>
          <p className="text-xs text-[var(--text-muted)]">Avg. Response Time</p>
        </div>
      </div>

      {/* Responsive Product Listings Table */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Your Wholesale Listings ({myProducts.length})
          </h2>
          {importedSellerProducts.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1877F2]">
              <Facebook className="h-3 w-3" />
              {importedSellerProducts.length} Synced from Facebook
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--bg-surface)] text-xs text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Price Tier (USD)</th>
                <th className="px-4 py-3 font-semibold">MOQ</th>
                <th className="px-4 py-3 font-semibold">Lead Time</th>
                <th className="px-4 py-3 font-semibold">Source / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-soft)]">
              {myProducts.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--bg-surface)]/60">
                  <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                    {p.id.startsWith('fb-') ? (
                      <span>{p.title}</span>
                    ) : (
                      <Link
                        href={`/products/${p.slug}`}
                        className="hover:text-[var(--brand-primary)]"
                      >
                        {p.title}
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-[var(--text-secondary)]">
                    ${p.minPriceUsd.toFixed(2)}–${p.maxPriceUsd.toFixed(2)} ({p.priceBasis})
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">{p.moq} pcs</td>
                  <td className="px-4 py-3.5 tabular-nums">{p.leadTimeDays} days</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: 'var(--badge-l3-bg)', color: 'var(--badge-l3-text)' }}
                      >
                        Active
                      </span>
                      {p.badge === 'Facebook Synced' && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1877F2]">
                          FB Sync
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
