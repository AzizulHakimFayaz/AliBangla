'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Check, ExternalLink, Loader2, PhoneCall, X } from 'lucide-react';

interface PendingVerificationItem {
  id: string;
  docType: string;
  status: string;
  signedUrl: string;
  createdAt: string;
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
  const [queue, setQueue] = useState<PendingVerificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/bff/admin/verifications', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load admin verification queue.');
      } else {
        setQueue(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      setError('Backend API unreachable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQueue();
  }, []);

  const review = async (id: string, status: 'approved' | 'rejected') => {
    let reviewerNotes = '';
    if (status === 'rejected') {
      const reason = window.prompt('Enter rejection reason (required):');
      if (!reason?.trim()) return;
      reviewerNotes = reason.trim();
    }
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/bff/admin/verifications/${id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          reviewerNotes,
          confirmPhone: status === 'approved',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Review action failed.');
      } else {
        await loadQueue();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Admin Verification Review Queue
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Live pending NID, Trade License/BIN/ERC scans, and coded 60-second workshop videos from
          MariaDB.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--brand-primary)]" />
        </div>
      ) : queue.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-10 text-center text-sm text-[var(--text-muted)]">
          No pending verification documents right now. When a seller uploads their NID, Trade
          License, or 60-second walkthrough video, it will appear here with a 5-minute signed
          preview link.
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-[var(--border-soft)] bg-white p-5 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[var(--bg-surface)] px-2.5 py-0.5 text-xs font-bold uppercase text-[var(--text-primary)]">
                    {item.docType.replace('_', ' ')}
                  </span>
                  <span className="tabular-nums rounded-md bg-[var(--bg-sage-tint)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--brand-primary)]">
                    Code: {item.seller.verificationCode}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    Current: Level {item.seller.verificationLevel}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {item.seller.businessName} · {item.seller.city}
                </h2>
                <p className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <PhoneCall className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                  {item.seller.phoneNumber || 'No phone'} (
                  {item.seller.phoneVerified ? 'Phone Confirmed' : 'Unconfirmed'})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={item.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview Private File
                </a>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void review(item.id, 'approved')}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Check className="h-4 w-4" />
                  Approve &amp; Confirm Phone
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void review(item.id, 'rejected')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
