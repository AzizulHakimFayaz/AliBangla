'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export interface AuthUser {
  id: string;
  email: string;
  role: 'buyer' | 'seller' | 'admin';
  fullName: string;
  companyName: string | null;
  country: string;
  emailVerified: boolean;
}

export interface SellerProfileState {
  id: string;
  businessName: string;
  slug: string;
  supplierType: string;
  city: string;
  phoneNumber: string | null;
  whatsappNumber: string | null;
  showContactPublicly: number;
  monthlyCapacity: string | null;
  verificationCode: string;
  verificationLevel: number;
  isPublished: number;
}

interface MarketplaceContextValue {
  user: AuthUser | null;
  sellerProfile: SellerProfileState | null;
  authLoading: boolean;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  savedIds: string[];
  rfqCount: number;
  refreshCounts: () => Promise<void>;
  toggleSaved: (productId: string) => Promise<void>;
  isSaved: (productId: string) => boolean;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const userRef = useRef<AuthUser | null>(null);
  const [sellerProfile, setSellerProfile] = useState<SellerProfileState | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [rfqCount, setRfqCount] = useState(0);

  const refreshCounts = useCallback(async (activeUser?: AuthUser | null) => {
    const u = activeUser !== undefined ? activeUser : userRef.current;
    if (!u) {
      setSavedIds([]);
      setRfqCount(0);
      return;
    }
    try {
      if (u.role === 'buyer') {
        const [savedRes, rfqRes] = await Promise.all([
          fetch('/api/bff/saved-products', { cache: 'no-store' }),
          fetch('/api/bff/rfqs', { cache: 'no-store' }),
        ]);
        if (savedRes.ok) {
          const s = await savedRes.json();
          setSavedIds(Array.isArray(s.savedIds) ? s.savedIds : []);
        }
        if (rfqRes.ok) {
          const r = await rfqRes.json();
          setRfqCount(Array.isArray(r.rfqs) ? r.rfqs.length : 0);
        }
      } else if (u.role === 'seller') {
        setSavedIds([]);
        const rfqRes = await fetch('/api/bff/rfqs', { cache: 'no-store' });
        if (rfqRes.ok) {
          const r = await rfqRes.json();
          setRfqCount(Array.isArray(r.rfqs) ? r.rfqs.length : 0);
        }
      }
    } catch {
      // Ignore network errors
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json().catch(() => ({ user: null, sellerProfile: null }));
      const nextUser: AuthUser | null = data.user ?? null;
      userRef.current = nextUser;
      setUser(nextUser);
      setSellerProfile(data.sellerProfile ?? null);
      await refreshCounts(nextUser);
    } catch {
      userRef.current = null;
      setUser(null);
      setSellerProfile(null);
      setSavedIds([]);
      setRfqCount(0);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshCounts]);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      userRef.current = null;
      setUser(null);
      setSellerProfile(null);
      setSavedIds([]);
      setRfqCount(0);
    }
  };

  const toggleSaved = async (productId: string) => {
    if (!user || user.role !== 'buyer') {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    const already = savedIds.includes(productId);
    setSavedIds((prev) =>
      already ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    try {
      const res = await fetch(`/api/bff/saved-products/${productId}`, {
        method: already ? 'DELETE' : 'POST',
      });
      if (!res.ok) {
        // Revert on server failure
        setSavedIds((prev) =>
          already ? [...prev, productId] : prev.filter((id) => id !== productId)
        );
      }
    } catch {
      setSavedIds((prev) =>
        already ? [...prev, productId] : prev.filter((id) => id !== productId)
      );
    }
  };

  return (
    <MarketplaceContext.Provider
      value={{
        user,
        sellerProfile,
        authLoading,
        refreshAuth,
        logout,
        savedIds,
        rfqCount,
        refreshCounts: () => refreshCounts(),
        toggleSaved,
        isSaved: (id) => savedIds.includes(id),
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
