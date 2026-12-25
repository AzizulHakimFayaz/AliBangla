'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Factory,
  MapPin,
  Scale,
  Ship,
} from 'lucide-react';
import type { SupplierWithProducts } from '@/lib/types';
import { resolveMediaUrl } from '@/lib/media';
import { VerificationBadge } from './VerificationBadge';
import { SupplierTypeBadge } from './SupplierTypeBadge';
import { SupplierContactBox } from './SupplierContactBox';

interface SupplierCardProps {
  supplier: SupplierWithProducts;
  selectedForCompare?: boolean;
  onToggleCompare?: (id: string) => void;
}

export function SupplierCard({
  supplier,
  selectedForCompare = false,
  onToggleCompare,
}: SupplierCardProps) {
  const thumbs = supplier.featuredProducts.slice(0, 3);

  return (
    <article className="flex flex-col rounded-2xl border border-[var(--border-soft)] bg-white p-4 sm:p-5 transition-shadow hover:shadow-md">
      {/* Header: Badges & Compare Checkbox */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <SupplierTypeBadge type={supplier.supplierType} />
          <VerificationBadge level={supplier.verificationLevel} compact />
          {supplier.ercVerified && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
              <CheckCircle2 className="h-3 w-3 text-[var(--brand-primary)]" />
              ERC Export
            </span>
          )}
        </div>

        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(supplier.id)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
              selectedForCompare
                ? 'border-[var(--brand-primary)] bg-[var(--bg-sage-tint)] text-[var(--brand-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            <Scale className="h-3 w-3" />
            {selectedForCompare ? 'Comparing' : 'Compare'}
          </button>
        )}
      </div>

      {/* Company Name & Meta */}
      <div className="mt-3">
        <Link
          href={`/suppliers/${supplier.slug}`}
          className="text-base sm:text-lg font-bold text-[var(--text-primary)] hover:text-[var(--brand-primary)] transition-colors"
        >
          {supplier.businessName}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            {supplier.city}
          </span>
          <span className="tabular-nums inline-flex items-center gap-1">
            <Factory className="h-3.5 w-3.5" />
            Est. {supplier.yearEstablished} · {supplier.employeeCountRange} staff
          </span>
          <span className="tabular-nums inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            ~{supplier.avgResponseMinutes}m reply
          </span>
        </div>
      </div>

      {/* Industrial Specs */}
      <div className="mt-3 grid grid-cols-1 gap-1.5 rounded-xl bg-[var(--bg-surface)] p-3 text-xs sm:grid-cols-2">
        <div>
          <span className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
            Monthly Capacity
          </span>
          <p className="font-semibold text-[var(--text-primary)]">{supplier.monthlyCapacity}</p>
        </div>
        <div>
          <span className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
            Export Port
          </span>
          <p className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
            <Ship className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
            <span className="truncate">{supplier.exportPort}</span>
          </p>
        </div>
      </div>

      {/* Main Products Manufactured */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {supplier.mainProducts.map((mp) => (
          <span
            key={mp}
            className="rounded-md border border-[var(--border-soft)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
          >
            {mp}
          </span>
        ))}
      </div>

      {/* 3 Mini Product Previews */}
      {thumbs.length > 0 && (
        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {thumbs.map((p) => (
            <Link
              key={p.id}
              href={`/products/${p.slug}`}
              className="group overflow-hidden rounded-lg border border-[var(--border-soft)] bg-[var(--bg-card-media)]"
            >
              <div className="relative aspect-square w-full">
                <Image
                  src={resolveMediaUrl(p.images[0])}
                  alt={p.title}
                  fill
                  sizes="120px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="bg-white px-1.5 py-1">
                <p className="truncate text-[10px] font-semibold text-[var(--text-primary)]">
                  {p.title}
                </p>
                <p className="tabular-nums text-[10px] font-bold text-[var(--brand-primary)]">
                  ${p.minPriceUsd.toFixed(2)}+ · MOQ {p.moq}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Direct Phone & WhatsApp Preview */}
      <SupplierContactBox
        businessName={supplier.businessName}
        phoneNumber={supplier.phoneNumber}
        whatsappNumber={supplier.whatsappNumber}
        compact
      />

      {/* Footer Actions */}
      <div className="mt-auto pt-4 flex items-center gap-2">
        <Link
          href={`/suppliers/${supplier.slug}`}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          View Company
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          href="/rfq/new"
          className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
        >
          Send RFQ
        </Link>
      </div>
    </article>
  );
}
