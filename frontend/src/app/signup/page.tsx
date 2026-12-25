'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, Building2, ShoppingBag } from 'lucide-react';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

export default function SignupPage() {
  const router = useRouter();
  const { refreshAuth } = useMarketplace();
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessType, setBusinessType] = useState('shopify_dtc');
  const [storeUrl, setStoreUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          fullName,
          email,
          password,
          companyName,
          businessType: role === 'buyer' ? businessType : undefined,
          storeUrl: role === 'buyer' ? storeUrl : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error ||
            'Registration failed. Make sure MySQL and the backend server (localhost:4000) are running.'
        );
        setLoading(false);
        return;
      }
      await refreshAuth();
      router.push(role === 'seller' ? '/dashboard/seller/onboarding' : '/dashboard/buyer');
      router.refresh();
    } catch {
      setError(
        'Backend API is unreachable. Start MySQL and run `npm run dev` inside `backend/` first.'
      );
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
      <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 shadow-xs">
        <div className="mb-5 text-center">
          <Image
            src="/images/alibangla-logo-full.png"
            alt="AliBangla — Verified B2B Sourcing"
            width={170}
            height={124}
            priority
            className="mx-auto h-18 w-auto object-contain"
          />
          <h1 className="mt-3 text-xl font-bold text-[var(--text-primary)]">Create Your Account</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
            Choose whether you are sourcing wholesale for a US brand or registering a Bangladeshi
            factory.
          </p>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Role Selector */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('buyer')}
            className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors ${
              role === 'buyer'
                ? 'border-[var(--brand-primary)] bg-[var(--bg-sage-tint)]'
                : 'border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            <ShoppingBag className="h-5 w-5 text-[var(--brand-primary)]" />
            <span className="text-sm font-bold text-[var(--text-primary)]">US Buyer</span>
            <span className="text-[11px] text-[var(--text-muted)]">
              Amazon FBA, Shopify, Retail
            </span>
          </button>

          <button
            type="button"
            onClick={() => setRole('seller')}
            className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors ${
              role === 'seller'
                ? 'border-[var(--brand-primary)] bg-[var(--bg-sage-tint)]'
                : 'border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            <Building2 className="h-5 w-5 text-[var(--brand-primary)]" />
            <span className="text-sm font-bold text-[var(--text-primary)]">BD Supplier</span>
            <span className="text-[11px] text-[var(--text-muted)]">
              Factory, Workshop, Wholesaler
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                Company / Brand Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
              Work Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
              Password (min. 8 characters) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
            />
          </div>

          {role === 'buyer' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Business Type
                </label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
                >
                  <option value="shopify_dtc">Shopify / DTC Brand</option>
                  <option value="amazon_fba">Amazon FBA Seller</option>
                  <option value="etsy_artisan">Etsy / Artisan Brand</option>
                  <option value="boutique_retail">Local Boutique / Retail</option>
                  <option value="wholesaler">US Wholesaler</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                  Store / Website URL
                </label>
                <input
                  type="url"
                  placeholder="https://yourbrand.com"
                  value={storeUrl}
                  onChange={(e) => setStoreUrl(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {loading
              ? 'Creating Account...'
              : role === 'seller'
                ? 'Continue to 3-Tier Verification'
                : 'Create US Buyer Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-[var(--brand-primary)] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
