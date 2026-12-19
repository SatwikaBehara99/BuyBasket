"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import type { CouponSpec } from "@/lib/pricing";

export type CartItem = {
  id: string;
  variantId: string;
  productId?: string;
  name: string;
  variant: string;
  price: number;
  mrp: number;
  stock?: number;
  rating: number;
  quantity: number;
  image?: string;
};

type AddCartItem = Omit<CartItem, "id">;

type CartContextType = {
  cart: CartItem[];
  loading: boolean;
  appliedCoupon: CouponSpec | null;
  applyCoupon: (coupon: CouponSpec) => void;
  removeCoupon: () => void;
  addToCart: (item: AddCartItem) => void;
  removeFromCart: (id: string) => void;
  increaseQty: (id: string) => void;
  decreaseQty: (id: string) => void;
  getTotal: () => number;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | null>(null);
const GUEST_CART_KEY = "guest_cart";
const COUPON_KEY = "buybasket_coupon";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponSpec | null>(null);

  const userId = (session?.user as { id?: string } | undefined)?.id;
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const isCustomer = Boolean(userId && userRole !== "admin");

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const savedCoupon = localStorage.getItem(COUPON_KEY);
        if (savedCoupon) setAppliedCoupon(JSON.parse(savedCoupon));
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (status === "loading") return;

    let active = true;

    async function loadCart() {
      setLoading(true);
      if (isCustomer) {
        try {
          const guestRaw = localStorage.getItem(GUEST_CART_KEY);
          if (guestRaw) {
            const guestItems = JSON.parse(guestRaw);
            if (Array.isArray(guestItems) && guestItems.length > 0) {
              await fetch("/api/cart", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mergeItems: guestItems }),
              });
            }
            localStorage.removeItem(GUEST_CART_KEY);
          }

          const res = await fetch("/api/cart");
          if (res.ok && active) {
            const data = await res.json();
            setCart(Array.isArray(data.items) ? data.items : []);
          }
        } catch {
          // fallback to empty
        }
      } else {
        try {
          const stored = localStorage.getItem(GUEST_CART_KEY);
          const parsed = stored ? JSON.parse(stored) : [];
          if (active) {
            setCart(
              Array.isArray(parsed)
                ? parsed.filter((item: CartItem) => Boolean(item.variantId))
                : []
            );
          }
        } catch {
          if (active) setCart([]);
        }
      }
      if (active) setLoading(false);
    }

    loadCart();
    return () => {
      active = false;
    };
  }, [status, isCustomer, userId]);

  useEffect(() => {
    if (loading || isCustomer) return;
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
  }, [cart, loading, isCustomer]);

  const applyCoupon = useCallback((coupon: CouponSpec) => {
    setAppliedCoupon(coupon);
    localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    localStorage.removeItem(COUPON_KEY);
  }, []);

  const addToCart = useCallback(
    (item: AddCartItem) => {
      const quantity = Math.max(1, Math.floor(item.quantity));
      const key = item.variantId;

      setCart((prev) => {
        const existing = prev.find((p) => p.variantId === key);
        if (existing) {
          const maxStock = item.stock ?? existing.stock ?? 99;
          return prev.map((p) =>
            p.variantId === key
              ? { ...p, quantity: Math.min(maxStock, p.quantity + quantity) }
              : p
          );
        }
        return [
          ...prev,
          {
            ...item,
            quantity,
            id: crypto.randomUUID(),
          },
        ];
      });

      if (isCustomer) {
        fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variantId: key, quantity }),
        }).catch(() => {});
      }
    },
    [isCustomer]
  );

  const removeFromCart = useCallback(
    (id: string) => {
      setCart((prev) => {
        const target = prev.find((item) => item.id === id);
        if (isCustomer && target) {
          fetch("/api/cart", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ variantId: target.variantId }),
          }).catch(() => {});
        }
        return prev.filter((item) => item.id !== id);
      });
    },
    [isCustomer]
  );

  const increaseQty = useCallback(
    (id: string) => {
      setCart((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const maxStock = item.stock ?? 99;
          if (item.quantity >= maxStock) return item;
          const nextQty = item.quantity + 1;
          if (isCustomer) {
            fetch("/api/cart", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                variantId: item.variantId,
                quantity: nextQty,
              }),
            }).catch(() => {});
          }
          return { ...item, quantity: nextQty };
        })
      );
    },
    [isCustomer]
  );

  const decreaseQty = useCallback(
    (id: string) => {
      setCart((prev) =>
        prev.map((item) => {
          if (item.id !== id || item.quantity <= 1) return item;
          const nextQty = item.quantity - 1;
          if (isCustomer) {
            fetch("/api/cart", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                variantId: item.variantId,
                quantity: nextQty,
              }),
            }).catch(() => {});
          }
          return { ...item, quantity: nextQty };
        })
      );
    },
    [isCustomer]
  );

  const getTotal = useCallback(
    () => cart.reduce((t, i) => t + i.price * i.quantity, 0),
    [cart]
  );

  const clearCart = useCallback(() => {
    localStorage.removeItem(GUEST_CART_KEY);
    localStorage.removeItem(COUPON_KEY);
    setAppliedCoupon(null);
    setCart([]);
    if (isCustomer) {
      fetch("/api/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearAll: true }),
      }).catch(() => {});
    }
  }, [isCustomer]);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        addToCart,
        removeFromCart,
        increaseQty,
        decreaseQty,
        getTotal,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("CartContext missing");
  return ctx;
};
