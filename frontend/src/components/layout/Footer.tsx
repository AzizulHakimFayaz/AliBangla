import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, ArrowRight } from 'lucide-react';

export function Footer() {
  return (
    <footer
      className="mt-16 text-emerald-100/90"
      style={{ backgroundColor: 'var(--bg-forest-deep)' }}
    >
      <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Column 1: Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-10 w-12 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs">
                <Image
                  src="/images/alibangla-mark.png"
                  alt="AliBangla"
                  width={44}
                  height={28}
                  className="h-6 w-auto object-contain"
                />
              </span>
              <div>
                <span className="block text-lg font-extrabold leading-tight">
                  Ali<span className="text-emerald-300">Bangla</span>
                </span>
                <span className="block text-[10px] tracking-wide text-emerald-300/80">
                  VERIFIED B2B SOURCING
                </span>
              </div>
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-emerald-100/75">
              Connecting US Shopify, Amazon FBA, and retail brands directly with 3-tier verified
              Bangladeshi manufacturers—backed by NID, Trade License, and raw 60-second factory
              walkthroughs.
            </p>
          </div>

          {/* Column 2: Marketplace */}
          <div>
            <h3 className="text-sm font-semibold text-white">Marketplace</h3>
            <ul className="mt-3 space-y-2 text-xs text-emerald-100/80">
              <li>
                <Link href="/products" className="hover:text-white">
                  All Wholesale Products
                </Link>
              </li>
              <li>
                <Link href="/products?category=leather-goods" className="hover:text-white">
                  Leather Goods
                </Link>
              </li>
              <li>
                <Link href="/products?category=jute-eco" className="hover:text-white">
                  Jute & Eco-Friendly
                </Link>
              </li>
              <li>
                <Link href="/products?category=knitwear-apparel" className="hover:text-white">
                  Knitwear & Apparel
                </Link>
              </li>
              <li>
                <Link href="/products?category=ceramics" className="hover:text-white">
                  Ceramics & Tableware
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: For US Buyers */}
          <div>
            <h3 className="text-sm font-semibold text-white">For US Buyers</h3>
            <ul className="mt-3 space-y-2 text-xs text-emerald-100/80">
              <li>
                <Link href="/rfq/new" className="hover:text-white">
                  Post an Open RFQ
                </Link>
              </li>
              <li>
                <Link href="/products?minVerificationLevel=3" className="hover:text-white">
                  Video Verified Factories
                </Link>
              </li>
              <li>
                <Link href="/dashboard/buyer" className="hover:text-white">
                  Buyer Dashboard & Saved
                </Link>
              </li>
              <li>
                <Link href="/dashboard/buyer/rfqs" className="hover:text-white">
                  Track RFQs & Quotes
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: For BD Suppliers */}
          <div>
            <h3 className="text-sm font-semibold text-white">For BD Suppliers</h3>
            <ul className="mt-3 space-y-2 text-xs text-emerald-100/80">
              <li>
                <Link href="/signup?role=seller" className="hover:text-white">
                  Register Your Factory
                </Link>
              </li>
              <li>
                <Link href="/dashboard/seller/onboarding" className="hover:text-white">
                  3-Tier Verification Wizard
                </Link>
              </li>
              <li>
                <Link href="/dashboard/seller/products/new" className="hover:text-white">
                  List a Wholesale Product
                </Link>
              </li>
              <li>
                <Link href="/dashboard/seller" className="hover:text-white">
                  Seller Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Direct Sourcing CTA Box */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div
              className="rounded-xl border border-emerald-700/40 p-4"
              style={{ backgroundColor: 'var(--bg-forest-mid)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Custom Manufacturing?
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                Post your target quantity, FOB/EXW preference, and specs to receive quotes directly
                from verified Dhaka & Chattogram factories.
              </p>
              <Link
                href="/rfq/new"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Post Open RFQ
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-emerald-800/60 pt-6 text-xs text-emerald-100/65 sm:flex-row">
          <p>© 2026 AliBangla. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/products" className="hover:text-white">
              Catalog
            </Link>
            <Link href="/admin/verifications" className="hover:text-white">
              Verification Standards
            </Link>
            <Link href="/login" className="hover:text-white">
              Account Sign In
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
