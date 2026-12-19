"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Heart,
  Star,
  ShieldCheck,
  Truck,
  BadgeCheck,
  ChevronRight,
  Share2,
  GitCompare,
  MessageSquarePlus,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { useShopFeatures } from "@/context/ShopFeaturesContext";
import RecentlyViewedSection from "@/components/home/RecentlyViewedSection";

interface Variant {
  id: string;
  name: string;
  price: number;
  stock: number;
  image?: string | null;
  color?: string | null;
  size?: string | null;
}

interface ProductData {
  id: string;
  name: string;
  description: string | null;
  category?: string | null;
  brand?: string | null;
  variants: Variant[];
}

interface ReviewItem {
  id: string;
  userName: string;
  rating: number;
  title?: string | null;
  comment: string;
  createdAt: string;
  verifiedPurchase?: boolean;
}

export default function ProductClient({
  product,
  relatedProducts,
  initialReviews = [],
  initialAvgRating = 4.5,
  initialReviewCount = 0,
}: {
  product: ProductData;
  relatedProducts: ProductData[];
  initialReviews?: ReviewItem[];
  initialAvgRating?: number;
  initialReviewCount?: number;
}) {
  const { data: session, status: authStatus } = useSession();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { trackViewed, toggleCompare, isCompared } = useShopFeatures();

  const [selected, setSelected] = useState<Variant | undefined>(
    product.variants[0]
  );
  const [liked, setLiked] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [avgRating, setAvgRating] = useState<number>(initialAvgRating);
  const [reviewCount, setReviewCount] = useState<number>(initialReviewCount);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    trackViewed(product.id);
  }, [product.id, trackViewed]);

  useEffect(() => {
    if (authStatus !== "authenticated" || !selected?.id) {
      return;
    }
    let active = true;
    fetch("/api/wishlist")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setLiked(
            data.some(
              (item: { variant?: { id?: string } }) =>
                item.variant?.id === selected.id
            )
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authStatus, selected?.id]);

  const isLiked = authStatus === "authenticated" && liked;

  const stock = selected?.stock || 0;
  const price = selected?.price || 0;
  const mrp = Math.round(price * 1.15);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const compared = isCompared(product.id);

  const handleCart = () => {
    if (!selected) return;
    if (stock <= 0) {
      showToast("This variant is out of stock", "error");
      return;
    }

    addToCart({
      variantId: selected.id,
      productId: product.id,
      name: product.name,
      variant: selected.name,
      quantity,
      price: selected.price,
      mrp,
      stock: selected.stock,
      rating: avgRating,
      image: selected.image || "/product-placeholder.svg",
    });

    showToast(`Added ${quantity} × ${product.name} to cart`, "success");
  };

  const handleWishlist = async () => {
    if (!selected) return;
    const currentlyLiked = isLiked;
    try {
      const res = await fetch("/api/wishlist", {
        method: currentlyLiked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: selected.id }),
      });

      if (res.status === 401) {
        showToast("Please login first to save to wishlist", "info");
        return;
      }

      if (!res.ok) {
        showToast("Could not update wishlist", "error");
        return;
      }

      setLiked(!currentlyLiked);
      showToast(
        currentlyLiked ? "Removed from wishlist" : "Added to wishlist",
        currentlyLiked ? "info" : "success"
      );
    } catch {
      showToast("Something went wrong", "error");
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} on BuyBasket`,
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url);
    showToast("Product link copied to clipboard", "success");
  };

  const handleCompare = () => {
    const res = toggleCompare(product.id);
    if (res.limitReached) {
      showToast("You can compare up to 4 products at once", "error");
      return;
    }
    showToast(
      res.added ? "Added to product comparison" : "Removed from comparison",
      res.added ? "success" : "info"
    );
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      showToast("Please login to submit a review", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not submit review", "error");
        return;
      }
      const nextReviews = [data, ...reviews];
      setReviews(nextReviews);
      setReviewCount(nextReviews.length);
      setAvgRating(
        Number(
          (
            nextReviews.reduce((s, r) => s + r.rating, 0) / nextReviews.length
          ).toFixed(1)
        )
      );
      setReviewTitle("");
      setReviewComment("");
      setReviewRating(5);
      showToast("Thank you! Your review has been published.", "success");
    } catch {
      showToast("Failed to post review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Breadcrumbs */}
        <div className="mb-8 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 flex-wrap">
          <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400">
            Home
          </Link>
          <ChevronRight size={16} />
          <Link
            href="/products"
            className="hover:text-blue-600 dark:hover:text-blue-400"
          >
            Products
          </Link>
          {product.category && (
            <>
              <ChevronRight size={16} />
              <Link
                href={`/products?category=${encodeURIComponent(product.category)}`}
                className="hover:text-blue-600 dark:hover:text-blue-400"
              >
                {product.category}
              </Link>
            </>
          )}
          <ChevronRight size={16} />
          <span className="font-semibold text-slate-900 dark:text-white">
            {product.name}
          </span>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Left Image Card */}
          <div className="lg:sticky lg:top-24">
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="p-8 flex justify-center items-center bg-slate-50 dark:bg-slate-950">
                <Image
                  src={selected?.image || "/product-placeholder.svg"}
                  alt={product.name}
                  width={480}
                  height={480}
                  priority
                  sizes="(max-width: 1024px) 90vw, 420px"
                  className="object-contain w-full max-w-[380px] max-h-[380px] hover:scale-105 transition duration-500"
                />
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 p-5 flex flex-wrap gap-3">
                <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-medium">
                  <ShieldCheck size={15} />
                  Verified Quality
                </div>
                <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-3.5 py-1.5 rounded-full text-xs font-medium">
                  <Truck size={15} />
                  Free Delivery on ₹499+
                </div>
                <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 px-3.5 py-1.5 rounded-full text-xs font-medium">
                  <BadgeCheck size={15} />
                  Easy Returns
                </div>
              </div>
            </div>
          </div>

          {/* Right Product Info */}
          <div>
            <p className="text-blue-600 dark:text-blue-400 font-semibold tracking-wide uppercase text-sm">
              {product.brand || "BuyBasket"}
            </p>

            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mt-2 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mt-4 flex-wrap">
              <div className="flex items-center gap-1 bg-emerald-600 text-white px-3 py-1 rounded-lg text-sm font-semibold">
                <Star size={14} fill="white" />
                {avgRating}
              </div>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                {reviewCount > 0
                  ? `${reviewCount} customer review${reviewCount > 1 ? "s" : ""}`
                  : "Demo rating (be the first to review)"}
              </p>
            </div>

            <p className="text-slate-600 dark:text-slate-300 leading-7 mt-5 text-base">
              {product.description ||
                "Quality product curated for everyday shopping on BuyBasket."}
            </p>

            <div className="mt-6">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
                  ₹{price.toLocaleString("en-IN")}
                </span>
                {mrp > price && (
                  <>
                    <span className="line-through text-slate-400 text-xl tabular-nums">
                      ₹{mrp.toLocaleString("en-IN")}
                    </span>
                    <span className="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full font-semibold text-xs">
                      {discount}% OFF
                    </span>
                  </>
                )}
              </div>
              <p className="text-emerald-700 dark:text-emerald-400 text-sm font-medium mt-2">
                Inclusive of all taxes
              </p>
            </div>

            <div className="mt-5">
              {stock === 0 ? (
                <span className="inline-flex items-center gap-2 bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 px-4 py-1.5 rounded-full text-sm font-semibold">
                  Out of Stock
                </span>
              ) : stock <= 5 ? (
                <span className="inline-flex items-center gap-2 bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 px-4 py-1.5 rounded-full text-sm font-semibold">
                  Only {stock} left in stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-4 py-1.5 rounded-full text-sm font-semibold">
                  In Stock ({stock} available)
                </span>
              )}
            </div>

            {/* Variants */}
            <div className="mt-8">
              <h3 className="font-bold text-base text-slate-900 dark:text-white mb-3">
                Select Variant
              </h3>
              <div className="flex flex-wrap gap-3">
                {product.variants.map((v) => {
                  const active = selected?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelected(v);
                        setQuantity(1);
                      }}
                      className={`px-5 py-3 rounded-2xl border-2 transition text-left min-w-[120px] ${
                        active
                          ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-slate-900 dark:text-white shadow-sm"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-blue-400"
                      }`}
                    >
                      <p className="font-semibold text-sm">{v.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        ₹{v.price} • {v.stock > 0 ? `${v.stock} left` : "Out"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-end gap-3 mt-8 flex-wrap">
              <div>
                <p className="text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                  Quantity
                </p>
                <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="px-4 py-3 text-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="px-5 font-bold text-base">{quantity}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, stock), q + 1))
                    }
                    disabled={quantity >= stock}
                    className="px-4 py-3 text-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCart}
                disabled={stock === 0}
                className="flex-1 min-w-[180px] bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white px-8 py-4 rounded-2xl text-base font-bold shadow-lg transition"
              >
                {stock === 0 ? "Out of Stock" : "Add to Cart"}
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Toggle wishlist"
                className={`p-4 rounded-2xl border transition ${
                  isLiked
                    ? "bg-red-500 border-red-500 text-white"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                }`}
              >
                <Heart size={20} fill={isLiked ? "white" : "none"} />
              </button>

              <button
                type="button"
                onClick={handleCompare}
                aria-label="Compare product"
                title="Compare product"
                className={`p-4 rounded-2xl border transition ${
                  compared
                    ? "bg-indigo-600 border-indigo-600 text-white"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                }`}
              >
                <GitCompare size={20} />
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share product"
                className="p-4 rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-400 transition"
              >
                <Share2 size={20} />
              </button>
            </div>

            {compared && (
              <div className="mt-4">
                <Link
                  href="/compare"
                  className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  View side-by-side comparison →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Customer Reviews & Ratings */}
        <section className="mt-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Customer Reviews & Ratings
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Average rating:{" "}
                <strong className="text-slate-900 dark:text-white">
                  {avgRating} / 5
                </strong>{" "}
                ({reviewCount} verified review{reviewCount === 1 ? "" : "s"})
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Write a Review */}
            <form
              onSubmit={handleReviewSubmit}
              className="bg-slate-50 dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-4 h-fit"
            >
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <MessageSquarePlus size={18} className="text-blue-600" />
                Write a Review
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Your Rating
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewRating(num)}
                      className="p-1"
                      aria-label={`Rate ${num} stars`}
                    >
                      <Star
                        size={22}
                        className={
                          num <= reviewRating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-slate-300 dark:text-slate-700"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Review headline (optional)"
                maxLength={100}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />

              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your thoughts on quality, value, and delivery..."
                required
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white py-2.5 rounded-xl text-sm font-semibold transition"
              >
                {submittingReview
                  ? "Publishing..."
                  : session
                  ? "Submit Review"
                  : "Sign in to Review"}
              </button>
            </form>

            {/* Review List */}
            <div className="lg:col-span-2 space-y-4">
              {reviews.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-sm">
                  No customer reviews yet. Share your experience above!
                </div>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r.id}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded-md">
                          {r.rating} ★
                        </span>
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {r.title || "Customer Review"}
                        </span>
                        {r.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                            <BadgeCheck size={12} /> Verified Purchase
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(r.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-2.5 leading-relaxed">
                      {r.comment}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                      By {r.userName}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl md:text-3xl font-bold mb-6 text-slate-900 dark:text-white">
              Related Products
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.id}`}
                  className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-lg transition"
                >
                  <div className="h-48 flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
                    <Image
                      src={
                        item.variants[0]?.image || "/product-placeholder.svg"
                      }
                      alt={item.name}
                      width={160}
                      height={160}
                      className="object-contain h-36 w-auto group-hover:scale-105 transition"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-base text-slate-900 dark:text-white line-clamp-1">
                      {item.name}
                    </h3>
                    <p className="mt-1.5 text-xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                      ₹{(item.variants[0]?.price ?? 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-12">
        <RecentlyViewedSection />
      </div>
    </div>
  );
}
