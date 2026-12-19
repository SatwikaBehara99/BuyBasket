"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { MapPin, Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { calculateOrderPricing } from "@/lib/pricing";

const SELECTED_ADDRESS_STORAGE_KEY = "buybasket_selected_address_id";

interface AddressItem {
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

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const { cart, loading: cartLoading, appliedCoupon } = useCart();

  const addressIdParam = searchParams.get("addressId") || "";
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/cart-signin");
      return;
    }
    if (status !== "authenticated") return;

    fetch("/api/addresses")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list: AddressItem[] = Array.isArray(data) ? data : [];
        setAddresses(list);
        if (list.length > 0) {
          const storedId =
            sessionStorage.getItem(SELECTED_ADDRESS_STORAGE_KEY) || "";
          const chosen =
            (addressIdParam && list.some((a) => a.id === addressIdParam)
              ? addressIdParam
              : "") ||
            (storedId && list.some((a) => a.id === storedId) ? storedId : "") ||
            list[0].id;
          setSelectedAddress(chosen);
          sessionStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, chosen);
        }
      })
      .finally(() => setLoading(false));
  }, [status, router, addressIdParam]);

  if (loading || cartLoading || status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        Loading checkout...
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-slate-200 dark:border-slate-800 max-w-md w-full">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Your basket is empty
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Add items before proceeding to checkout.
          </p>
          <Link
            href="/products"
            className="inline-block mt-6 bg-blue-600 text-white px-6 py-3 rounded-xl text-sm font-semibold"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const pricing = calculateOrderPricing(cart, appliedCoupon);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4 md:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Secure Checkout
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Select your delivery address and review order totals.
            </p>
          </div>
          <Link
            href="/account/addresses?returnTo=/checkout&addNew=1"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <Plus size={16} /> Manage Addresses
          </Link>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 px-4 py-1.5 text-xs font-semibold mb-5">
          <MapPin size={14} /> Delivery Address
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {addresses.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm p-10 text-center border border-slate-200 dark:border-slate-800">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  No saved addresses
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
                  Add a delivery address to continue with your order.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    router.push("/account/addresses?returnTo=/checkout&addNew=1")
                  }
                  className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl text-sm font-semibold"
                >
                  + Add Address
                </button>
              </div>
            ) : (
              addresses.map((address) => (
                <div
                  key={address.id}
                  onClick={() => {
                    setSelectedAddress(address.id);
                    sessionStorage.setItem(
                      SELECTED_ADDRESS_STORAGE_KEY,
                      address.id
                    );
                  }}
                  className={`cursor-pointer rounded-2xl border-2 p-5 transition bg-white dark:bg-slate-900 ${
                    selectedAddress === address.id
                      ? "border-blue-600 bg-blue-50/40 dark:bg-blue-950/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-blue-400"
                  }`}
                >
                  <div className="flex gap-4 items-start">
                    <input
                      type="radio"
                      name="checkoutAddress"
                      checked={selectedAddress === address.id}
                      onChange={() => {
                        setSelectedAddress(address.id);
                        sessionStorage.setItem(
                          SELECTED_ADDRESS_STORAGE_KEY,
                          address.id
                        );
                      }}
                      className="mt-1.5"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-bold text-base text-slate-900 dark:text-white">
                          {address.name}
                        </h2>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {address.addressType}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                        {address.area}, {address.locality}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {address.city}, {address.state} - {address.pincode}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Phone: {address.phone}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-white dark:bg-slate-900 rounded-3xl shadow-md border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-xl font-bold mb-5 text-slate-900 dark:text-white">
                Order Summary ({cart.length} items)
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Subtotal</span>
                  <span>₹{pricing.subtotal}</span>
                </div>
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount</span>
                  <span>−₹{pricing.discount}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-xs text-blue-600 dark:text-blue-400">
                    <span>Promo Applied</span>
                    <span>{appliedCoupon.code}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Delivery</span>
                  <span>
                    {pricing.deliveryFee === 0 ? "FREE" : `₹${pricing.deliveryFee}`}
                  </span>
                </div>
                <hr className="border-slate-200 dark:border-slate-800" />
                <div className="flex justify-between text-xl font-bold text-slate-900 dark:text-white">
                  <span>Total Payable</span>
                  <span>₹{pricing.total}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={!selectedAddress}
                onClick={() =>
                  router.push(`/payment?addressId=${selectedAddress}`)
                }
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-bold text-sm transition disabled:bg-slate-400 disabled:cursor-not-allowed"
              >
                Proceed to Payment →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
          Loading checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
