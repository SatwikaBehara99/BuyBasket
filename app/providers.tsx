"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { CartProvider } from "@/context/CartContext";
import { ShopFeaturesProvider } from "@/context/ShopFeaturesContext";
import ScrollToTop from "@/components/ScrollToTop";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <ToastProvider>
          <CartProvider>
            <ShopFeaturesProvider>
              <ScrollToTop />
              {children}
            </ShopFeaturesProvider>
          </CartProvider>
        </ToastProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
