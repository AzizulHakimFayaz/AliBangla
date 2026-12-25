'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import type { CatalogProduct, PriceBasis } from '@/lib/types';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

interface DirectRfqModalProps {
  product: CatalogProduct;
  open: boolean;
  onClose: () => void;
}

export function DirectRfqModal({ product, open, onClose }: DirectRfqModalProps) {
  const { user, refreshCounts } = useMarketplace();
  const [targetQty, setTargetQty] = useState(String(product.moq));
  const [priceBasis, setPriceBasis] = useState<PriceBasis>(product.priceBasis);
  const [destinationZip, setDestinationZip] = useState('');
  const [requirements, setRequirements] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/bff/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfqType: 'direct',
          targetSellerId: product.sellerId,
          productId: product.id,
          title: product.title,
          categorySlug: product.categorySlug,
          targetQty: Math.max(1, Number(targetQty) || product.moq),
          preferredPriceBasis: priceBasis,
          destinationZip: destinationZip.trim(),
          requirements: requirements.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not submit RFQ. Please sign in as a Buyer.');
        setLoading(false);
        return;
      }
      await refreshCounts();
      setSubmitted(true);
    } catch {
      setError('Backend API is unreachable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Request Direct Factory Quote
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Private RFQ sent exclusively to {product.seller.businessName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {!user || user.role !== 'buyer' ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Sign in with a US Buyer account to send a private RFQ.
              </p>
              <Link
                href={`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`}
                className="inline-block rounded-lg px-5 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Sign In as Buyer
              </Link>
            </div>
          ) : submitted ? (
            <div className="py-6 text-center space-y-3">
              <span
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--badge-l3-bg)', color: 'var(--badge-l3-text)' }}
              >
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                Direct RFQ Saved &amp; Sent to Factory
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Your private RFQ is stored in MariaDB and visible only to you and{' '}
                <strong>{product.seller.businessName}</strong>.
              </p>
              <div className="flex justify-center gap-2 pt-2">
                <Link
                  href="/dashboard/buyer/rfqs"
                  onClick={onClose}
                  className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  View My RFQs
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    onClose();
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="rounded-xl bg-[var(--bg-surface)] p-3 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">{product.title}</p>
                <p className="mt-0.5 tabular-nums text-[var(--text-muted)]">
                  MOQ: {product.moq} pcs · Listed ${product.minPriceUsd.toFixed(2)}–$
                  {product.maxPriceUsd.toFixed(2)} ({product.priceBasis})
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Target Quantity (pcs)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={targetQty}
                    onChange={(e) => setTargetQty(e.target.value)}
                    className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                    Preferred Price Basis
                  </label>
                  <select
                    value={priceBasis}
                    onChange={(e) => setPriceBasis(e.target.value as PriceBasis)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
                  >
                    <option value="FOB">FOB (Dhaka / Chattogram Port)</option>
                    <option value="EXW">EXW (Factory Gate)</option>
                    <option value="CNF">CNF (Cost &amp; Freight)</option>
                    <option value="DDP">DDP (Delivered Duty Paid)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  US Destination ZIP Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., 10013"
                  value={destinationZip}
                  onChange={(e) => setDestinationZip(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Customization, Branding &amp; Packaging Notes (min 10 chars)
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  placeholder="Specify custom logo placement, Pantone colors, sample request, or FBA carton requirements..."
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {loading ? 'Sending...' : 'Send Private RFQ'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
