'use client';

import { useState } from 'react';
import Image from 'next/image';
import { CheckCircle2 } from 'lucide-react';

export function BuyerNetworkBanner() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section
      className="rounded-2xl border border-[#D4E6DA] px-5 py-6 sm:px-8 sm:py-7"
      style={{ backgroundColor: 'var(--bg-sage-tint)' }}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl border border-[#D4E6DA] bg-white p-1.5 shadow-xs">
            <Image
              src="/images/alibangla-mark.png"
              alt="AliBangla"
              width={48}
              height={30}
              className="h-7 w-auto object-contain"
            />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              Join the AliBangla Buyer Network
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-secondary)]">
              Get weekly newly verified factories, seasonal FOB price sheets, and low-MOQ sample
              drops straight to your inbox.
            </p>
          </div>
        </div>

        {subscribed ? (
          <div className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[var(--brand-accent-emerald)] shadow-xs">
            <CheckCircle2 className="h-4 w-4" />
            You are subscribed to weekly factory drops.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto lg:min-w-[420px]">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your work email address"
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-white px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <button
              type="submit"
              className="rounded-lg px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 shrink-0"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Subscribe
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
