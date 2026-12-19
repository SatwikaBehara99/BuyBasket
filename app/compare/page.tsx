"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { GitCompare, Trash2, ShoppingCart, ArrowLeft } from "lucide-react";
import { useShopFeatures } from "@/context/ShopFeaturesContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

interface CompareProduct {
  id: string;
  name: string;
  brand?: string | null;
  category?: string | null;
  subcategory?: string | null;
  description?: string | null;
  variants: {
    id: string;
    name: string;
    price: number;
    stock: number;
    image?: string | null;
    color?: string | null;
    size?: string | null;
  }[];
}

export default function ComparePage() {
  const { compareIds, removeCompare, clearCompare } = useShopFeatures();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [products, setProducts] = useState<CompareProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (compareIds.length === 0) return;

    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return fetch(
          `/api/products/by-ids?ids=${encodeURIComponent(compareIds.join(","))}`
        );
      })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setProducts(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [compareIds]);

  const displayedProducts = compareIds.length === 0 ? [] : products;
  const effectiveLoading = compareIds.length === 0 ? false : loading;

  const handleAdd = (p: CompareProduct) => {
    const v = p.variants[0];
    if (!v || v.stock <= 0) {
      showToast("Product is out of stock", "error");
      return;
    }
    addToCart({
      variantId: v.id,
      productId: p.id,
      name: p.name,
      variant: v.name,
      price: v.price,
      mrp: Math.round(v.price * 1.15),
      stock: v.stock,
      rating: 4.5,
      quantity: 1,
      image: v.image || "/product-placeholder.svg",
    });
    showToast(`${p.name} added to cart`, "success");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline mb-2"
            >
              <ArrowLeft size={15} /> Back to Products
            </Link>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <GitCompare className="text-indigo-600" />
              Compare Products ({displayedProducts.length}/4)
            </h1>
          </div>

          {displayedProducts.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Clear All
            </button>
          )}
        </div>

        {effectiveLoading ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800">
            Loading comparison...
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800 max-w-lg mx-auto">
            <GitCompare size={44} className="mx-auto text-indigo-500 mb-4" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              No Products Selected
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
              Click the compare icon on any product card or detail page to
              compare up to 4 products side by side.
            </p>
            <Link
              href="/products"
              className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl text-sm font-semibold"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="p-5 w-44 text-sm font-semibold text-slate-500 dark:text-slate-400">
                    Specification
                  </th>
                  {displayedProducts.map((p) => (
                    <th key={p.id} className="p-5 align-top">
                      <div className="flex justify-between items-start gap-2">
                        <Link
                          href={`/products/${p.id}`}
                          className="font-bold text-base text-slate-900 dark:text-white hover:text-blue-600"
                        >
                          {p.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeCompare(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="text-slate-400 hover:text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <tr>
                  <td className="p-5 font-medium text-slate-500 dark:text-slate-400">
                    Preview
                  </td>
                  {displayedProducts.map((p) => (
                    <td key={p.id} className="p-5">
                      <div className="h-32 w-32 bg-slate-50 dark:bg-slate-950 rounded-xl flex items-center justify-center p-2">
                        <Image
                          src={
                            p.variants[0]?.image || "/product-placeholder.svg"
                          }
                          alt={p.name}
                          width={110}
                          height={110}
                          className="object-contain max-h-28 w-auto"
                        />
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-medium text-slate-500 dark:text-slate-400">
                    Price
                  </td>
                  {displayedProducts.map((p) => (
                    <td
                      key={p.id}
                      className="p-5 font-bold text-xl text-blue-600 dark:text-blue-400"
                    >
                      ₹{p.variants[0]?.price ?? 0}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-medium text-slate-500 dark:text-slate-400">
                    Brand
                  </td>
                  {displayedProducts.map((p) => (
                    <td key={p.id} className="p-5 text-slate-800 dark:text-slate-200">
                      {p.brand || "BuyBasket"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-medium text-slate-500 dark:text-slate-400">
                    Category
                  </td>
                  {displayedProducts.map((p) => (
                    <td key={p.id} className="p-5 text-slate-800 dark:text-slate-200">
                      {[p.category, p.subcategory].filter(Boolean).join(" / ") ||
                        "-"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-medium text-slate-500 dark:text-slate-400">
                    Availability
                  </td>
                  {displayedProducts.map((p) => {
                    const st = p.variants[0]?.stock ?? 0;
                    return (
                      <td key={p.id} className="p-5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            st > 0
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                          }`}
                        >
                          {st > 0 ? `In Stock (${st})` : "Out of Stock"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-5 font-medium text-slate-500 dark:text-slate-400">
                    Variants
                  </td>
                  {displayedProducts.map((p) => (
                    <td key={p.id} className="p-5 text-slate-700 dark:text-slate-300">
                      {p.variants.map((v) => v.name).join(", ")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-medium text-slate-500 dark:text-slate-400">
                    Action
                  </td>
                  {displayedProducts.map((p) => (
                    <td key={p.id} className="p-5">
                      <button
                        type="button"
                        disabled={(p.variants[0]?.stock ?? 0) <= 0}
                        onClick={() => handleAdd(p)}
                        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white px-4 py-2 rounded-xl text-xs font-semibold"
                      >
                        <ShoppingCart size={14} />
                        Add to Cart
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
