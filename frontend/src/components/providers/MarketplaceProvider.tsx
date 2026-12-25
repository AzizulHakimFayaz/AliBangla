'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { CatalogProduct, RfqDraftItem } from '@/lib/types';

interface MarketplaceContextValue {
  savedIds: string[];
  toggleSaved: (productId: string) => void;
  isSaved: (productId: string) => boolean;
  rfqs: RfqDraftItem[];
  addRfq: (item: Omit<RfqDraftItem, 'id' | 'createdAt' | 'status'>) => void;
  importedSellerProducts: CatalogProduct[];
  addImportedSellerProducts: (items: CatalogProduct[]) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const INITIAL_RFQS: RfqDraftItem[] = [
  {
    id: 'rfq-demo-1',
    productId: 'prod-1',
    productTitle: 'Full-Grain Vegetable-Tanned Leather Weekender Duffel',
    supplierName: 'Bengal Hide & Craft Workshop',
    targetQty: 150,
    priceBasis: 'FOB',
    destinationZip: '10013',
    requirements: 'Debossed brand logo on front leather patch + custom cotton dust bag.',
    createdAt: '2026-12-23',
    status: 'quoted',
  },
];

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [savedIds, setSavedIds] = useState<string[]>(['prod-1', 'prod-3']);
  const [rfqs, setRfqs] = useState<RfqDraftItem[]>(INITIAL_RFQS);
  const [importedSellerProducts, setImportedSellerProducts] = useState<CatalogProduct[]>([]);

  useEffect(() => {
    try {
      const storedSaved = localStorage.getItem('alibangla_saved');
      const storedRfqs = localStorage.getItem('alibangla_rfqs');
      const storedImported = localStorage.getItem('alibangla_fb_products');
      if (storedSaved) setSavedIds(JSON.parse(storedSaved));
      if (storedRfqs) setRfqs(JSON.parse(storedRfqs));
      if (storedImported) setImportedSellerProducts(JSON.parse(storedImported));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleSaved = (productId: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try {
        localStorage.setItem('alibangla_saved', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const addRfq = (item: Omit<RfqDraftItem, 'id' | 'createdAt' | 'status'>) => {
    setRfqs((prev) => {
      const next: RfqDraftItem[] = [
        {
          ...item,
          id: `rfq-${Date.now()}`,
          createdAt: new Date().toISOString().slice(0, 10),
          status: 'open',
        },
        ...prev,
      ];
      try {
        localStorage.setItem('alibangla_rfqs', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const addImportedSellerProducts = (items: CatalogProduct[]) => {
    setImportedSellerProducts((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const fresh = items.filter((i) => !existingIds.has(i.id));
      const next = [...fresh, ...prev];
      try {
        localStorage.setItem('alibangla_fb_products', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <MarketplaceContext.Provider
      value={{
        savedIds,
        toggleSaved,
        isSaved: (id) => savedIds.includes(id),
        rfqs,
        addRfq,
        importedSellerProducts,
        addImportedSellerProducts,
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
