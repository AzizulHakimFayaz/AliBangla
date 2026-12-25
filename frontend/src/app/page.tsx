import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  BriefcaseBusiness,
  ChevronRight,
  DollarSign,
  Factory,
  Hammer,
  Home,
  Lamp,
  Leaf,
  Menu,
  Package,
  PackageCheck,
  ShieldCheck,
  Ship,
  Shirt,
  Video,
} from 'lucide-react';
import { fetchProducts, fetchSuppliers } from '@/lib/api';
import { CERTIFICATIONS_AND_HUBS, SOURCING_GUIDES } from '@/lib/catalog-data';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { BuyerNetworkBanner } from '@/components/home/BuyerNetworkBanner';
import { CompanyDirectorySection } from '@/components/home/CompanyDirectorySection';
import { ProductCard } from '@/components/products/ProductCard';

const SIDEBAR_CATEGORIES = [
  { label: 'Direct Factories', href: '/suppliers?supplierType=direct_factory', icon: Factory },
  { label: 'Artisan Workshops', href: '/suppliers?supplierType=artisan_workshop', icon: Hammer },
  { label: 'Buying Houses', href: '/suppliers?supplierType=buying_house', icon: BriefcaseBusiness },
  { label: 'Ready-Stock Exporters', href: '/suppliers?supplierType=wholesale_exporter', icon: Ship },
  { label: 'Leather Goods', href: '/products?category=leather-goods', icon: Briefcase },
  { label: 'Jute & Eco-Friendly', href: '/products?category=jute-eco', icon: Leaf },
  { label: 'Handicrafts & Home', href: '/products?category=handicrafts', icon: Lamp },
  { label: 'Ceramics & Tableware', href: '/products?category=ceramics', icon: Home },
  { label: 'Knitwear & Apparel', href: '/products?category=knitwear-apparel', icon: Shirt },
  { label: '60s Video Verified', href: '/products?minVerificationLevel=3', icon: Video },
];

const TRUST_FEATURES = [
  {
    icon: Factory,
    title: 'Verified Seller Class',
    desc: 'Factory, Workshop, Buying House, Exporter',
  },
  {
    icon: ShieldCheck,
    title: '3-Tier Verification',
    desc: 'NID, Trade License & 60s Video',
  },
  {
    icon: Package,
    title: 'Low Wholesale MOQs',
    desc: 'Start from 50–500 units',
  },
  {
    icon: DollarSign,
    title: 'Factory-Direct USD',
    desc: 'Clear FOB & EXW price tiers',
  },
];

