'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';

const SLIDES = [
  {
    headline: 'Source Direct From Verified Factories',
    subtitle:
      'Transparent USD tier pricing, low 50–500 MOQs, and 60-second factory walkthroughs from Bangladesh.',
    ctaLabel: 'Browse Catalog',
    ctaHref: '/products',
    secondaryLabel: 'Post Open RFQ',
    secondaryHref: '/rfq/new',
    image: '/images/hero-showcase.jpg',
    tag: '3-Tier Verified Suppliers',
  },
  {
    headline: 'Private Label Leather & Apparel OEM',
    subtitle:
      'Work directly with LWG & OEKO-TEX certified Dhaka workshops—custom debossing, woven labels, and paid samples.',
    ctaLabel: 'Explore Leather & OEM',
    ctaHref: '/products?category=leather-goods',
    secondaryLabel: 'Request Custom Quote',
    secondaryHref: '/rfq/new',
    image: '/images/promo-oem.jpg',
    tag: 'MOQs Starting at 50 Units',
  },
  {
    headline: 'Watch Raw 60-Second Workshop Videos',
    subtitle:
      'Every Level 3 supplier films an unedited factory floor walkthrough with a live verification code before listing.',
    ctaLabel: 'See Video Verified',
    ctaHref: '/products?minVerificationLevel=3',
    secondaryLabel: 'Become a Supplier',
    secondaryHref: '/dashboard/seller/onboarding',
    image: '/images/promo-workshop.jpg',
    tag: 'Zero Unverified Middlemen',
  },
];

export function HeroCarousel() {
  const [idx, setIdx] = useState(0);
  const slide = SLIDES[idx];

  const prev = () => setIdx((i) => (i === 0 ? SLIDES.length - 1 : i - 1));
  const next = () => setIdx((i) => (i === SLIDES.length - 1 ? 0 : i + 1));

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[#F3EFEA] min-h-[300px] sm:min-h-[350px] lg:min-h-[410px] xl:min-h-[440px]">
      <Image
        src={slide.image}
        alt={slide.headline}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 75vw"
        className="object-cover object-right"
      />

      {/* Responsive scrim so text stays razor-sharp on mobile, tablet, and desktop */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#F6F4F0]/96 via-[#F6F4F0]/88 to-[#F6F4F0]/35 sm:via-[#F6F4F0]/75 sm:to-transparent" />

      <div className="relative z-10 flex h-full min-h-[265px] sm:min-h-[350px] lg:min-h-[410px] xl:min-h-[440px] flex-col justify-center px-5 py-7 pb-10 sm:px-10 lg:px-14 max-w-2xl">
        <span
          className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{ backgroundColor: 'var(--badge-l3-bg)', color: 'var(--badge-l3-text)' }}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          {slide.tag}
        </span>

        <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-[var(--text-primary)] leading-[1.12] break-words">
          {slide.headline}
        </h1>

        <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-md">
          {slide.subtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={slide.ctaHref}
            className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:opacity-95"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {slide.ctaLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={slide.secondaryHref}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white/90 px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-white transition-colors"
          >
            {slide.secondaryLabel}
          </Link>
        </div>
      </div>

      {/* Left/Right Controls (desktop & tablet) */}
      <button
        type="button"
        onClick={prev}
        aria-label="Previous slide"
        className="hidden sm:flex absolute left-3 top-1/2 z-20 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[var(--text-primary)] shadow-xs hover:bg-white transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next slide"
        className="hidden sm:flex absolute right-3 top-1/2 z-20 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[var(--text-primary)] shadow-xs hover:bg-white transition-colors"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Bottom Pagination Dots */}
      <div className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.headline}
            type="button"
            onClick={() => setIdx(i)}
            aria-label={`Show slide ${i + 1}`}
            className={`h-2 rounded-full transition-all ${
              i === idx ? 'w-6 bg-[var(--brand-primary)]' : 'w-2 bg-slate-400/70 hover:bg-slate-600'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
