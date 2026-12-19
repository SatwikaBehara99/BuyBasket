"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, MapPin, MoreVertical, Pencil, Trash2 } from "lucide-react";
import AccountSidebar from "@/components/AccountSidebar";
import { useToast } from "@/context/ToastContext";

interface AddressRecord {
  id: string;
  name: string;
  phone: string;
  pincode: string;
  locality: string;
  area: string;
  city: string;
  state: string;
  landmark?: string | null;
  alternatePhone?: string | null;
  addressType: "HOME" | "WORK";
}

const emptyForm = {
  name: "",
  phone: "",
  pincode: "",
  locality: "",
  area: "",
  city: "",
  state: "",
  landmark: "",
  alternatePhone: "",
  addressType: "HOME" as "HOME" | "WORK",
};

const SELECTED_ADDRESS_STORAGE_KEY = "buybasket_selected_address_id";

function getSafeReturnTo(raw: string | null): "/cart" | "/checkout" | null {
  if (raw === "/cart" || raw === "/checkout") return raw;
  return null;
}

function AddressesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const returnTo = getSafeReturnTo(searchParams.get("returnTo"));
  const addNewParam = searchParams.get("addNew") === "1";

  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(addNewParam);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const addSectionRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const focusAddForm = () => {
    setTimeout(() => {
      addSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      nameInputRef.current?.focus({ preventScroll: true });
    }, 60);
  };

  async function reloadAddresses() {
    const res = await fetch("/api/addresses");
    const data = res.ok ? await res.json() : [];
    setAddresses(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/addresses")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setAddresses(list);
        if (addNewParam || list.length === 0) {
          setShowForm(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [addNewParam]);

  useEffect(() => {
    if (!loading && showForm && !editingId && (addNewParam || addresses.length === 0)) {
      focusAddForm();
    }
  }, [loading, showForm, editingId, addNewParam, addresses.length]);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (saving) return;

    setFormError(null);
    setSaving(true);

    try {
      const url = editingId
        ? `/api/addresses/${editingId}`
        : "/api/addresses";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data.error || "Failed to save address";
        setFormError(message);
        showToast(message, "error");
        return;
      }

      if (!editingId && data?.id) {
        sessionStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, data.id);

        if (returnTo) {
          showToast(
            `Address saved. Returning to ${returnTo === "/cart" ? "cart" : "checkout"}...`,
            "success"
          );
          router.replace(
            `${returnTo}?addressId=${encodeURIComponent(data.id)}`
          );
          return;
        }
      }

      await reloadAddresses();
      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm);
      showToast(editingId ? "Address updated" : "Address added", "success");
    } catch {
      const message = "Network error while saving address. Your details are preserved.";
      setFormError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (address: AddressRecord) => {
    setFormError(null);
    setEditingId(address.id);
    setFormData({
      name: address.name,
      phone: address.phone,
      pincode: address.pincode,
      locality: address.locality,
      area: address.area,
      city: address.city,
      state: address.state,
      landmark: address.landmark || "",
      alternatePhone: address.alternatePhone || "",
      addressType: address.addressType,
    });
    setShowForm(true);
    focusAddForm();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this address?")) return;
    const res = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (sessionStorage.getItem(SELECTED_ADDRESS_STORAGE_KEY) === id) {
        sessionStorage.removeItem(SELECTED_ADDRESS_STORAGE_KEY);
      }
      showToast("Address deleted", "info");
      reloadAddresses();
    } else {
      showToast("Delete failed", "error");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 md:px-10 py-8">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6">
        <div className="order-2 lg:order-1">
          <AccountSidebar />
        </div>

        <div
          id="add-address-section"
          ref={addSectionRef}
          className="order-1 lg:order-2 flex-1 scroll-mt-24"
        >
          {returnTo && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm">
              <div className="flex items-center gap-2 text-blue-800 dark:text-blue-200 font-medium">
                <MapPin size={16} className="shrink-0" />
                <span>
                  Add your delivery address below to continue checkout.
                </span>
              </div>
              <Link
                href={returnTo}
                className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 hover:underline text-xs sm:text-sm"
              >
                <ArrowLeft size={15} />
                Back to {returnTo === "/cart" ? "Cart" : "Checkout"}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setEditingId(null);
              setFormData(emptyForm);
              setShowForm(true);
              focusAddForm();
            }}
            className="w-full bg-white dark:bg-slate-900 border border-dashed border-blue-400 dark:border-slate-700 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition font-semibold py-4 rounded-2xl mb-6"
          >
            + ADD A NEW ADDRESS
          </button>

          {showForm && (
            <form
              onSubmit={handleSave}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mb-6 grid sm:grid-cols-2 gap-4"
            >
              <div className="sm:col-span-2 flex items-center justify-between">
                <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingId ? "Edit Address" : "Add New Delivery Address"}
                </h1>
              </div>

              {formError && (
                <div className="sm:col-span-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <input
                ref={nameInputRef}
                placeholder="Full Name *"
                required
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
              <input
                placeholder="10-digit Phone *"
                maxLength={10}
                required
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    phone: e.target.value.replace(/\D/g, ""),
                  })
                }
              />
              <input
                placeholder="6-digit Pincode *"
                maxLength={6}
                required
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.pincode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    pincode: e.target.value.replace(/\D/g, ""),
                  })
                }
              />
              <input
                placeholder="Locality *"
                required
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.locality}
                onChange={(e) =>
                  setFormData({ ...formData, locality: e.target.value })
                }
              />
              <textarea
                placeholder="House No., Street, Area *"
                required
                className="sm:col-span-2 border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.area}
                onChange={(e) =>
                  setFormData({ ...formData, area: e.target.value })
                }
              />
              <input
                placeholder="City *"
                required
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.city}
                onChange={(e) =>
                  setFormData({ ...formData, city: e.target.value })
                }
              />
              <input
                placeholder="State *"
                required
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.state}
                onChange={(e) =>
                  setFormData({ ...formData, state: e.target.value })
                }
              />
              <input
                placeholder="Landmark (Optional)"
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={formData.landmark}
                onChange={(e) =>
                  setFormData({ ...formData, landmark: e.target.value })
                }
              />
              <select
                aria-label="Address type"
                value={formData.addressType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    addressType: e.target.value === "WORK" ? "WORK" : "HOME",
                  })
                }
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="HOME">HOME</option>
                <option value="WORK">WORK</option>
              </select>

              <div className="sm:col-span-2 flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-6 py-2.5 rounded-xl text-sm font-semibold"
                >
                  {saving
                    ? "Saving Address..."
                    : !editingId && returnTo === "/cart"
                      ? "Save & Return to Cart"
                      : !editingId && returnTo === "/checkout"
                        ? "Save & Return to Checkout"
                        : "Save Address"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setFormError(null);
                    setShowForm(false);
                    setEditingId(null);
                    setFormData(emptyForm);
                  }}
                  className="border border-slate-300 dark:border-slate-700 px-6 py-2.5 rounded-xl text-sm font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-32 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
            </div>
          ) : (
            <div className="space-y-4">
              {addresses.map((address) => (
                <div
                  key={address.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex flex-wrap gap-2 items-center">
                      <span className="bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-0.5 rounded-lg text-xs font-semibold">
                        {address.addressType}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {address.name}
                      </span>
                      <span className="text-blue-600 dark:text-blue-400 text-sm font-medium">
                        {address.phone}
                      </span>
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenu(
                            openMenu === address.id ? null : address.id
                          )
                        }
                        aria-label="Address actions"
                        className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <MoreVertical size={18} />
                      </button>

                      {openMenu === address.id && (
                        <div className="absolute right-0 top-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg w-32 z-20 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => {
                              handleEdit(address);
                              setOpenMenu(null);
                            }}
                            className="w-full px-4 py-2.5 flex items-center gap-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil size={15} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleDelete(address.id);
                              setOpenMenu(null);
                            }}
                            className="w-full px-4 py-2.5 flex items-center gap-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 size={15} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-6">
                    <p>
                      {address.area}, {address.locality}
                    </p>
                    <p>
                      {address.city}, {address.state} - {address.pincode}
                    </p>
                    {address.landmark && <p>Landmark: {address.landmark}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AddressPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 md:px-10 py-8" />
      }
    >
      <AddressesContent />
    </Suspense>
  );
}