export default async function HomePage() {
  const [allProducts, allSuppliers] = await Promise.all([fetchProducts(), fetchSuppliers()]);
  const newArrivals = allProducts.slice(0, 5);
  const featuredProducts =
    allProducts.slice(5, 10).length > 0 ? allProducts.slice(5, 10) : allProducts.slice(0, 5);

  return (
    <div className="mx-auto w-full space-y-10 sm:space-y-12 px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 sm:pt-6">
      {/* Mobile & Tablet Horizontal Category & Supplier Class Pills */}
      <div className="-mx-4 px-4 lg:hidden">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {SIDEBAR_CATEGORIES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:bg-[var(--bg-sage-tint)] transition-colors"
              >
                <Icon className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Above-the-Fold Split Hero */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)]">
        {/* Desktop Left Sidebar: Supplier Classes + Product Industries */}
        <aside className="hidden lg:flex flex-col overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white">
          <div
            className="flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
            style={{ backgroundColor: 'var(--bg-sage-tint)' }}
          >
            <Menu className="h-4 w-4 text-[var(--brand-primary)]" />
            Source by Class & Industry
          </div>
          <ul className="divide-y divide-[var(--border-soft)] px-2 py-1 flex-1">
            {SIDEBAR_CATEGORIES.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--brand-primary)] transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-[var(--text-muted)]" />
                      {item.label}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Right Hero + 4-Card Trust Strip */}
        <div className="flex flex-col gap-4 min-w-0">
          <HeroCarousel />

          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {TRUST_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: 'var(--bg-sage-tint)',
                      color: 'var(--brand-primary)',
                    }}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-[13px] font-semibold text-[var(--text-primary)]">
                      {feat.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* NEW Section: Search & Filter Verified Bangladeshi Companies by Product & Supplier Class */}
      <CompanyDirectorySection suppliers={allSuppliers} />

      {/* Section: New Wholesale Arrivals */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              New Wholesale Arrivals
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Fresh factory-direct listings from verified Bangladeshi workshops & mills
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-1 text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} pillVariant="emerald" />
          ))}
        </div>
      </section>

      {/* Section: Dual Editorial Promo Banners */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          className="relative overflow-hidden rounded-2xl border border-amber-200/80 min-h-[210px] sm:min-h-[235px]"
          style={{ backgroundColor: 'var(--promo-blush)' }}
        >
          <Image
            src="/images/promo-oem.jpg"
            alt="Direct Factory OEM & Private Label Manufacturing"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FEF3C7]/95 via-[#FEF3C7]/82 to-transparent" />

          <div className="relative z-10 flex h-full flex-col justify-center p-6 sm:p-8 max-w-[75%] sm:max-w-[65%]">
            <h3 className="text-xl sm:text-2xl font-bold leading-tight text-[var(--text-primary)]">
              Private Label That Scales With You
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)]">
              Source directly from LWG leather & OEKO-TEX garment factories with custom branding.
            </p>
            <div className="mt-4">
              <Link
                href="/suppliers?supplierType=direct_factory"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                Explore Direct Factories
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div
            className="absolute right-4 top-4 z-10 flex h-14 w-14 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full text-center text-white shadow-sm"
            style={{ backgroundColor: 'var(--brand-accent-gold)' }}
          >
            <span className="text-[9px] font-medium uppercase leading-none">MOQ</span>
            <span className="tabular-nums text-sm sm:text-base font-extrabold leading-tight">
              50+
            </span>
          </div>
        </div>

        <div
          className="relative overflow-hidden rounded-2xl border border-emerald-200/80 min-h-[210px] sm:min-h-[235px]"
          style={{ backgroundColor: 'var(--promo-sage)' }}
        >
          <Image
            src="/images/promo-workshop.jpg"
            alt="60-Second Verified Factory Walkthroughs"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#ECFDF5]/95 via-[#ECFDF5]/84 to-transparent" />

          <div className="relative z-10 flex h-full flex-col justify-center p-6 sm:p-8 max-w-[75%] sm:max-w-[65%]">
            <h3 className="text-xl sm:text-2xl font-bold leading-tight text-[var(--text-primary)]">
              Ready-to-Ship Stock vs. Custom OEM
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)]">
              Filter Chattogram exporters for 7-day dispatch or audited workshops for custom runs.
            </p>
            <div className="mt-4">
              <Link
                href="/products?orderMode=ready_to_ship"
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-opacity hover:opacity-95"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Browse Ready Stock
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div
            className="absolute right-4 top-4 z-10 flex h-14 w-14 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full text-center text-white shadow-sm"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <span className="text-[9px] font-medium uppercase leading-none">Ship</span>
            <span className="tabular-nums text-sm sm:text-base font-extrabold leading-tight">
              7 Days
            </span>
          </div>
        </div>
      </section>

      {/* Section: Featured Wholesale Products */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Featured Wholesale & Ready-to-Ship SKUs
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              High-demand export products across Direct Factories, Buying Houses, and Exporters
            </p>
          </div>
          <Link
            href="/products?sort=price_asc"
            className="inline-flex shrink-0 items-center gap-1 text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} pillVariant="coral" />
          ))}
        </div>
      </section>

      {/* Section: Sourcing Guides */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            From Our Sourcing Desk
          </h2>
          <Link
            href="/rfq/new"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            Start Sourcing
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SOURCING_GUIDES.map((guide) => (
            <Link
              key={guide.id}
              href="/suppliers"
              className="group flex items-center gap-3.5 rounded-xl border border-[var(--border-soft)] bg-white p-3 transition-shadow hover:shadow-md"
            >
              <div className="relative h-20 w-24 sm:h-22 sm:w-28 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-card-media)]">
                <Image
                  src={guide.image}
                  alt={guide.title}
                  fill
                  sizes="120px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0">
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--brand-primary)]">
                  {guide.title}
                </h3>
                <p className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                  {guide.category} · {guide.date}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Section: Buyer Network */}
      <BuyerNetworkBanner />

      {/* Section: Certifications & Hubs */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Verified Standards & Bangladesh Manufacturing Hubs
          </h2>
          <Link
            href="/suppliers"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            View Factories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {CERTIFICATIONS_AND_HUBS.map((item) => (
            <Link
              key={item.label}
              href={`/suppliers?q=${encodeURIComponent(item.label)}`}
              className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-soft)] bg-white px-3 py-4 text-center transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--bg-sage-tint)]/40"
            >
              <span className="text-xs sm:text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
                {item.label}
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                {item.sub}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
