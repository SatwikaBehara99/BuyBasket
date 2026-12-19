"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  User,
  Package,
  TicketPercent,
  Star,
  Heart,
  LogOut,
  Settings,
} from "lucide-react";

export default function AccountSidebar() {
  const { data: session } = useSession();

  return (
    <div className="w-full lg:w-80 space-y-4 shrink-0">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-4 p-5">
          <div className="bg-blue-100 dark:bg-blue-900/40 p-3 rounded-full">
            <User size={28} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">Hello</p>
            <h2 className="font-semibold text-lg text-slate-900 dark:text-white truncate">
              {session?.user?.name || "Customer"}
            </h2>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm overflow-hidden border border-slate-200 dark:border-slate-800">
        <Link
          href="/orders"
          className="flex items-center gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-slate-800 transition"
        >
          <Package size={18} className="text-blue-600 dark:text-blue-400" />
          <span className="font-bold text-sm uppercase tracking-wide">
            My Orders
          </span>
        </Link>

        <div className="border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 px-5 py-4">
            <Settings size={18} className="text-blue-600 dark:text-blue-400" />
            <span className="font-bold text-sm uppercase tracking-wide text-slate-900 dark:text-white">
              Account Settings
            </span>
          </div>
          <div className="pl-12 pb-4 space-y-2.5 text-sm">
            <Link
              href="/account"
              className="block text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              Profile Information
            </Link>
            <Link
              href="/account/addresses"
              className="block text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              Manage Addresses
            </Link>
          </div>
        </div>

        <div className="border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 px-5 py-4">
            <Star size={18} className="text-blue-600 dark:text-blue-400" />
            <span className="font-bold text-sm uppercase tracking-wide text-slate-900 dark:text-white">
              My Stuff
            </span>
          </div>
          <div className="pl-12 pb-4 space-y-2.5 text-sm">
            <Link
              href="/cart#coupons"
              className="flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              <TicketPercent size={15} /> Available Coupons
            </Link>
            <Link
              href="/orders"
              className="flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              <Star size={15} /> Order History
            </Link>
            <Link
              href="/wishlist"
              className="flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              <Heart size={15} /> My Wishlist
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="w-full flex items-center gap-3 px-5 py-4 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
        >
          <LogOut size={18} />
          <span className="font-bold text-sm uppercase tracking-wide">
            Logout
          </span>
        </button>
      </div>
    </div>
  );
}
