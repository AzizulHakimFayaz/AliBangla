'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

function LoginFormInner() {
  const router = useRouter();
  const { refreshAuth } = useMarketplace();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get('next');
  const routeError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(
    routeError === 'seller_required'
      ? 'Please sign in with a Seller account to access the Seller Portal.'
      : routeError === 'buyer_required'
        ? 'Please sign in with a Buyer account to access Buyer tools.'
        : routeError === 'admin_required'
          ? 'Admin account required.'
          : null
  );
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(
          data.error ||
            'Could not sign in. Make sure MySQL and the backend server (localhost:4000) are running.'
        );
        setLoading(false);
        return;
      }

      await refreshAuth();
      const role = data.user?.role;
      if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
        router.push(nextParam);
      } else if (role === 'admin') {
        router.push('/admin');
      } else if (role === 'seller') {
        router.push('/dashboard/seller');
      } else {
        router.push('/dashboard/buyer');
      }
      router.refresh();
    } catch {
      setError(
        'Backend API is unreachable. Start MySQL and run `npm run dev` inside `backend/` first.'
      );
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 shadow-xs">
        <div className="mb-6 text-center">
          <Image
            src="/images/alibangla-logo-full.png"
            alt="AliBangla — Verified B2B Sourcing"
            width={180}
            height={132}
            priority
            className="mx-auto h-20 w-auto object-contain"
          />
          <h1 className="mt-4 text-xl font-bold text-[var(--text-primary)]">
            Sign in to your account
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
            Sign in with your verified Buyer, Seller, or Admin account
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
              Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-soft)] pt-4 text-xs text-[var(--text-secondary)]">
          <span>New to AliBangla?</span>
          <Link href="/signup" className="font-semibold text-[var(--brand-primary)] hover:underline">
            Create Free Account →
          </Link>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
          Protected by HttpOnly JWT cookies &amp; MySQL auth
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-[var(--text-muted)]">Loading...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
