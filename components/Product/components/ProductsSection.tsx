"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState, useTransition } from "react";
import {
  BadgePercent,
  ChevronLeft,
  ChevronRight,
  Eye,
  GitCompare,
  Heart,
  RotateCcw,
  Search,
  ShoppingCart,
  Star,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { categories } from "@/lib/categories";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { useShopFeatures } from "@/context/ShopFeaturesContext";

type Variant = {
  id: string;
  name: string;
  price: number;
  stock: number;
  image?: string | null;
};

type Product = {
  id: string;
  name: string;
  category?: string | null;
  subcategory?: string | null;
  subSubcategory?: string | null;
  brand: string | null;
  variants: Variant[];
  avgRating?: number;
  reviewCount?: number;
};

type Filters = {
  search: string;
  category: string;
  subcategory: string;
  childCategory: string;
  sort: string;
};

interface Props {
  products: Product[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  initialFilters: Filters;
}

function ProductsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 animate-pulse"
        >
          <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-xl mb-4" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4 mb-2" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2 mb-4" />
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      ))}
    </div>
  );
}

function buildProductsUrl(filters: Filters, page = 1) {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.subcategory) params.set("subcategory", filters.subcategory);
  if (filters.childCategory) params.set("childCategory", filters.childCategory);
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/products?${query}` : "/products";
}

function ProductsSectionContent({
  products,
  totalCount,
  currentPage,
  totalPages,
  pageSize,
  initialFilters,
}: Props) {
  const { status: authStatus } = useSession();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { toggleCompare, isCompared } = useShopFeatures();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [wishlistItems, setWishlistItems] = useState<string[]>([]);
  const [prevSearchProp, setPrevSearchProp] = useState(initialFilters.search);
  const [searchInput, setSearchInput] = useState(initialFilters.search);
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>(
    {}
  );

  if (initialFilters.search !== prevSearchProp) {
    setPrevSearchProp(initialFilters.search);
    setSearchInput(initialFilters.search);
  }

  useEffect(() => {
    if (authStatus !== "authenticated") {
      return;
    }

    let active = true;
    fetch("/api/wishlist")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setWishlistItems(
            data
              .map((item: { variant?: { id?: string } }) => item.variant?.id)
              .filter(Boolean) as string[]
          );
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [authStatus]);

  useEffect(() => {
    if (searchInput === initialFilters.search) return;
    const timer = setTimeout(() => {
      startTransition(() => {
        router.push(
          buildProductsUrl({ ...initialFilters, search: searchInput }, 1),
          { scroll: false }
        );
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, initialFilters, router]);

  const navigateFilters = (next: Partial<Filters>, page = 1) => {
    const merged: Filters = { ...initialFilters, ...next };
    startTransition(() => {
      router.push(buildProductsUrl(merged, page), { scroll: false });
    });
  };

  const activeWishlistItems = authStatus === "authenticated" ? wishlistItems : [];
  const currentCategory = categories.find(
    (c) => c.name === initialFilters.category
  );
  const currentSubcategory = currentCategory?.sub.find(
    (s) => s.name === initialFilters.subcategory
  );

  const handleAdd = (product: Product, variant: Variant) => {
    if (variant.stock <= 0) {
      showToast("This item is currently out of stock", "error");
      return;
    }

    addToCart({
      variantId: variant.id,
      productId: product.id,
      name: product.name,
      variant: variant.name,
      quantity: 1,
      price: variant.price,
      mrp: Math.round(variant.price * 1.15),
      stock: variant.stock,
      rating: product.avgRating ?? 4.5,
      image:
        variant.image ||
        product.variants.find((v) => v.image)?.image ||
        "/product-placeholder.svg",
    });

    showToast(`${product.name} added to cart`, "success");
  };

  const toggleWishlist = async (variantId: string, isWishlisted: boolean) => {
    try {
      const res = await fetch("/api/wishlist", {
        method: isWishlisted ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId }),
      });

      if (res.status === 401) {
        showToast("Please login to save items to your wishlist", "info");
        return;
      }

      if (!res.ok) {
        showToast("Could not update wishlist", "error");
        return;
      }

      if (isWishlisted) {
        setWishlistItems((prev) => prev.filter((id) => id !== variantId));
        showToast("Removed from wishlist", "info");
      } else {
        setWishlistItems((prev) => [...prev, variantId]);
        showToast("Saved to wishlist", "success");
      }
    } catch {
      showToast("Wishlist update failed", "error");
    }
  };

  const handleCompare = (productId: string) => {
    const result = toggleCompare(productId);
    if (result.limitReached) {
      showToast("You can compare up to 4 products at once", "error");
      return;
    }
    showToast(
      result.added ? "Added to comparison list" : "Removed from comparison list",
      result.added ? "success" : "info"
    );
  };

  const resetFilters = () => {
    setSearchInput("");
    startTransition(() => {
      router.push("/products", { scroll: false });
    });
  };

  const hasActiveFilters = Boolean(
    initialFilters.search ||
      initialFilters.category ||
      initialFilters.subcategory ||
      initialFilters.childCategory ||
      (initialFilters.sort && initialFilters.sort !== "newest")
  );

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalCount);

  return (
    <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300 tabular-nums">
            Showing {rangeStart}–{rangeEnd} of{" "}
            <span className="font-semibold text-slate-900 dark:text-white">
              {totalCount.toLocaleString("en-IN")}
            </span>{" "}
            products
          </p>

          <div className="flex items-center gap-3">
            {isPending && (
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Updating catalog...
              </span>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                <RotateCcw size={14} />
                Reset Filters
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              aria-label="Search products"
              placeholder="Search by name, brand, or category..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={initialFilters.category}
            onChange={(e) =>
              navigateFilters({
                category: e.target.value,
                subcategory: "",
                childCategory: "",
              })
            }
            className="border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subcategory"
            value={initialFilters.subcategory}
            onChange={(e) =>
              navigateFilters({
                subcategory: e.target.value,
                childCategory: "",
              })
            }
            disabled={!currentCategory}
            className="border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm disabled:opacity-50 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Subcategories</option>
            {currentCategory?.sub.map((sub) => (
              <option key={sub.id} value={sub.name}>
                {sub.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort products"
            value={initialFilters.sort}
            onChange={(e) => navigateFilters({ sort: e.target.value })}
            className="border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="newest">Sort: Newest</option>
            <option value="priceLow">Price: Low → High</option>
            <option value="priceHigh">Price: High → Low</option>
            <option value="name">Name: A–Z</option>
          </select>
        </div>

        {currentSubcategory && (
          <div className="mt-3">
            <select
              aria-label="Filter by product type"
              value={initialFilters.childCategory}
              onChange={(e) =>
                navigateFilters({ childCategory: e.target.value })
              }
              className="border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm w-full sm:w-72 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              {currentSubcategory.sub.map((child) => (
                <option key={child} value={child}>
                  {child}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Product Grid */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 transition-opacity duration-200 ${
          isPending ? "opacity-60" : "opacity-100"
        }`}
      >
        {products.map((product) => {
          const currentVariant =
            product.variants.find((v) => v.id === selectedVariant[product.id]) ||
            product.variants[0];

          if (!currentVariant) return null;

          const isWishlisted = activeWishlistItems.includes(currentVariant.id);
          const compared = isCompared(product.id);
          const productImage =
            currentVariant.image ||
            product.variants.find((v) => v.image)?.image ||
            "/product-placeholder.svg";

          const mrp = Math.round(currentVariant.price * 1.15);
          const discount =
            mrp > currentVariant.price
              ? Math.round(((mrp - currentVariant.price) / mrp) * 100)
              : 0;

          return (
            <div
              key={product.id}
              className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
            >
              {/* Floating Action Icons */}
              <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => toggleWishlist(currentVariant.id, isWishlisted)}
                  aria-label="Toggle wishlist"
                  className="h-9 w-9 rounded-full bg-white/95 dark:bg-slate-800/95 shadow-xs flex items-center justify-center border border-slate-200 dark:border-slate-700 hover:scale-105 transition"
                >
                  <Heart
                    size={16}
                    className={
                      isWishlisted
                        ? "text-red-500 fill-red-500"
                        : "text-slate-500 dark:text-slate-300"
                    }
                  />
                </button>
                <button
                  type="button"
                  onClick={() => handleCompare(product.id)}
                  aria-label="Compare product"
                  title="Compare product"
                  className={`h-9 w-9 rounded-full shadow-xs flex items-center justify-center border transition ${
                    compared
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white/95 dark:bg-slate-800/95 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500"
                  }`}
                >
                  <GitCompare size={15} />
                </button>
              </div>

              {discount > 0 && (
                <div className="absolute top-3 left-3 z-20 bg-emerald-600 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                  <BadgePercent size={12} />
                  {discount}% OFF
                </div>
              )}

              {product.brand && (
                <div className="absolute left-3 top-11 z-20 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 text-[11px] font-medium px-2.5 py-0.5">
                  {product.brand}
                </div>
              )}

              <Link
                href={`/products/${product.id}`}
                className="relative bg-slate-50 dark:bg-slate-950/80 h-52 flex items-center justify-center p-5 overflow-hidden"
              >
                <Image
                  src={productImage}
                  alt={product.name}
                  width={200}
                  height={200}
                  sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 240px"
                  className="object-contain h-40 w-auto transition-transform duration-300 group-hover:scale-105"
                />
                {currentVariant.stock === 0 && (
                  <div className="absolute bottom-3 left-3 bg-red-600 text-white px-2.5 py-1 rounded-full text-[11px] font-semibold">
                    Out of Stock
                  </div>
                )}
              </Link>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  {product.category && (
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {product.category}
                    </p>
                  )}
                  <Link href={`/products/${product.id}`}>
                    <h3 className="mt-1 font-semibold text-sm sm:text-base text-slate-900 dark:text-white line-clamp-2 min-h-[2.75rem] hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                      {product.name}
                    </h3>
                  </Link>

                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      <Star
                        size={12}
                        className="fill-amber-400 text-amber-400"
                      />
                      {product.avgRating ?? 4.5}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ({product.reviewCount || 0} reviews)
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                      ₹{currentVariant.price.toLocaleString("en-IN")}
                    </span>
                    {mrp > currentVariant.price && (
                      <span className="line-through text-slate-400 text-xs tabular-nums">
                        ₹{mrp.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>

                  <p className="text-emerald-600 dark:text-emerald-400 text-xs font-medium mt-1">
                    {currentVariant.price >= 499
                      ? "Free Delivery"
                      : "Free Delivery on ₹499+"}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <select
                    aria-label={`Select variant for ${product.name}`}
                    value={currentVariant.id}
                    onChange={(e) =>
                      setSelectedVariant((prev) => ({
                        ...prev,
                        [product.id]: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white px-3 py-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {product.variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.name} — ₹{variant.price.toLocaleString("en-IN")}
                      </option>
                    ))}
                  </select>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={currentVariant.stock === 0}
                      onClick={() => handleAdd(product, currentVariant)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-xl py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ShoppingCart size={15} />
                      {currentVariant.stock === 0 ? "Out of Stock" : "Add to Cart"}
                    </button>

                    <Link
                      href={`/products/${product.id}`}
                      aria-label={`View ${product.name}`}
                      className="px-3 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <Eye size={16} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {products.length === 0 && (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 mt-6">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            No Products Found
          </h2>
          <p className="mt-2 text-slate-500 dark:text-slate-400 text-sm">
            Try adjusting your search keywords or clearing active category
            filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold"
          >
            Show All Products
          </button>
        </div>
      )}

      {/* Server Pagination Controls */}
      {totalPages > 1 && (
        <nav
          aria-label="Product catalog pagination"
          className="mt-10 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            disabled={currentPage <= 1 || isPending}
            onClick={() => navigateFilters({}, currentPage - 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
            Prev
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1)
            .filter(
              (page) =>
                page === 1 ||
                page === totalPages ||
                Math.abs(page - currentPage) <= 1
            )
            .map((page, index, visible) => {
              const prev = visible[index - 1];
              const showEllipsis = prev && page - prev > 1;
              return (
                <span key={page} className="inline-flex items-center gap-2">
                  {showEllipsis && (
                    <span className="px-1 text-slate-400">…</span>
                  )}
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => navigateFilters({}, page)}
                    aria-current={page === currentPage ? "page" : undefined}
                    className={`min-w-9 h-9 px-3 rounded-xl text-sm font-semibold transition-colors ${
                      page === currentPage
                        ? "bg-blue-600 text-white shadow-xs"
                        : "border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {page}
                  </button>
                </span>
              );
            })}

          <button
            type="button"
            disabled={currentPage >= totalPages || isPending}
            onClick={() => navigateFilters({}, currentPage + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}

export default function ProductsSection(props: Props) {
  return (
    <Suspense fallback={<ProductsSkeleton />}>
      <ProductsSectionContent {...props} />
    </Suspense>
  );
}
