'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, Send } from 'lucide-react';
import { SellerShell } from '@/components/dashboard/SellerShell';

interface SellerRfqRow {
  id: string;
  rfqType: 'direct' | 'open';
  title: string;
  categorySlug: string;
  targetQty: number;
  targetPriceUsd: string | number | null;
  preferredPriceBasis: 'EXW' | 'FOB' | 'CNF' | 'DDP';
  destinationZip: string;
  requirements: string;
  status: string;
  createdAt: string;
  quotes?: {
    id: string;
    quotedUnitPriceUsd: string | number;
    priceBasis: string;
    moq: number;
    leadTimeDays: number;
    status: string;
  }[];
}

export default function SellerRfqsPage() {
  const [rfqs, setRfqs] = useState<SellerRfqRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openFormId, setOpenFormId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [unitPrice, setUnitPrice] = useState('');
  const [moq, setMoq] = useState('100');
  const [leadDays, setLeadDays] = useState('21');
  const [shippingUsd, setShippingUsd] = useState('');
  const [priceBasis, setPriceBasis] = useState<'EXW' | 'FOB' | 'CNF' | 'DDP'>('FOB');
  const [notes, setNotes] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bff/rfqs', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load RFQs');
        return;
      }
      setRfqs(Array.isArray(data.rfqs) ? data.rfqs : []);
    } catch {
      setError('Could not connect to backend API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openQuoteForm = (rfq: SellerRfqRow) => {
    setOpenFormId(rfq.id);
    setUnitPrice(rfq.targetPriceUsd ? String(Number(rfq.targetPriceUsd)) : '');
    setMoq(String(rfq.targetQty || 100));
    setPriceBasis(rfq.preferredPriceBasis || 'FOB');
    setLeadDays('21');
    setShippingUsd('');
    setNotes('');
    setSuccessMsg('');
    setError('');
  };

  const handleQuoteSubmit = async (e: React.FormEvent, rfqId: string) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/bff/rfqs/${rfqId}/quotes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quotedUnitPriceUsd: Number(unitPrice),
          priceBasis,
          moq: Number(moq),
          leadTimeDays: Number(leadDays),
          shippingEstimateUsd: shippingUsd ? Number(shippingUsd) : undefined,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not submit quote');
        return;
      }
      setSuccessMsg('Quote submitted! The buyer has been notified.');
      setOpenFormId(null);
      await load();
    } catch {
      setError('Network error submitting quote.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SellerShell title="Incoming RFQs & Quotes" breadcrumbs={['RFQs & Quotes']}>
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {successMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-10 text-center text-sm text-slate-500">
          Loading buyer sourcing briefs...
        </div>
      ) : rfqs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-12 text-center shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-bold text-slate-900">No incoming RFQs yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Direct buyer inquiries and open sourcing briefs matching your categories will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rfqs.map((rfq) => (
            <div
              key={rfq.id}
              className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-emerald-800">
                      {rfq.rfqType === 'direct' ? 'Direct Inquiry' : 'Open Sourcing Brief'}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-amber-700">
                      {rfq.status}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(rfq.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-bold text-slate-900">{rfq.title}</h2>
                  <p className="mt-1 text-xs text-slate-600">{rfq.requirements}</p>
                  <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-slate-500 tabular-nums">
                    <span>
                      Qty: <strong className="text-slate-900">{rfq.targetQty.toLocaleString()}</strong>
                    </span>
                    {rfq.targetPriceUsd && (
                      <span>
                        Target:{' '}
                        <strong className="text-slate-900">
                          ${Number(rfq.targetPriceUsd).toFixed(2)} {rfq.preferredPriceBasis}
                        </strong>
                      </span>
                    )}
                    <span>
                      US ZIP: <strong className="text-slate-900">{rfq.destinationZip}</strong>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => (openFormId === rfq.id ? setOpenFormId(null) : openQuoteForm(rfq))}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Send className="h-3.5 w-3.5" />
                  {openFormId === rfq.id ? 'Close Quote Form' : 'Submit USD Quote'}
                </button>
              </div>

              {openFormId === rfq.id && (
                <form
                  onSubmit={(e) => handleQuoteSubmit(e, rfq.id)}
                  className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Unit Price (USD) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Price Basis
                    </label>
                    <select
                      value={priceBasis}
                      onChange={(e) => setPriceBasis(e.target.value as 'EXW' | 'FOB' | 'CNF' | 'DDP')}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-600"
                    >
                      <option value="FOB">FOB</option>
                      <option value="EXW">EXW</option>
                      <option value="CNF">CNF</option>
                      <option value="DDP">DDP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">MOQ *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={moq}
                      onChange={(e) => setMoq(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Lead Time (Days) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={leadDays}
                      onChange={(e) => setLeadDays(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Est. Shipping (USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={shippingUsd}
                      onChange={(e) => setShippingUsd(e.target.value)}
                      placeholder="Optional"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4">
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Quote notes (fabric GSM, sample timeline, packaging, payment terms)..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                      style={{ backgroundColor: 'var(--brand-primary)' }}
                    >
                      {submitting ? 'Sending...' : 'Send Quote'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </SellerShell>
  );
}
