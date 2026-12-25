'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, ClipboardList, ShieldCheck } from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog-data';
import type { PriceBasis } from '@/lib/types';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

export default function NewOpenRfqPage() {
  const { addRfq } = useMarketplace();
  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('leather-goods');
  const [targetQty, setTargetQty] = useState('200');
  const [targetPrice, setTargetPrice] = useState('');
  const [priceBasis, setPriceBasis] = useState<PriceBasis>('FOB');
  const [destinationZip, setDestinationZip] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addRfq({
      productTitle: title.trim(),
      supplierName: 'Open Brief (All Verified Factories)',
      targetQty: Math.max(1, Number(targetQty) || 100),
      priceBasis,
      destinationZip: destinationZip.trim() || '10001',
      requirements: requirements.trim(),
    });
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <div className="mb-6">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{ backgroundColor: 'var(--badge-l3-bg)', color: 'var(--badge-l3-text)' }}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Visible Only to Verified Level 1–3 Factories
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Post an Open Sourcing Brief (RFQ)
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Describe your target product, quantity, and Incoterms. Verified Bangladeshi manufacturers
          in your category will submit competing USD quotes directly.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center space-y-4">
          <span
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--badge-l3-bg)', color: 'var(--badge-l3-text)' }}
          >
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Sourcing Brief Published!
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Your open RFQ is now live for verified suppliers in Bangladesh. You will receive email
            notifications as quotes arrive.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/dashboard/buyer/rfqs"
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              View My RFQs
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setTitle('');
                setRequirements('');
              }}
              className="rounded-xl border border-[var(--border-subtle)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
            >
              Post Another Brief
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 sm:p-8 space-y-5 shadow-xs"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
              Product Title / Sourcing Brief Name *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Custom 400GSM Organic Cotton Zip Hoodies with Woven Neck Label"
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                Category *
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                Preferred Price Basis (Incoterm) *
              </label>
              <select
                value={priceBasis}
                onChange={(e) => setPriceBasis(e.target.value as PriceBasis)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="FOB">FOB (Dhaka / Chattogram Port)</option>
                <option value="EXW">EXW (Factory Gate)</option>
                <option value="CNF">CNF (Cost & Freight)</option>
                <option value="DDP">DDP (Delivered Duty Paid)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                Target Quantity (pcs) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={targetQty}
                onChange={(e) => setTargetQty(e.target.value)}
                className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                Target Unit Price (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g., 12.50"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                US Destination ZIP *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., 10013"
                value={destinationZip}
                onChange={(e) => setDestinationZip(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
              Specifications, Materials, Certifications & Packaging Requirements *
            </label>
            <textarea
              rows={5}
              required
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Include fabric weight/leather thickness, dimensions, colorways, custom logo method, required certifications (OEKO-TEX, LWG, FDA), and whether you need a paid sample first..."
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
            <p className="text-xs text-[var(--text-muted)] inline-flex items-center gap-1.5">
              <ClipboardList className="h-4 w-4 text-[var(--brand-primary)]" />
              Free to post · No middleman commissions
            </p>
            <button
              type="submit"
              className="rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Publish Open Sourcing Brief
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
