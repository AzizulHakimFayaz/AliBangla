'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Phone,
  RefreshCw,
  ShieldCheck,
  Video,
  XCircle,
} from 'lucide-react';
import { AdminShell } from '@/components/dashboard/AdminShell';

interface QueueItem {
  id: string;
  sellerId: string;
  docType: string;
  storagePath: string;
  status: string;
  createdAt: string;
  signedUrl: string;
  seller: {
    id: string;
    businessName: string;
    city: string;
    phoneNumber: string | null;
    whatsappNumber: string | null;
    phoneVerified: boolean;
    verificationCode: string;
    verificationLevel: number;
  };
}

export default function AdminVerificationsPage() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [confirmPhone, setConfirmPhone] = useState<Record<string, boolean>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadQueue = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bff/admin/verifications', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load admin queue.');
        setQueue([]);
        return;
      }
      setQueue(Array.isArray(data.items) ? data.items : []);
    } catch {
      setError('Could not connect to backend API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQueue();
  }, []);

  const handleDecision = async (id: string, decision: 'approved' | 'rejected') => {
    const reviewerNotes = (notes[id] || '').trim();
    if (decision === 'rejected' && !reviewerNotes) {
      setError('Please enter a rejection reason before rejecting a document.');
      return;
    }
    setError('');
    setSubmittingId(id);
    try {
      const res = await fetch(`/api/bff/admin/verifications/${id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: decision,
          reviewerNotes,
          confirmPhone: Boolean(confirmPhone[id]),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not submit decision.');
        return;
      }
      setQueue((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError('Network error submitting review.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <AdminShell
      title="Verification Queue"
      breadcrumbs={['Verifications']}
      pendingOverride={queue.length}
      headerAction={
        <button
          type="button"
          onClick={loadQueue}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-10 text-center text-sm text-slate-500">
          Loading pending verification documents...
        </div>
      ) : queue.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-12 text-center shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" />
          <p className="mt-3 text-base font-bold text-slate-900">Verification Queue Clear</p>
          <p className="mt-1 text-xs text-slate-500">
            All submitted supplier NIDs, Trade Licenses, and 60s walkthrough videos have been reviewed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-800">
                      {item.docType === 'walkthrough_video' ? (
                        <Video className="h-3.5 w-3.5" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" />
                      )}
                      {item.docType.replace('_', ' ')}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      Pending · Currently Level {item.seller.verificationLevel}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <h2 className="mt-2 text-base font-bold text-slate-900">
                    {item.seller.businessName} — {item.seller.city}
                  </h2>

                  <p className="mt-1 text-xs text-slate-600">
                    Expected handwritten verification code:{' '}
                    <strong className="font-mono text-emerald-700">
                      {item.seller.verificationCode}
                    </strong>
                  </p>

                  {(item.seller.phoneNumber || item.seller.whatsappNumber) && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Phone className="h-3.5 w-3.5 text-emerald-600" />
                      Phone: {item.seller.phoneNumber || '—'} · WhatsApp:{' '}
                      {item.seller.whatsappNumber || '—'}
                    </p>
                  )}
                </div>

                <a
                  href={item.signedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  Open Private File (5m signed link)
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={notes[item.id] || ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  placeholder="Reviewer notes (required if rejecting)..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                />

                {!item.seller.phoneVerified && item.seller.phoneNumber && (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(confirmPhone[item.id])}
                      onChange={(e) =>
                        setConfirmPhone((prev) => ({ ...prev, [item.id]: e.target.checked }))
                      }
                      className="rounded border-slate-300"
                    />
                    Confirm Phone Verified
                  </label>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submittingId === item.id}
                    onClick={() => handleDecision(item.id, 'approved')}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={submittingId === item.id}
                    onClick={() => handleDecision(item.id, 'rejected')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
