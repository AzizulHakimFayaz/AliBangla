'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ClipboardList,
  Facebook,
  Loader2,
  MessageSquare,
  Package,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { CatalogProduct } from '@/lib/types';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

export default function SellerDashboardPage() {
  const { user, sellerProfile, authLoading } = useMarketplace();
  const [myProducts, setMyProducts] = useState<CatalogProduct[]>([]);
  const [rfqCount, setRfqCount] = useState(0);
  const [convCount, setConvCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [prodRes, rfqRes, convRes] = await Promise.all([
          fetch('/api/bff/seller/products', { cache: 'no-store' }),
          fetch('/api/bff/rfqs', { cache: 'no-store' }),
          fetch('/api/bff/conversations', { cache: 'no-store' }),
        ]);
        if (prodRes.ok) {
          const d = await prodRes.json();
          setMyProducts(Array.isArray(d.products) ? d.products : []);
        }
        if (rfqRes.ok) {
          const d = await rfqRes.json();
          setRfqCount(Array.isArray(d.rfqs) ? d.rfqs.length : 0);
        }
        if (convRes.ok) {
          const d = await convRes.json();
          setConvCount(Array.isArray(d.conversations) ? d.conversations.length : 0);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const level = sellerProfile?.verificationLevel ?? 0;

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-8">
      {/* Real Verification Status Banner */}
      {!authLoading && !sellerProfile ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-950">
                Complete Step 1 of Seller Onboarding First
              </p>
              <p className="text-xs text-amber-800">
                Create your factory/supplier profile and submit your NID to unlock publishing
                products to US buyers.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/seller/onboarding"
            className="shrink-0 rounded-xl px-4 py-2 text-center text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Start Onboarding Wizard →
          </Link>
        </div>
      ) : (
        <div
          className="flex flex-col gap-4 rounded-2xl border border-[#CFE0D6] p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ backgroundColor: 'var(--bg-sage-tint)' }}
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-6 w-6 shrink-0 text-[var(--brand-primary)] mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {sellerProfile?.businessName || user?.fullName} — Verification Level {level}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {level >= 1
                  ? 'Your supplier profile is verified and can publish active listings to US buyers.'
                  : 'Currently Level 0 (Unverified). You can save draft products while awaiting Level 1 NID + Phone approval.'}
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
      )}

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

      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <Package className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">{myProducts.length}</p>
          <p className="text-xs text-[var(--text-muted)]">My Products</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <ClipboardList className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">{rfqCount}</p>
          <p className="text-xs text-[var(--text-muted)]">Available RFQs</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <MessageSquare className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">{convCount}</p>
          <p className="text-xs text-[var(--text-muted)]">Buyer Conversations</p>
        </div>
      </div>

      {/* Live Product Listings Table */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white">
        <div className="border-b border-[var(--border-soft)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Your Wholesale Listings ({myProducts.length})
          </h2>
        </div>
        {loading ? (
          <div className="p-10 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--brand-primary)]" />
          </div>
        ) : myProducts.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--text-muted)]">
            No products listed yet. Click <strong>Add Wholesale Product</strong> or connect your
            Facebook Page to start listing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-surface)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Price Tier (USD)</th>
                  <th className="px-4 py-3 font-semibold">MOQ</th>
                  <th className="px-4 py-3 font-semibold">Lead Time</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {myProducts.map((p: any) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-surface)]/60">
                    <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                      {p.status === 'active' ? (
                        <Link
                          href={`/products/${p.slug}`}
                          className="hover:text-[var(--brand-primary)]"
                        >
                          {p.title}
                        </Link>
                      ) : (
                        <span>{p.title}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--text-secondary)]">
                      ${Number(p.minPriceUsd).toFixed(2)}–${Number(p.maxPriceUsd).toFixed(2)} (
                      {p.priceBasis})
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">{p.moq} pcs</td>
                    <td className="px-4 py-3.5 tabular-nums">{p.leadTimeDays} days</td>
                    <td className="px-4 py-3.5">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase"
                        style={{
                          backgroundColor:
                            p.status === 'active' ? 'var(--badge-l3-bg)' : 'var(--badge-warn-bg)',
                          color:
                            p.status === 'active'
                              ? 'var(--badge-l3-text)'
                              : 'var(--badge-warn-text)',
                        }}
                      >
                        {p.status || 'draft'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
