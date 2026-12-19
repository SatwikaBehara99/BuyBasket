import Link from "next/link";
import { Mail, Phone, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-900 dark:bg-slate-950 text-white border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-6 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
          <div>
            <h2 className="text-2xl font-extrabold text-blue-400">BuyBasket</h2>
            <p className="text-slate-400 mt-3 text-sm leading-6">
              Everything You Need in One Basket. Full-stack e-commerce demo
              storefront with simulated checkout and order tracking.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-xs bg-slate-800 text-slate-300 px-3 py-1.5 rounded-full">
              <ShieldCheck size={14} className="text-emerald-400" />
              Demo Mode Storefront
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-white">Shop</h3>
            <div className="flex flex-col gap-2.5 text-sm text-slate-400">
              <Link href="/" className="hover:text-white transition">
                Home
              </Link>
              <Link href="/products" className="hover:text-white transition">
                All Products
              </Link>
              <Link href="/compare" className="hover:text-white transition">
                Compare Products
              </Link>
              <Link href="/blogs" className="hover:text-white transition">
                Blogs & Guides
              </Link>
              <Link href="/our-story" className="hover:text-white transition">
                Our Story
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-white">Customer Account</h3>
            <div className="flex flex-col gap-2.5 text-sm text-slate-400">
              <Link href="/account" className="hover:text-white transition">
                My Profile
              </Link>
              <Link href="/orders" className="hover:text-white transition">
                Order History & Tracking
              </Link>
              <Link href="/wishlist" className="hover:text-white transition">
                Wishlist
              </Link>
              <Link
                href="/account/addresses"
                className="hover:text-white transition"
              >
                Saved Addresses
              </Link>
              <Link href="/cart" className="hover:text-white transition">
                Shopping Cart
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-white">Support</h3>
            <div className="space-y-3 text-sm text-slate-400">
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-blue-400" />
                support@buybasket.demo
              </div>
              <div className="flex items-center gap-2">
                <Phone size={16} className="text-blue-400" />
                +91 98765 43210
              </div>
              <div className="pt-2">
                <Link
                  href="/admin/login"
                  className="text-xs text-slate-500 hover:text-slate-300 transition"
                >
                  Admin Portal →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 text-center text-sm text-slate-500">
          © 2026 BuyBasket Demo Store. Built with Next.js, Prisma & PostgreSQL.
        </div>
      </div>
    </footer>
  );
}
