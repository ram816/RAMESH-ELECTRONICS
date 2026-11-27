"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  getTranslations,
  isSupportedLanguage,
  type TranslationDictionary,
} from "@/lib/i18n/translations";
import type { Product, SupportedLanguage } from "@/lib/types";

export interface CartEntry {
  product: Product;
  quantity: number;
}

interface AppContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationDictionary;
  cart: CartEntry[];
  cartCount: number;
  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  prefersReducedMotion: boolean;
  dataSaverEnabled: boolean;
  appMode: "sandbox" | "production";
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_STORAGE_KEY = "reha_lang_v1";
const CART_STORAGE_KEY = "reha_cart_v1";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>("en-IN");
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [dataSaverEnabled, setDataSaverEnabled] = useState(false);
  const appMode =
    process.env.NEXT_PUBLIC_APP_MODE === "production" ? "production" : "sandbox";

  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (isSupportedLanguage(savedLang)) {
        setLanguageState(savedLang);
        document.documentElement.lang = savedLang;
      }
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartEntry[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore storage errors in private browsing
    }

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      setPrefersReducedMotion(mq.matches);
      const listener = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
      mq.addEventListener?.("change", listener);
      return () => mq.removeEventListener?.("change", listener);
    }
  }, []);

  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) {
      setDataSaverEnabled(true);
    }
  }, []);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang);
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, []);

  const persistCart = useCallback((next: CartEntry[]) => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const addToCart = useCallback(
    (product: Product, qty = 1) => {
      if (product.stock_qty <= 0) return;
      setCart((prev) => {
        const idx = prev.findIndex((item) => item.product.id === product.id);
        let next: CartEntry[];
        if (idx >= 0) {
          const newQty = Math.min(product.stock_qty, prev[idx].quantity + qty);
          next = prev.map((item, i) => (i === idx ? { ...item, product, quantity: newQty } : item));
        } else {
          next = [...prev, { product, quantity: Math.min(product.stock_qty, qty) }];
        }
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const updateCartQty = useCallback(
    (productId: string, qty: number) => {
      setCart((prev) => {
        const next =
          qty <= 0
            ? prev.filter((item) => item.product.id !== productId)
            : prev.map((item) =>
                item.product.id === productId
                  ? { ...item, quantity: Math.min(item.product.stock_qty, Math.max(1, qty)) }
                  : item
              );
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const next = prev.filter((item) => item.product.id !== productId);
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    persistCart([]);
  }, [persistCart]);

  const t = useMemo(() => getTranslations(language), [language]);
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const value = useMemo<AppContextValue>(
    () => ({
      language,
      setLanguage,
      t,
      cart,
      cartCount,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      prefersReducedMotion,
      dataSaverEnabled,
      appMode,
    }),
    [
      language,
      setLanguage,
      t,
      cart,
      cartCount,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      prefersReducedMotion,
      dataSaverEnabled,
      appMode,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
