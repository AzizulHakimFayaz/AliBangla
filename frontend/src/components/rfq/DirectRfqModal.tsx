'use client';

import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { CatalogProduct, PriceBasis } from '@/lib/types';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

interface DirectRfqModalProps {
  product: CatalogProduct;
  open: boolean;
  onClose: () => void;
}

export function DirectRfqModal({ product, open, onClose }: DirectRfqModalProps) {
  const { addRfq } = useMarketplace();
  const [targetQty, setTargetQty] = useState(String(product.moq));
  const [priceBasis, setPriceBasis] = useState<PriceBasis>(product.priceBasis);
  const [destinationZip, setDestinationZip] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addRfq({
      productId: product.id,
      productTitle: product.title,
      supplierName: product.seller.businessName,
      targetQty: Math.max(1, Number(targetQty) || product.moq),
      priceBasis,
      destinationZip: destinationZip.trim() || '10001',
      requirements: requirements.trim(),
    });
    setSubmitted(true);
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
          {submitted ? (
            <div className="py-6 text-center space-y-3">
              <span
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--badge-l3-bg)',
                  color: 'var(--badge-l3-text)',
                }}
              >
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                Direct RFQ Sent to Factory
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                {product.seller.businessName} typically replies within{' '}
                <strong>{product.seller.avgResponseMinutes} minutes</strong>. You can track this
                quote under Buyer RFQs.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="mt-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
                    <option value="CNF">CNF (Cost & Freight)</option>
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
                  placeholder="e.g., 10013 or 90210"
                  value={destinationZip}
                  onChange={(e) => setDestinationZip(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Customization, Branding & Packaging Notes
                </label>
                <textarea
                  rows={4}
                  required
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
                  className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  Send Private RFQ
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
