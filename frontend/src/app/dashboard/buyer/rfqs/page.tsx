'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

export default function BuyerRfqsPage() {
  const { rfqs } = useMarketplace();

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">My RFQs & Quotes</h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Track both Private Direct Product RFQs and Open Sourcing Briefs.
          </p>
        </div>
        <Link
          href="/rfq/new"
          className="inline-flex w-fit items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          <Plus className="h-4 w-4" />
          New Open RFQ
        </Link>
      </div>

      <div className="space-y-3">
        {rfqs.map((r) => (
          <div
            key={r.id}
            className="flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase"
                  style={{
                    backgroundColor:
                      r.status === 'quoted' ? 'var(--badge-l3-bg)' : 'var(--badge-warn-bg)',
                    color:
                      r.status === 'quoted' ? 'var(--badge-l3-text)' : 'var(--badge-warn-text)',
                  }}
                >
                  {r.status}
                </span>
                <span className="text-xs text-[var(--text-muted)]">{r.createdAt}</span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">{r.productTitle}</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                To: <strong>{r.supplierName}</strong> ·{' '}
                <span className="tabular-nums">
                  {r.targetQty} pcs · {r.priceBasis} · ZIP {r.destinationZip}
                </span>
              </p>
              <p className="text-xs text-[var(--text-muted)]">{r.requirements}</p>
            </div>

            <Link
              href="/dashboard/buyer/messages"
              className="shrink-0 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-center text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              Open Thread
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
