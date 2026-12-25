'use client';

import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  Facebook,
  LayoutGrid,
  MessageSquare,
  Package,
  ShieldCheck,
} from 'lucide-react';
import { useMarketplace } from '@/components/providers/MarketplaceProvider';
import { DashboardShell, type DashboardNavItem } from './DashboardShell';

export function SellerShell({
  title,
  breadcrumbs,
  headerAction,
  openRfqsOverride,
  unreadOverride,
  children,
}: {
  title: string;
  breadcrumbs: string[];
  headerAction?: React.ReactNode;
  openRfqsOverride?: number;
  unreadOverride?: number;
  children: React.ReactNode;
}) {
  const { sellerProfile, user } = useMarketplace();
  const [openRfqs, setOpenRfqs] = useState(openRfqsOverride ?? 0);
  const [unreadMsgs, setUnreadMsgs] = useState(unreadOverride ?? 0);

  useEffect(() => {
    if (openRfqsOverride !== undefined && unreadOverride !== undefined) {
      setOpenRfqs(openRfqsOverride);
      setUnreadMsgs(unreadOverride);
      return;
    }
    let active = true;
    fetch('/api/bff/seller/overview', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        if (openRfqsOverride === undefined && d.rfqs) setOpenRfqs(Number(d.rfqs.open || 0));
        if (unreadOverride === undefined && d.messages)
          setUnreadMsgs(Number(d.messages.unreadCount || 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [openRfqsOverride, unreadOverride]);

  const navItems: DashboardNavItem[] = [
    { label: 'Dashboard', href: '/dashboard/seller', icon: LayoutGrid, exact: true },
    { label: 'My Products', href: '/dashboard/seller/products', icon: Package },
    { label: 'RFQs & Quotes', href: '/dashboard/seller/rfqs', icon: ClipboardList, badge: openRfqs },
    {
      label: 'Buyer Inbox',
      href: '/dashboard/seller/messages',
      icon: MessageSquare,
      badge: unreadMsgs,
    },
    { label: 'Facebook Auto-Sync', href: '/dashboard/seller/facebook', icon: Facebook },
    { label: 'Factory Profile & Docs', href: '/dashboard/seller/onboarding', icon: ShieldCheck },
  ];

  const workspaceName = sellerProfile?.businessName || user?.companyName || 'My Factory';

  return (
    <DashboardShell
      portalLabel="Seller Studio"
      workspaceName={workspaceName}
      title={title}
      breadcrumbs={['Seller', ...breadcrumbs]}
      navItems={navItems}
      notificationHref="/dashboard/seller/rfqs"
      notificationCount={openRfqs + unreadMsgs}
      headerAction={headerAction}
    >
      {children}
    </DashboardShell>
  );
}
