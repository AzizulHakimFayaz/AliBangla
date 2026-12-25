'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronRight,
  ExternalLink,
  Home,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  exact?: boolean;
}

interface DashboardShellProps {
  portalLabel: string;
  workspaceName: string;
  title: string;
  breadcrumbs: string[];
  navItems: DashboardNavItem[];
  notificationHref: string;
  notificationCount?: number;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  portalLabel,
  workspaceName,
  title,
  breadcrumbs,
  navItems,
  notificationHref,
  notificationCount = 0,
  headerAction,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useMarketplace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (item: DashboardNavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const handleLogout = async () => {
    await logout();
    router.push('/');
    router.refresh();
  };

  const initials = (user?.fullName || workspaceName || 'AB')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen w-full bg-[#F4F6F9] text-slate-900">
      {/* Desktop Left Icon Rail Sidebar (matches Shopper/Metrix UI) */}
      <aside className="sticky top-0 hidden h-screen w-[78px] shrink-0 flex-col items-center justify-between border-r border-slate-200/80 bg-white py-5 lg:flex">
        <div className="flex flex-col items-center gap-6">
          {/* Brand Emblem */}
          <Link
            href="/"
            title="AliBangla Marketplace"
            className="flex h-11 w-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs transition-transform hover:scale-105"
          >
            <Image
              src="/images/alibangla-mark.png"
              alt="AliBangla"
              width={44}
              height={28}
              className="h-6 w-auto object-contain"
            />
          </Link>

          {/* Primary Nav Icons */}
          <nav className="flex flex-col items-center gap-2.5" aria-label={portalLabel}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all ${
                    active
                      ? 'text-white shadow-md shadow-emerald-900/15'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  style={active ? { backgroundColor: 'var(--brand-primary)' } : undefined}
                >
                  <Icon className="h-[19px] w-[19px]" />
                  {item.badge && item.badge > 0 ? (
                    <span
                      className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-white"
                      style={{ backgroundColor: 'var(--brand-accent-gold)' }}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ) : null}
                  {/* Hover Tooltip */}
                  <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Actions */}
        <div className="flex flex-col items-center gap-2.5">
          <Link
            href="/"
            title="View Live Marketplace"
            aria-label="View Live Marketplace"
            className="group relative flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
          >
            <ExternalLink className="h-[18px] w-[18px]" />
            <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              View Marketplace
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="group relative flex h-10 w-10 items-center justify-center rounded-xl text-rose-500 transition-colors hover:bg-rose-50"
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              Sign Out
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col justify-between bg-white p-5 shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <Link
                  href="/"
                  className="flex items-center gap-2.5"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span className="flex h-9 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white p-1">
                    <Image
                      src="/images/alibangla-mark.png"
                      alt="AliBangla"
                      width={38}
                      height={24}
                      className="h-5 w-auto object-contain"
                    />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-[#0F172A]">
                      Ali<span className="text-[#047857]">Bangla</span>
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">{portalLabel}</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? 'text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                      style={active ? { backgroundColor: 'var(--brand-primary)' } : undefined}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4.5 w-4.5" />
                        {item.label}
                      </span>
                      {item.badge && item.badge > 0 ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                <ExternalLink className="h-4 w-4" />
                View Live Marketplace
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-7">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {headerAction}

              <div className="hidden sm:flex items-center gap-2 rounded-xl bg-emerald-50/90 px-3 py-1.5 text-xs font-semibold text-emerald-900 border border-emerald-100">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="max-w-[170px] truncate">{workspaceName}</span>
              </div>

              <Link
                href={notificationHref}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100/80 text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </Link>

              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: 'var(--brand-primary)' }}
                title={user?.fullName || workspaceName}
              >
                {initials}
              </div>
            </div>
          </div>

          {/* Breadcrumb Sub-Strip (matches screenshot's subtle home / path bar) */}
          <div className="flex items-center gap-1.5 border-t border-slate-100 px-4 py-1.5 text-xs text-slate-400 sm:px-6 lg:px-7">
            <Link href="/" className="hover:text-emerald-700 transition-colors" aria-label="Home">
              <Home className="h-3.5 w-3.5 text-emerald-700" />
            </Link>
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={`${crumb}-${idx}`}>
                <ChevronRight className="h-3 w-3 text-slate-300" />
                <span
                  className={
                    idx === breadcrumbs.length - 1
                      ? 'font-medium text-slate-700'
                      : 'text-slate-400'
                  }
                >
                  {crumb}
                </span>
              </React.Fragment>
            ))}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
