"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

interface ShopFeaturesContextType {
  recentlyViewedIds: string[];
  compareIds: string[];
  trackViewed: (productId: string) => void;
  toggleCompare: (productId: string) => { added: boolean; limitReached?: boolean };
  removeCompare: (productId: string) => void;
  clearCompare: () => void;
  isCompared: (productId: string) => boolean;
}

const ShopFeaturesContext = createContext<ShopFeaturesContextType | null>(null);

const RECENT_KEY = "buybasket_recently_viewed";
const COMPARE_KEY = "buybasket_compare_ids";

export function ShopFeaturesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const r = localStorage.getItem(RECENT_KEY);
        if (r) setRecentlyViewedIds(JSON.parse(r));
        const c = localStorage.getItem(COMPARE_KEY);
        if (c) setCompareIds(JSON.parse(c));
      } catch {
        // ignore storage parse issues
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const trackViewed = useCallback((productId: string) => {
    if (!productId) return;
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleCompare = useCallback(
    (productId: string): { added: boolean; limitReached?: boolean } => {
      if (compareIds.includes(productId)) {
        const next = compareIds.filter((id) => id !== productId);
        setCompareIds(next);
        localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
        return { added: false };
      }
      if (compareIds.length >= 4) {
        return { added: false, limitReached: true };
      }
      const next = [...compareIds, productId];
      setCompareIds(next);
      localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
      return { added: true };
    },
    [compareIds]
  );

  const removeCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== productId);
      localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    localStorage.removeItem(COMPARE_KEY);
  }, []);

  const isCompared = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds]
  );

  return (
    <ShopFeaturesContext.Provider
      value={{
        recentlyViewedIds,
        compareIds,
        trackViewed,
        toggleCompare,
        removeCompare,
        clearCompare,
        isCompared,
      }}
    >
      {children}
    </ShopFeaturesContext.Provider>
  );
}

export function useShopFeatures() {
  const ctx = useContext(ShopFeaturesContext);
  if (!ctx) {
    throw new Error("useShopFeatures must be used within ShopFeaturesProvider");
  }
  return ctx;
}
