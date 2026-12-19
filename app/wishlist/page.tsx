"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Trash2, ShoppingCart } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

interface WishlistRecord {
  id: string;
  variant: {
    id: string;
    name: string;
    price: number;
    stock: number;
    image?: string | null;
    product: {
      id: string;
      name: string;
    };
  };
}

export default function WishlistPage() {
  const { data: session, status } = useSession();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [items, setItems] = useState<WishlistRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") return;

    let active = true;
    fetch("/api/wishlist")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setItems(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status]);

  const removeItem = async (itemId: string, variantId: string) => {
    const res = await fetch("/api/wishlist", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId }),
    });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== itemId));
      showToast("Removed from wishlist", "info");
    }
  };

  const moveToCart = async (item: WishlistRecord) => {
    if (item.variant.stock <= 0) {
      showToast("This item is out of stock", "error");
      return;
    }
    addToCart({
      variantId: item.variant.id,
      productId: item.variant.product.id,
      name: item.variant.product.name,
      variant: item.variant.name,
      price: item.variant.price,
      mrp: Math.round(item.variant.price * 1.15),
      stock: item.variant.stock,
      rating: 4.5,
      quantity: 1,
      image: item.variant.image || "/product-placeholder.svg",
    });
    await removeItem(item.id, item.variant.id);
    showToast(`${item.variant.product.name} moved to cart`, "success");
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 md:px-8 py-8">
        <div className="max-w-5xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 animate-pulse">
          <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-28 bg-slate-100 dark:bg-slate-800/70 rounded-2xl" />
          <div className="h-28 bg-slate-100 dark:bg-slate-800/70 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl shadow-xl text-center border border-slate-200 dark:border-slate-800 max-w-md w-full">
          <div className="text-5xl mb-4">❤️</div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Please Sign In
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Sign in to view and manage your saved wishlist items.
          </p>
          <Link
            href="/login?callbackUrl=/wishlist"
            className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-semibold text-sm"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 md:px-8 py-8">
      <div className="max-w-5xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6 md:px-8 py-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            My Wishlist ({items.length})
          </h1>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-500 text-sm">
            Loading wishlist...
          </div>
        ) : items.length === 0 ? (
          <div className="p-14 text-center">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">
              Your wishlist is empty
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              Save your favorite products to buy them later.
            </p>
            <Link
              href="/products"
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-7 py-3 rounded-xl font-semibold text-sm"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((item) => {
              const product = item.variant.product;
              return (
                <div
                  key={item.id}
                  className="p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                >
                  <div className="flex gap-5 items-center">
                    <Link
                      href={`/products/${product.id}`}
                      className="relative w-28 h-28 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
                    >
                      <Image
                        src={item.variant.image || "/product-placeholder.svg"}
                        alt={product.name}
                        fill
                        className="object-contain p-3"
                      />
                    </Link>

                    <div>
                      <Link
                        href={`/products/${product.id}`}
                        className="text-lg font-bold text-slate-900 dark:text-white hover:text-blue-600"
                      >
                        {product.name}
                      </Link>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.variant.name}
                      </p>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                        ₹{item.variant.price}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={item.variant.stock <= 0}
                      onClick={() => moveToCart(item)}
                      className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white px-4 py-2.5 rounded-xl text-xs font-semibold"
                    >
                      <ShoppingCart size={15} />
                      {item.variant.stock <= 0 ? "Out of Stock" : "Move to Cart"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id, item.variant.id)}
                      aria-label="Remove from wishlist"
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
