'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Building2,
  Clock,
  Heart,
  MapPin,
  MessageSquare,
  PackageCheck,
  PlayCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CatalogProduct } from '@/lib/types';
import { resolveMediaUrl } from '@/lib/media';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';
import { VerificationBadge } from '@/components/sellers/VerificationBadge';
import { SupplierTypeBadge } from '@/components/sellers/SupplierTypeBadge';
import { SupplierContactBox } from '@/components/sellers/SupplierContactBox';
import { DirectRfqModal } from '@/components/rfq/DirectRfqModal';

export function ProductDetailClient({ product }: { product: CatalogProduct }) {
  const router = useRouter();
  const [selectedImage, setSelectedImage] = useState(0);
  const [rfqOpen, setRfqOpen] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const { user, isSaved, toggleSaved } = useMarketplace();
  const saved = isSaved(product.id);

  const handleMessageSupplier = async () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    if (user.role !== 'buyer') {
      router.push('/dashboard/seller');
      return;
    }
    setMessaging(true);
    try {
      const res = await fetch('/api/bff/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId: product.sellerId, productId: product.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.id) {
        router.push(`/dashboard/buyer/messages?conv=${data.id}`);
        return;
      }
    } finally {
      setMessaging(false);
    }
    router.push('/dashboard/buyer/messages');
  };

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-muted)] flex flex-wrap gap-1.5">
        <Link href="/" className="hover:text-[var(--brand-primary)]">
          Home
        </Link>
        <span>/</span>
        <Link href={`/products?category=${product.categorySlug}`} className="hover:text-[var(--brand-primary)]">
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="text-[var(--text-primary)] font-medium truncate">{product.title}</span>
      </nav>

      {/* Top Two-Column PDP Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: High-Res Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card-media)]">
            <Image
              src={resolveMediaUrl(product.images[selectedImage] || product.images[0])}
              alt={product.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {product.images.map((img, i) => (
              <button
                key={`${img}-${i}`}
                type="button"
                onClick={() => setSelectedImage(i)}
                className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-[var(--bg-card-media)] transition-colors ${
                  i === selectedImage
                    ? 'border-[var(--brand-primary)]'
                    : 'border-transparent hover:border-[var(--border-subtle)]'
                }`}
              >
                <Image
                  src={resolveMediaUrl(img)}
                  alt={`${product.title} view ${i + 1}`}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Commercial Terms, USD Price Tiers & CTAs */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <SupplierTypeBadge type={product.seller.supplierType} short={false} />
              <VerificationBadge level={product.seller.verificationLevel} />
              <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                {product.priceBasis} Pricing
              </span>
              <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                {product.orderMode === 'ready_to_ship' ? 'Ready to Ship' : 'Made to Order / OEM'}
              </span>
              {product.customBranding && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-sage-tint)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)]">
                  <Sparkles className="h-3 w-3" />
                  Private Label Ready
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
              {product.title}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
              <Link
                href={`/suppliers/${product.seller.slug}`}
                className="font-semibold text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
              >
                <Building2 className="h-4 w-4" />
                {product.seller.businessName}
              </Link>
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <MapPin className="h-3.5 w-3.5" />
                {product.seller.city}, Bangladesh
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5" />
                Replies in ~{product.seller.avgResponseMinutes} min
              </span>
            </div>
          </div>

          {/* Tiered USD Pricing Table */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                Volume USD Pricing ({product.priceBasis})
              </h2>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Currency: USD ($)
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {product.priceTiers.map((tier) => (
                <div
                  key={tier.minQty}
                  className="rounded-xl border border-[var(--border-soft)] bg-white p-3.5"
                >
                  <p className="tabular-nums text-xs font-medium text-[var(--text-muted)]">
                    {tier.maxQty ? `${tier.minQty}–${tier.maxQty} pcs` : `${tier.minQty}+ pcs`}
                  </p>
                  <p className="mt-1 tabular-nums text-xl font-extrabold text-[var(--text-primary)]">
                    ${tier.unitPriceUsd.toFixed(2)}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">per unit · {product.priceBasis}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Key Specs Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Min. Order (MOQ)</p>
              <p className="mt-0.5 tabular-nums text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {product.moq} units
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Lead Time</p>
              <p className="mt-0.5 tabular-nums text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {product.leadTimeDays} days
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Sample Cost</p>
              <p className="mt-0.5 tabular-nums text-sm sm:text-base font-bold text-[var(--brand-accent-emerald)]">
                {product.sampleAvailable && product.samplePriceUsd !== null
                  ? `$${product.samplePriceUsd.toFixed(2)}`
                  : 'On Request'}
              </p>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => setRfqOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Send className="h-4 w-4" />
              Request Quote (RFQ)
            </button>
            <button
              type="button"
              onClick={handleMessageSupplier}
              disabled={messaging}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-5 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors disabled:opacity-60"
            >
              <MessageSquare className="h-4 w-4 text-[var(--brand-primary)]" />
              {messaging ? 'Opening Chat...' : 'Message Supplier'}
            </button>
            <button
              type="button"
              onClick={() => toggleSaved(product.id)}
              aria-label={saved ? 'Remove from saved' : 'Save product'}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              <Heart className={`h-4 w-4 ${saved ? 'fill-red-500 text-red-500' : ''}`} />
              <span className="sm:hidden">{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          {/* Direct Phone & WhatsApp Contact */}
          <SupplierContactBox
            businessName={product.seller.businessName}
            phoneNumber={product.seller.phoneNumber}
            whatsappNumber={product.seller.whatsappNumber}
            contextLabel={product.title}
          />

          {/* Certifications */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Factory Certifications:</span>
            {product.seller.certifications.map((cert) => (
              <span
                key={cert}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
              >
                <PackageCheck className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                {cert}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Below Fold: Product Specs + Verified Factory Walkthrough */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-4">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Product Specifications & Materials
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {product.description}
          </p>
          <div className="border-t border-[var(--border-soft)] pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
              Materials & Construction
            </h3>
            <p className="mt-1 text-sm text-[var(--text-primary)]">{product.materials}</p>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              60s Factory Walkthrough
            </h2>
            <VerificationBadge level={product.seller.verificationLevel} compact />
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
            <Image
              src={resolveMediaUrl(product.seller.walkthroughVideoPath, '/images/promo-workshop.jpg')}
              alt={`${product.seller.businessName} factory walkthrough preview`}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover opacity-85"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/35 p-4 text-center text-white">
              <PlayCircle className="h-12 w-12 text-white drop-shadow" />
              <p className="mt-2 text-xs font-semibold">
                Raw 60-Second On-Site Verification Video
              </p>
              <p className="text-[11px] text-emerald-200">
                Audited by AliBangla · On-camera code confirmed
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-[var(--brand-primary)]" />
              Est. {product.seller.yearEstablished} · {product.seller.employeeCountRange} staff
            </span>
            <Link
              href={`/suppliers/${product.seller.slug}`}
              className="font-semibold text-[var(--brand-primary)] hover:underline"
            >
              Visit Storefront →
            </Link>
          </div>
        </section>
      </div>

      <DirectRfqModal product={product} open={rfqOpen} onClose={() => setRfqOpen(false)} />
    </div>
  );
}
