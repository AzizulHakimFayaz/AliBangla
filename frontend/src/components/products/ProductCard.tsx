'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Heart, ShieldCheck, PackageCheck, Zap } from 'lucide-react';
import type { CatalogProduct } from '@/lib/types';
import { resolveMediaUrl } from '@/lib/media';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';
import { SupplierTypeBadge } from '@/components/sellers/SupplierTypeBadge';

interface ProductCardProps {
  product: CatalogProduct;
  pillVariant?: 'emerald' | 'coral';
}

export function ProductCard({ product, pillVariant = 'emerald' }: ProductCardProps) {
  const { isSaved, toggleSaved } = useMarketplace();
  const saved = isSaved(product.id);
  const badgeText =
    product.badge || (product.seller.verificationLevel >= 3 ? 'Level 3 Video' : 'Verified');

  return (
    <article className="group flex flex-col rounded-xl border border-[var(--border-soft)] bg-white p-2.5 sm:p-3 transition-shadow duration-200 hover:shadow-md">
      {/* Studio Image Slot */}
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[var(--bg-card-media)]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <Image
            src={resolveMediaUrl(product.images[0])}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-left Verification / Mode Pill */}
        <span
          className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs"
          style={{
            backgroundColor:
              pillVariant === 'coral' ? 'var(--badge-promo-bg)' : 'var(--brand-primary)',
          }}
        >
          {pillVariant === 'emerald' && product.seller.verificationLevel >= 3 && (
            <ShieldCheck className="h-3 w-3" />
          )}
          {product.orderMode === 'ready_to_ship' && <Zap className="h-3 w-3" />}
          {badgeText}
        </span>

        {/* Top-right Save Button */}
        <button
          type="button"
          onClick={() => toggleSaved(product.id)}
          aria-label={saved ? 'Remove from saved products' : 'Save product'}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[var(--text-secondary)] shadow-xs transition-colors hover:bg-white hover:text-red-600"
        >
          <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-red-500 text-red-500' : ''}`} />
        </button>
      </div>

      {/* Product Body */}
      <div className="mt-2.5 flex flex-1 flex-col">
        <div className="mb-1.5 flex flex-wrap items-center gap-1">
          <SupplierTypeBadge type={product.seller.supplierType} />
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-2 text-[13px] sm:text-sm font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--brand-primary)]"
        >
          {product.title}
        </Link>

        <Link
          href={`/suppliers/${product.seller.slug}`}
          className="mt-1 truncate text-xs text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
        >
          {product.seller.businessName} · {product.seller.city}
        </Link>

        <div className="mt-auto pt-2.5">
          <div className="flex flex-wrap items-baseline gap-1">
            <span className="tabular-nums text-sm sm:text-[15px] font-bold text-[var(--text-primary)]">
              ${product.minPriceUsd.toFixed(2)}–${product.maxPriceUsd.toFixed(2)}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              / unit · {product.priceBasis}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 border-t border-[var(--border-soft)] pt-1.5 text-[11px] text-[var(--text-secondary)]">
            <span className="tabular-nums font-medium">MOQ {product.moq} pcs</span>
            {product.sampleAvailable && (
              <span className="inline-flex items-center gap-0.5 text-[var(--brand-accent-emerald)] font-medium">
                <PackageCheck className="h-3 w-3" />
                Sample ${product.samplePriceUsd}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
