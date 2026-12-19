"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { History } from "lucide-react";
import { useShopFeatures } from "@/context/ShopFeaturesContext";

interface RecentProduct {
  id: string;
  name: string;
  brand?: string | null;
  variants: { id: string; price: number; image?: string | null }[];
}

export default function RecentlyViewedSection() {
  const { recentlyViewedIds } = useShopFeatures();
  const [products, setProducts] = useState<RecentProduct[]>([]);

  useEffect(() => {
    if (recentlyViewedIds.length === 0) return;

    let active = true;
    fetch(`/api/products/by-ids?ids=${encodeURIComponent(recentlyViewedIds.join(","))}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setProducts(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [recentlyViewedIds]);

  const displayedProducts = recentlyViewedIds.length === 0 ? [] : products;
  if (displayedProducts.length === 0) return null;

  return (
    <section className="py-14 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <History className="text-blue-600 dark:text-blue-400" size={24} />
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
              Recently Viewed
            </h2>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            Browse More →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {displayedProducts.slice(0, 4).map((product) => {
            const v = product.variants[0];
            if (!v) return null;
            return (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:shadow-lg transition flex flex-col"
              >
                <div className="h-36 flex items-center justify-center bg-slate-50 dark:bg-slate-950 rounded-xl p-3 mb-3">
                  <Image
                    src={v.image || "/product-placeholder.svg"}
                    alt={product.name}
                    width={130}
                    height={130}
                    className="object-contain h-28 w-auto group-hover:scale-105 transition"
                  />
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                  {product.brand || "BuyBasket"}
                </p>
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-1 mt-0.5">
                  {product.name}
                </h3>
                <p className="text-lg font-bold text-slate-900 dark:text-white mt-2">
                  ₹{v.price}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
