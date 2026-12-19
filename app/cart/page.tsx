"use client";

import { Suspense, useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { calculateOrderPricing, type CouponSpec } from "@/lib/pricing";
import {
  Bookmark,
  MapPin,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

interface AddressSummary {
  id: string;
  name: string;
  phone: string;
  pincode: string;
  locality: string;
  area: string;
  city: string;
  state: string;
  addressType: string;
}

const SELECTED_ADDRESS_STORAGE_KEY = "buybasket_selected_address_id";

function CartPageContent() {
  const {
    cart,
    loading,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    removeFromCart,
    increaseQty,
    decreaseQty,
  } = useCart();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: authStatus } = useSession();

  const [couponInput, setCouponInput] = useState("");
  const [availableCoupons, setAvailableCoupons] = useState<
    (CouponSpec & { description?: string | null })[]
  >([]);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [addresses, setAddresses] = useState<AddressSummary[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [checkingAddress, setCheckingAddress] = useState(false);

  const addressIdParam = searchParams.get("addressId") || "";

  useEffect(() => {
    fetch("/api/coupons/validate")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setAvailableCoupons(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (authStatus !== "authenticated") return;

    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setAddressesLoading(true);
        return fetch("/api/addresses");
      })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!active) return;
        const list: AddressSummary[] = Array.isArray(data) ? data : [];
        setAddresses(list);

        if (list.length === 0) {
          setSelectedAddressId("");
          sessionStorage.removeItem(SELECTED_ADDRESS_STORAGE_KEY);
          return;
        }

        const storedId =
          sessionStorage.getItem(SELECTED_ADDRESS_STORAGE_KEY) || "";
        const preferred =
          (addressIdParam && list.some((a) => a.id === addressIdParam)
            ? addressIdParam
            : "") ||
          (storedId && list.some((a) => a.id === storedId) ? storedId : "") ||
          list[0].id;

        setSelectedAddressId(preferred);
        sessionStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, preferred);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAddressesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authStatus, addressIdParam]);

  const getDeliveryDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 3);
    return date.toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 md:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-3 gap-8 animate-pulse">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-40 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
            <div className="h-40 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
          </div>
          <div className="h-80 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  if (!cart || cart.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center max-w-md w-full">
          <div className="text-5xl mb-4">🛒</div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Your cart is empty
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            Explore our catalog and add groceries, electronics, or essentials to
            get started.
          </p>
          <Link
            href="/products"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-semibold text-sm transition"
          >
            Explore Products
          </Link>
        </div>
      </div>
    );
  }

  const pricing = calculateOrderPricing(cart, appliedCoupon);
  const activeAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? addresses[0] ?? null;

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: pricing.subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Invalid coupon code", "error");
        return;
      }
      applyCoupon(data.coupon);
      setCouponInput(data.coupon.code);
      showToast(`Coupon ${data.coupon.code} applied!`, "success");
    } catch {
      showToast("Failed to apply coupon", "error");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleSaveForLater = async (itemId: string, variantId: string) => {
    if (!session) {
      showToast("Please login to save items to your wishlist", "info");
      router.push("/login?callbackUrl=/cart");
      return;
    }

    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId }),
      });
      if (!res.ok) {
        showToast("Could not move item to wishlist", "error");
        return;
      }
      removeFromCart(itemId);
      showToast("Moved to your wishlist", "success");
    } catch {
      showToast("Failed to save item", "error");
    }
  };

  const handleSelectAddress = (id: string) => {
    setSelectedAddressId(id);
    sessionStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, id);
  };

  const handleProceed = async () => {
    if (!session) {
      router.push("/cart-signin");
      return;
    }

    if (addressesLoading) {
      setCheckingAddress(true);
      try {
        const res = await fetch("/api/addresses");
        const data = res.ok ? await res.json() : [];
        const list: AddressSummary[] = Array.isArray(data) ? data : [];
        setAddresses(list);
        if (list.length === 0) {
          router.push("/account/addresses?returnTo=/cart&addNew=1");
          return;
        }
        const chosen =
          (selectedAddressId && list.some((a) => a.id === selectedAddressId)
            ? selectedAddressId
            : list[0].id);
        sessionStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, chosen);
        router.push(`/checkout?addressId=${encodeURIComponent(chosen)}`);
      } finally {
        setCheckingAddress(false);
      }
      return;
    }

    if (addresses.length === 0) {
      router.push("/account/addresses?returnTo=/cart&addNew=1");
      return;
    }

    const chosenId = activeAddress?.id || addresses[0].id;
    sessionStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, chosenId);
    router.push(`/checkout?addressId=${encodeURIComponent(chosenId)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            My Shopping Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Review items, apply discount coupons, and confirm delivery details
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row gap-5"
              >
                <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl p-4 flex items-center justify-center sm:w-36 h-36 shrink-0">
                  <Image
                    src={item.image || "/product-placeholder.svg"}
                    alt={item.name}
                    width={112}
                    height={112}
                    unoptimized={
                      typeof item.image === "string" &&
                      item.image.startsWith("http") &&
                      !item.image.includes("utfs.io") &&
                      !item.image.includes("ufs.sh")
                    }
                    className="w-28 h-28 object-contain"
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        {item.name}
                      </h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Variant: {item.variant}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 p-2 rounded-full h-fit"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="flex items-center gap-3 mt-3 flex-wrap">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                      ₹{item.price}
                    </span>
                    {item.mrp > item.price && (
                      <>
                        <span className="line-through text-slate-400 text-sm">
                          ₹{item.mrp}
                        </span>
                        <span className="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                          {Math.round(((item.mrp - item.price) / item.mrp) * 100)}% OFF
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-3 text-xs text-slate-500 dark:text-slate-400">
                    <Truck size={15} className="text-blue-600" />
                    Estimated delivery by{" "}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {getDeliveryDate()}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => decreaseQty(item.id)}
                        disabled={item.quantity <= 1}
                        className="px-3.5 py-1.5 text-base font-bold hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="px-4 font-semibold text-sm text-slate-900 dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => increaseQty(item.id)}
                        disabled={
                          item.stock !== undefined && item.quantity >= item.stock
                        }
                        className="px-3.5 py-1.5 text-base font-bold hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSaveForLater(item.id, item.variantId)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <Bookmark size={15} />
                      Save for later
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right Summary, Delivery Address & Coupons */}
          <div id="coupons">
            <div className="sticky top-24 space-y-5">
              {/* Delivery Address Card (Logged-in Customer) */}
              {authStatus === "authenticated" && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-base">
                      <MapPin size={17} className="text-blue-600" />
                      Delivery Address
                    </h2>
                    <Link
                      href="/account/addresses?returnTo=/cart&addNew=1"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Plus size={14} />
                      Add New
                    </Link>
                  </div>

                  {addressesLoading ? (
                    <div className="space-y-2 animate-pulse">
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                      <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                    </div>
                  ) : !activeAddress ? (
                    <div className="rounded-xl border border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300">
                      No saved address found. Add a delivery address before
                      completing payment.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 p-3.5 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            {activeAddress.name}
                          </span>
                          <span className="rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-2 py-0.5 text-[10px] font-semibold">
                            {activeAddress.addressType}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">
                          {activeAddress.area}, {activeAddress.locality}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          {activeAddress.city}, {activeAddress.state} -{" "}
                          {activeAddress.pincode}
                        </p>
                        <p className="mt-1 text-slate-500 dark:text-slate-400">
                          Phone: {activeAddress.phone}
                        </p>
                      </div>

                      {addresses.length > 1 && (
                        <select
                          aria-label="Select delivery address"
                          value={activeAddress.id}
                          onChange={(e) => handleSelectAddress(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {addresses.map((addr) => (
                            <option key={addr.id} value={addr.id}>
                              {addr.name} ({addr.addressType}) — {addr.city}{" "}
                              {addr.pincode}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Coupon Box */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-5">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-base mb-3">
                  <Tag size={17} className="text-blue-600" />
                  Apply Promo Coupon
                </h3>

                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3.5 py-2.5">
                    <div>
                      <p className="font-bold text-sm text-emerald-700 dark:text-emerald-300">
                        {appliedCoupon.code} applied
                      </p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">
                        Saved ₹{pricing.couponDiscount} extra
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        showToast("Coupon removed", "info");
                      }}
                      aria-label="Remove coupon"
                      className="text-emerald-700 dark:text-emerald-300 hover:opacity-75"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Enter code (e.g. BASKET10)"
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={applyingCoupon || !couponInput.trim()}
                      onClick={() => handleApplyCoupon()}
                      className="bg-slate-900 dark:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50"
                    >
                      Apply
                    </button>
                  </div>
                )}

                {availableCoupons.length > 0 && !appliedCoupon && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Available offers:
                    </p>
                    {availableCoupons.slice(0, 3).map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="w-full text-left p-2.5 rounded-xl border border-dashed border-blue-300 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-bold text-xs text-blue-600 dark:text-blue-400">
                            {c.code}
                          </span>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {c.description ||
                              `Min order ₹${c.minOrderAmount}`}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                          Apply
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Price Details */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-md border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-5 text-white">
                  <h2 className="text-xl font-bold">Price Details</h2>
                  <p className="text-blue-100 text-xs mt-1">
                    Server-verified totals at checkout
                  </p>
                </div>

                <div className="p-6 space-y-3 text-sm">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Subtotal</span>
                    <span>₹{pricing.subtotal}</span>
                  </div>

                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Basket Discount (10%)</span>
                    <span>−₹{pricing.baseDiscount}</span>
                  </div>

                  {pricing.couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>Coupon ({appliedCoupon?.code})</span>
                      <span>−₹{pricing.couponDiscount}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Delivery Fee</span>
                    <span>
                      {pricing.deliveryFee === 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          FREE
                        </span>
                      ) : (
                        `₹${pricing.deliveryFee}`
                      )}
                    </span>
                  </div>

                  {pricing.discount > 0 && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                      You save ₹{pricing.discount} on this order!
                    </div>
                  )}

                  <hr className="border-slate-200 dark:border-slate-800 my-2" />

                  <div className="flex justify-between text-xl font-bold text-slate-900 dark:text-white">
                    <span>Total</span>
                    <span>₹{pricing.total}</span>
                  </div>

                  <div className="pt-2 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck size={18} className="text-emerald-600 shrink-0" />
                    <span>
                      Safe demo checkout supporting Cash on Delivery & Simulated
                      Online Payments.
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={checkingAddress}
                    onClick={handleProceed}
                    className="w-full mt-4 py-3.5 rounded-2xl font-bold text-base bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white shadow-lg transition"
                  >
                    {checkingAddress
                      ? "Checking Delivery Address..."
                      : authStatus === "authenticated" &&
                          !addressesLoading &&
                          addresses.length === 0
                        ? "Add Delivery Address to Proceed →"
                        : "Proceed to Payment →"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 md:px-6" />
      }
    >
      <CartPageContent />
    </Suspense>
  );
}
