'use client';

import { useState } from 'react';
import { Check, PhoneCall, ShieldCheck, X } from 'lucide-react';

const INITIAL_QUEUE = [
  {
    id: 'vdoc-1',
    businessName: 'Savannah Leather Exports BD',
    city: 'Hazaribagh, Dhaka',
    phone: '+880 1711-449201',
    verificationCode: 'AB-8M2P9K',
    docType: 'walkthrough_video',
    currentLevel: 2,
    phoneVerified: true,
    status: 'pending' as 'pending' | 'approved' | 'rejected',
  },
  {
    id: 'vdoc-2',
    businessName: 'Rupganj Organic Jute Works',
    city: 'Narayanganj',
    phone: '+880 1819-330114',
    verificationCode: 'AB-4R9T3N',
    docType: 'trade_license',
    currentLevel: 1,
    phoneVerified: true,
    status: 'pending' as 'pending' | 'approved' | 'rejected',
  },
];

export default function AdminVerificationsPage() {
  const [queue, setQueue] = useState(INITIAL_QUEUE);

  const decide = (id: string, status: 'approved' | 'rejected') => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              currentLevel: status === 'approved' ? Math.min(3, item.currentLevel + 1) : item.currentLevel,
            }
          : item
      )
    );
  };

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Admin Verification Review Queue
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Audit private NID, Trade License/BIN/ERC scans, and coded 60-second workshop videos via
          5-minute signed URLs.
        </p>
      </div>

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
                  Code: {item.verificationCode}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  Current: Level {item.currentLevel}
                </span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {item.businessName} · {item.city}
              </h2>
              <p className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <PhoneCall className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                {item.phone} ({item.phoneVerified ? 'WhatsApp Confirmed' : 'Unconfirmed'})
              </p>
            </div>

            {item.status === 'pending' ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => decide(item.id, 'approved')}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Check className="h-4 w-4" />
                  Approve & Recompute Level
                </button>
                <button
                  type="button"
                  onClick={() => decide(item.id, 'rejected')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <X className="h-4 w-4" />
                  Reject
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--brand-accent-emerald)]">
                <ShieldCheck className="h-4 w-4" />
                {item.status} (Now Level {item.currentLevel})
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
