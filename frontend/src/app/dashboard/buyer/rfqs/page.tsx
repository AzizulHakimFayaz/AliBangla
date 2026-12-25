'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';

interface LiveRfq {
  id: string;
  rfqType: 'direct' | 'open';
  title: string;
  supplierName: string;
  targetQty: number;
  preferredPriceBasis: string;
  destinationZip: string;
  requirements: string;
  status: string;
  createdAt: string;
  quotes?: Array<{
    id: string;
    sellerName: string;
    quotedUnitPriceUsd: number;
    priceBasis: string;
    moq: number;
    leadTimeDays: number;
    status: string;
  }>;
}

export default function BuyerRfqsPage() {
  const [rfqs, setRfqs] = useState<LiveRfq[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/bff/rfqs', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setRfqs(Array.isArray(data.rfqs) ? data.rfqs : []);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">My RFQs &amp; Quotes</h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Live Private Direct Product RFQs and Open Sourcing Briefs from MariaDB.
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

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--brand-primary)]" />
        </div>
      ) : rfqs.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center text-sm text-[var(--text-muted)]">
          You haven&apos;t sent any RFQs yet. Click <strong>Request Quote</strong> on any product or{' '}
          <Link href="/rfq/new" className="font-semibold text-[var(--brand-primary)] underline">
            post an Open Sourcing Brief
          </Link>
          .
        </div>
      ) : (
        <div className="space-y-3">
          {rfqs.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 space-y-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                    <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      {r.rfqType}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">{r.title}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    To: <strong>{r.supplierName}</strong> ·{' '}
                    <span className="tabular-nums">
                      {r.targetQty} pcs · {r.preferredPriceBasis} · ZIP {r.destinationZip}
                    </span>
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{r.requirements}</p>
                </div>

                <Link
                  href="/dashboard/buyer/messages"
                  className="shrink-0 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-center text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
                >
                  Open Inbox
                </Link>
              </div>

              {r.quotes && r.quotes.length > 0 && (
                <div className="border-t border-[var(--border-soft)] pt-3 space-y-2">
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    Received Quotes ({r.quotes.length})
                  </p>
                  {r.quotes.map((q) => (
                    <div
                      key={q.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[var(--text-primary)]">
                        {q.sellerName}
                      </span>
                      <span className="tabular-nums font-bold text-[var(--brand-primary)]">
                        ${q.quotedUnitPriceUsd.toFixed(2)} / unit ({q.priceBasis}) · MOQ {q.moq} ·{' '}
                        {q.leadTimeDays}d lead
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
