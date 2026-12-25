import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Building2, CheckCircle2, Clock, Factory, Globe2, MapPin, PlayCircle, Ship, Users } from 'lucide-react';
import { fetchSupplierBySlug } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/media';
import { VerificationBadge } from '@/components/sellers/VerificationBadge';
import { SupplierTypeBadge } from '@/components/sellers/SupplierTypeBadge';
import { SupplierContactBox } from '@/components/sellers/SupplierContactBox';
import { ProductCard } from '@/components/products/ProductCard';

export default async function SupplierStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchSupplierBySlug(slug);
  if (!data) notFound();

  const { supplier, products } = data;

  return (
    <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-8">
      {/* Factory Header Card */}
      <section className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SupplierTypeBadge type={supplier.supplierType} short={false} />
              <VerificationBadge level={supplier.verificationLevel} />
              {supplier.ercVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-sage-tint)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  ERC Export License Verified
                </span>
              )}
              {supplier.exportExperience && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                  <Globe2 className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                  US / EU Export Experienced
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              {supplier.businessName}
            </h1>

            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{supplier.bio}</p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2">
              <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Location</p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
                  {supplier.city}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Established</p>
                <p className="mt-0.5 tabular-nums text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
                  {supplier.yearEstablished}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Team Size</p>
                <p className="mt-0.5 tabular-nums text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
                  {supplier.employeeCountRange}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Avg. Reply</p>
                <p className="mt-0.5 tabular-nums text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
                  ~{supplier.avgResponseMinutes} min
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Monthly Production Capacity</p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <Factory className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                  {supplier.monthlyCapacity}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Export Port of Loading</p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <Ship className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                  {supplier.exportPort}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {supplier.oemCapabilities.map((cap) => (
                <span
                  key={cap}
                  className="rounded-md bg-[var(--bg-sage-tint)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary)]"
                >
                  {cap}
                </span>
              ))}
              {supplier.certifications.map((cert) => (
                <span
                  key={cert}
                  className="rounded-md border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
                >
                  {cert}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
              <Image
                src={resolveMediaUrl(supplier.walkthroughVideoPath, '/images/promo-workshop.jpg')}
                alt={`${supplier.businessName} 60-second factory walkthrough`}
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover opacity-85"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/35 p-4 text-center text-white">
                <PlayCircle className="h-12 w-12" />
                <p className="mt-2 text-xs font-semibold">
                  Verified 60-Second Factory Walkthrough
                </p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <Link
                href="/rfq/new"
                className="flex-1 rounded-xl py-2.5 text-center text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Send Sourcing Brief
              </Link>
              <Link
                href="/dashboard/buyer/messages"
                className="flex-1 rounded-xl border border-[var(--border-subtle)] py-2.5 text-center text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
              >
                Message Factory
              </Link>
            </div>

            <SupplierContactBox
              businessName={supplier.businessName}
              phoneNumber={supplier.phoneNumber}
              whatsappNumber={supplier.whatsappNumber}
            />
          </div>
        </div>
      </section>

      {/* Supplier Catalog */}
      <section>
        <h2 className="mb-4 text-xl font-bold text-[var(--text-primary)]">
          Wholesale Catalog ({products.length} Products)
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
