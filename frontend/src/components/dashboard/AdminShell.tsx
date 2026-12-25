'use client';

import React, { useEffect, useState } from 'react';
import { LayoutGrid, Package, ShieldCheck, Users } from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from './DashboardShell';

export function AdminShell({
  title,
  breadcrumbs,
  headerAction,
  pendingOverride,
  children,
}: {
  title: string;
  breadcrumbs: string[];
  headerAction?: React.ReactNode;
  pendingOverride?: number;
  children: React.ReactNode;
}) {
  const [pendingCount, setPendingCount] = useState(pendingOverride ?? 0);

  useEffect(() => {
    if (pendingOverride !== undefined) {
      setPendingCount(pendingOverride);
      return;
    }
    let active = true;
    fetch('/api/bff/admin/overview', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.verifications) {
          setPendingCount(Number(d.verifications.pending || 0));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pendingOverride]);

  const navItems: DashboardNavItem[] = [
    { label: 'Dashboard', href: '/admin', icon: LayoutGrid, exact: true },
    {
      label: 'Verifications Queue',
      href: '/admin/verifications',
      icon: ShieldCheck,
      badge: pendingCount,
    },
    { label: 'Users & Suppliers', href: '/admin/users', icon: Users },
    { label: 'Products Moderation', href: '/admin/products', icon: Package },
  ];

  return (
    <DashboardShell
      portalLabel="Admin Console"
      workspaceName="AliBangla HQ"
      title={title}
      breadcrumbs={['Admin', ...breadcrumbs]}
      navItems={navItems}
      notificationHref="/admin/verifications"
      notificationCount={pendingCount}
      headerAction={headerAction}
    >
      {children}
    </DashboardShell>
  );
}
