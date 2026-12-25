'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ClipboardList, Heart, Loader2, MessageSquare, Plus } from 'lucide-react';
import type { CatalogProduct } from '@/lib/types';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';
import { ProductCard } from '@/components/products/ProductCard';

export default function BuyerDashboardPage() {
  const { user } = useMarketplace();
  const [savedProducts, setSavedProducts] = useState<CatalogProduct[]>([]);
  const [rfqCount, setRfqCount] = useState(0);
  const [convCount, setConvCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedRes, rfqRes, convRes] = await Promise.all([
          fetch('/api/bff/saved-products', { cache: 'no-store' }),
          fetch('/api/bff/rfqs', { cache: 'no-store' }),
          fetch('/api/bff/conversations', { cache: 'no-store' }),
        ]);
        if (!active) return;
        if (savedRes.ok) {
          const d = await savedRes.json();
          setSavedProducts(Array.isArray(d.products) ? d.products : []);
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
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            {user ? `Welcome, ${user.fullName}` : 'Buyer Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Manage your live saved wholesale products, RFQs, and direct factory messages.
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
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
          <p className="mt-2 tabular-nums text-2xl font-bold">{rfqCount}</p>
          <p className="text-xs text-[var(--text-muted)]">My RFQs</p>
        </Link>
        <Link
          href="/dashboard/buyer/messages"
          className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 hover:border-[var(--brand-primary)] transition-colors"
        >
          <MessageSquare className="h-5 w-5 text-[var(--brand-primary)]" />
          <p className="mt-2 tabular-nums text-2xl font-bold">{convCount}</p>
          <p className="text-xs text-[var(--text-muted)]">Factory Threads</p>
        </Link>
      </div>

      {/* Saved Products */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-[var(--text-primary)]">Saved Products</h2>
        {loading ? (
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--brand-primary)]" />
          </div>
        ) : savedProducts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center text-sm text-[var(--text-muted)]">
            No saved products yet. Browse the{' '}
            <Link href="/products" className="font-semibold text-[var(--brand-primary)] underline">
              wholesale catalog
            </Link>{' '}
            and click the heart icon to bookmark products.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {savedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
