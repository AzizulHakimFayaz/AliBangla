'use client';

import Link from 'next/link';
import { ClipboardList, Heart, MessageSquare, Plus } from 'lucide-react';
import { PRODUCTS } from '@/lib/catalog-data';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';
import { ProductCard } from '@/components/products/ProductCard';

export default function BuyerDashboardPage() {
  const { savedIds, rfqs } = useMarketplace();
  const savedProducts = PRODUCTS.filter((p) => savedIds.includes(p.id));

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Buyer Dashboard</h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Manage saved wholesale products, active RFQs, and direct factory messages.
          </p>
        </div>
        <Link
          href="/rfq/new"
          className="inline-flex w-fit items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          <Plus className="h-4 w-4" />
          Post Open RFQ
        </Link>
      </div>

      {/* Progressive Disclosure KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <Heart className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">{savedProducts.length}</p>
          <p className="text-xs text-[var(--text-muted)]">Saved Products</p>
        </div>
        <Link
          href="/dashboard/buyer/rfqs"
          className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 hover:border-[var(--brand-primary)] transition-colors"
        >
          <ClipboardList className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">{rfqs.length}</p>
          <p className="text-xs text-[var(--text-muted)]">Active RFQs</p>
        </Link>
        <Link
          href="/dashboard/buyer/messages"
          className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 hover:border-[var(--brand-primary)] transition-colors"
        >
          <MessageSquare className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">2</p>
          <p className="text-xs text-[var(--text-muted)]">Factory Threads</p>
        </Link>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <p className="text-xs font-semibold text-[var(--brand-accent-emerald)]">Avg. Factory Reply</p>
          <p className="mt-2 tabular-nums text-2xl font-bold">52 min</p>
          <p className="text-xs text-[var(--text-muted)]">Across quoted suppliers</p>
        </div>
      </div>

      {/* Saved Products */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-[var(--text-primary)]">Saved Products</h2>
        {savedProducts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center text-sm text-[var(--text-muted)]">
            No saved products yet. Browse the{' '}
            <Link href="/products" className="font-semibold text-[var(--brand-primary)] underline">
              wholesale catalog
            </Link>{' '}
            to bookmark items.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {savedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
