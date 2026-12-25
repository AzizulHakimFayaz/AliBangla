'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Building2,
  ChevronRight,
  ClipboardList,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  Truck,
  User,
  Video,
  X,
} from 'lucide-react';
import { CATEGORIES, SUPPLIER_TYPE_META } from '@/lib/catalog-data';
import type { SupplierType } from '@/lib/types';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'All Products' },
  { href: '/suppliers', label: 'Find Factories & Companies' },
  { href: '/suppliers?supplierType=direct_factory', label: 'Direct Factories' },
  { href: '/products?orderMode=ready_to_ship', label: 'Ready to Ship' },
  { href: '/products?minVerificationLevel=3', label: '60s Video Verified' },
  { href: '/rfq/new', label: 'Post Open RFQ', accent: true },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, logout, savedIds, rfqCount } = useMarketplace();
  const [searchMode, setSearchMode] = useState<'products' | 'suppliers'>('products');
  const [query, setQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const dashboardHref =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'seller'
        ? '/dashboard/seller'
        : '/dashboard/buyer';

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    const base = searchMode === 'suppliers' ? '/suppliers' : '/products';
    router.push(trimmed ? `${base}?q=${encodeURIComponent(trimmed)}` : base);
    setDrawerOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setDrawerOpen(false);
    router.push('/');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-[0_1px_0_var(--border-soft)]">
      {/* Top Dark Forest Announcement Bar */}
      <div className="w-full text-white" style={{ backgroundColor: 'var(--bg-forest-deep)' }}>
        <div className="mx-auto flex w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 xl:px-10 py-2 text-[11px] sm:text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D97706]" />
              Verified Supplier Classes: Factory · Workshop · Buying House · Exporter
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-slate-300">
              <Truck className="h-3.5 w-3.5 text-emerald-400" />
              Low Wholesale MOQs (50–500 Units)
            </span>
            <span className="hidden xl:inline-flex items-center gap-1.5 text-slate-300">
              <Video className="h-3.5 w-3.5 text-[#D97706]" />
              Raw 60-Second Workshop Videos
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-200 shrink-0">
            <span className="inline-flex items-center gap-1 font-medium">
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              USD $
            </span>
            <span className="hidden sm:inline text-slate-600">|</span>
            <span className="hidden sm:inline text-amber-300 font-medium">US B2B Portal</span>
          </div>
        </div>
      </div>

      {/* Main White Header Row */}
      <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-3">
        <div className="flex items-center justify-between gap-3 md:gap-6">
          {/* Left: Mobile Menu + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] lg:hidden hover:bg-[var(--bg-surface)]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="flex items-center gap-2.5 group">
              <Image
                src="/images/alibangla-mark.png"
                alt="AliBangla"
                width={52}
                height={32}
                priority
                className="h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-[1.03]"
              />
              <div className="leading-tight">
                <span className="block text-lg sm:text-xl font-extrabold tracking-tight text-[#0F172A]">
                  Ali<span className="text-[#047857]">Bangla</span>
                </span>
                <span className="hidden sm:block text-[10px] font-semibold tracking-wide text-[var(--text-muted)]">
                  VERIFIED B2B SOURCING
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Desktop & Tablet Search Bar with Products | Companies Switcher */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-3xl">
            <div className="flex w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] focus-within:border-[var(--brand-primary)] focus-within:bg-white transition-colors">
              <div className="flex items-center border-r border-[var(--border-subtle)] bg-white p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setSearchMode('products')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    searchMode === 'products'
                      ? 'bg-[var(--bg-sage-tint)] text-[var(--brand-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Package className="h-3.5 w-3.5" />
                  Products
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode('suppliers')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    searchMode === 'suppliers'
                      ? 'bg-[var(--bg-sage-tint)] text-[var(--brand-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  Companies
                </button>
              </div>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  searchMode === 'suppliers'
                    ? 'Search verified factories by product (e.g., leather bag, hoodie, jute, Dhaka)...'
                    : 'Search wholesale products (e.g., leather duffel, 400GSM hoodie, ceramic mug)...'
                }
                className="w-full bg-transparent px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex items-center gap-1.5 px-4 text-xs font-semibold text-white transition-opacity hover:opacity-95 shrink-0"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Search className="h-4 w-4" />
                <span className="hidden lg:inline">Search</span>
              </button>
            </div>
          </form>

          {/* Right: Live Auth Account State, Saved, RFQs */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {!authLoading && user ? (
              <>
                <Link
                  href={dashboardHref}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[var(--text-primary)] hover:border-[var(--brand-primary)] transition-colors"
                >
                  <LayoutDashboard className="h-4 w-4 text-[var(--brand-primary)] shrink-0" />
                  <div className="hidden sm:block text-left leading-tight">
                    <span className="block max-w-[120px] truncate text-xs font-bold">
                      {user.fullName}
                    </span>
                    <span className="block text-[10px] font-semibold uppercase text-[var(--brand-primary)]">
                      {user.role} Portal
                    </span>
                  </div>
                </Link>

                {user.role === 'buyer' && (
                  <Link
                    href="/dashboard/buyer"
                    className="relative flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
                    aria-label="Saved products"
                  >
                    <Heart className="h-5 w-5 text-[var(--text-secondary)]" />
                    <span className="hidden xl:inline text-xs font-semibold">Saved</span>
                    {savedIds.length > 0 && (
                      <span className="tabular-nums inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--bg-sage-tint)] px-1 text-[10px] font-bold text-[var(--brand-primary)]">
                        {savedIds.length}
                      </span>
                    )}
                  </Link>
                )}

                {user.role !== 'admin' && (
                  <Link
                    href={user.role === 'seller' ? '/dashboard/seller' : '/dashboard/buyer/rfqs'}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
                    aria-label="RFQs"
                  >
                    <div className="relative">
                      <ClipboardList className="h-5 w-5 text-[var(--text-secondary)]" />
                      {rfqCount > 0 && (
                        <span
                          className="tabular-nums absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                          style={{ backgroundColor: 'var(--brand-primary)' }}
                        >
                          {rfqCount}
                        </span>
                      )}
                    </div>
                    <span className="hidden xl:inline text-xs font-semibold">RFQs</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign Out"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden md:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
                >
                  <User className="h-5 w-5 text-[var(--text-secondary)]" />
                  <div className="hidden sm:block text-left leading-tight">
                    <span className="block text-[10px] text-[var(--text-muted)]">Account</span>
                    <span className="block text-xs font-semibold">Sign In</span>
                  </div>
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  Join Free
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search Bar with Products | Companies Toggle */}
        <form onSubmit={handleSearch} className="mt-2.5 space-y-2 md:hidden">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchMode('products')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                searchMode === 'products'
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              Search Products
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('suppliers')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                searchMode === 'suppliers'
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              Search Companies / Factories
            </button>
          </div>
          <div className="flex w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] focus-within:border-[var(--brand-primary)] focus-within:bg-white">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                searchMode === 'suppliers'
                  ? 'Find factories by product, city, or cert...'
                  : 'Search wholesale products...'
              }
              className="w-full bg-transparent px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex items-center justify-center px-3.5 text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Desktop Secondary Navigation Strip */}
      <nav
        aria-label="Main navigation"
        className="hidden lg:block border-t border-[var(--border-soft)] bg-white"
      >
        <div className="mx-auto flex w-full items-center justify-between px-4 sm:px-6 lg:px-8 xl:px-10">
          <ul className="flex items-center gap-6">
            {NAV_LINKS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : item.href === pathname;
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={`inline-block border-b-2 py-2.5 text-[13px] font-medium transition-colors ${
                      item.accent
                        ? 'border-transparent font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)]'
                        : active
                          ? 'border-[var(--brand-primary)] text-[var(--text-primary)] font-semibold'
                          : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-4 text-xs font-medium text-[var(--text-secondary)]">
            {user?.role === 'seller' && (
              <Link href="/dashboard/seller" className="font-semibold text-[var(--brand-primary)]">
                Seller Portal
              </Link>
            )}
            {user?.role === 'buyer' && (
              <Link href="/dashboard/buyer" className="font-semibold text-[var(--brand-primary)]">
                Buyer Dashboard
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link href="/admin" className="font-semibold text-[var(--brand-primary)]">
                Admin Queue
              </Link>
            )}
            {!user && (
              <Link href="/signup" className="hover:text-[var(--brand-primary)]">
                Sell Your Factory Products →
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-[86%] max-w-xs flex-col bg-white shadow-2xl">
            <div
              className="flex items-center justify-between px-4 py-3.5 text-white"
              style={{ backgroundColor: 'var(--bg-forest-deep)' }}
            >
              <span className="flex items-center gap-2 text-base font-bold">
                <span className="flex h-7 w-9 items-center justify-center rounded-lg bg-white p-1">
                  <Image
                    src="/images/alibangla-mark.png"
                    alt="AliBangla"
                    width={32}
                    height={20}
                    className="h-4.5 w-auto object-contain"
                  />
                </span>
                AliBangla
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {user && (
                <div className="rounded-xl bg-[var(--bg-sage-tint)] p-3 text-xs">
                  <p className="font-bold text-[var(--text-primary)]">{user.fullName}</p>
                  <p className="text-[var(--text-secondary)]">{user.email}</p>
                  <Link
                    href={dashboardHref}
                    onClick={() => setDrawerOpen(false)}
                    className="mt-2 inline-block font-semibold text-[var(--brand-primary)] underline"
                  >
                    Open {user.role.toUpperCase()} Dashboard →
                  </Link>
                </div>
              )}

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--text-muted)]">
                  Find Companies by Seller Class
                </p>
                <ul className="space-y-1">
                  {(Object.keys(SUPPLIER_TYPE_META) as SupplierType[]).map((st) => (
                    <li key={st}>
                      <Link
                        href={`/suppliers?supplierType=${st}`}
                        onClick={() => setDrawerOpen(false)}
                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-sage-tint)]"
                      >
                        <span>{SUPPLIER_TYPE_META[st].shortLabel}</span>
                        <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/suppliers"
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-semibold text-[var(--brand-primary)] hover:bg-[var(--bg-sage-tint)]"
                    >
                      <span>All Verified Companies</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-[var(--border-soft)] pt-4">
                <p className="mb-2 text-xs font-semibold text-[var(--text-muted)]">
                  Product Categories
                </p>
                <ul className="space-y-1">
                  {CATEGORIES.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/products?category=${cat.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
                      >
                        <span>{cat.name}</span>
                        <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="border-t border-[var(--border-soft)] p-4 flex gap-2">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-lg border border-red-200 bg-red-50 py-2 text-center text-sm font-semibold text-red-700"
                >
                  Sign Out
                </button>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setDrawerOpen(false)}
                    className="flex-1 rounded-lg border border-[var(--border-subtle)] py-2 text-center text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setDrawerOpen(false)}
                    className="flex-1 rounded-lg py-2 text-center text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    Join Free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
