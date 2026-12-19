"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  ShoppingCart,
  User,
  Heart,
  Search,
  Menu,
  X,
  ChevronDown,
  LogOut,
  Package,
  MapPin,
  TicketPercent,
  Sun,
  Moon,
  GitCompare,
  Shield,
} from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { useShopFeatures } from "@/context/ShopFeaturesContext";

const navItems = [
  { name: "Home", href: "/" },
  { name: "Products", href: "/products" },
  { name: "Deals", href: "/#deals" },
  { name: "Categories", href: "/#categories" },
  { name: "Blogs", href: "/blogs" },
  { name: "Our Story", href: "/our-story" },
];

export default function Header() {
  const { data: session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { cart } = useCart();
  const { theme, toggleTheme } = useTheme();
  const { compareIds } = useShopFeatures();

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const role = (session?.user as { role?: string } | undefined)?.role;

  const [searchQuery, setSearchQuery] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setShowMenu(false);
      setMobileMenu(false);
    }, 0);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowMenu(false);
        setMobileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileMenu(false);
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-sm border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between gap-4 h-20">
          {/* Logo */}
          <Link href="/" className="flex flex-col shrink-0">
            <span className="text-2xl md:text-3xl font-extrabold tracking-tight text-blue-600 dark:text-blue-400">
              BuyBasket
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
              Everything You Need in One Basket
            </span>
          </Link>

          {/* Desktop Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden lg:flex flex-1 max-w-md mx-4"
          >
            <div className="flex items-center w-full bg-slate-100 dark:bg-slate-800 border border-transparent focus-within:border-blue-500 rounded-xl px-3.5 transition">
              <Search size={18} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search groceries, electronics, fashion..."
                aria-label="Search products"
                className="w-full bg-transparent outline-none px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </form>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`text-sm font-medium transition hover:text-blue-600 dark:hover:text-blue-400 ${
                  pathname === item.href
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-700 dark:text-slate-200"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Right Controls (visible on desktop & mobile) */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Compare */}
            <Link
              href="/compare"
              aria-label="Compare products"
              title="Compare products"
              className="relative p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition hidden sm:flex items-center"
            >
              <GitCompare size={20} />
              {compareIds.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[11px] font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {compareIds.length}
                </span>
              )}
            </Link>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              title="Wishlist"
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition hidden sm:flex items-center"
            >
              <Heart size={20} />
            </Link>

            {/* Cart */}
            <Link
              href="/cart"
              aria-label="Shopping cart"
              title="Shopping cart"
              className="relative p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition flex items-center"
            >
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[11px] font-bold rounded-full h-5 min-w-5 px-1 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Desktop Login / Profile Dropdown */}
            <div className="hidden lg:block">
              {!session ? (
                <Link
                  href="/login"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
                >
                  Login
                </Link>
              ) : (
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setShowMenu((prev) => !prev)}
                    aria-label="Open account menu"
                    aria-expanded={showMenu}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <User size={18} />
                    <ChevronDown size={16} />
                  </button>

                  {showMenu && (
                    <div className="absolute right-0 top-12 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">
                          {session.user?.name || "User"}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {session.user?.email}
                        </p>
                      </div>

                      {role === "admin" && (
                        <Link
                          href="/admin"
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                        >
                          <Shield size={17} />
                          Admin Dashboard
                        </Link>
                      )}

                      <Link
                        href="/account"
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <User size={17} />
                        My Profile
                      </Link>

                      <Link
                        href="/orders"
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Package size={17} />
                        My Orders
                      </Link>

                      <Link
                        href="/wishlist"
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Heart size={17} />
                        Wishlist
                      </Link>

                      <Link
                        href="/account/addresses"
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <MapPin size={17} />
                        Saved Addresses
                      </Link>

                      <Link
                        href="/cart"
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <TicketPercent size={17} />
                        Cart & Promo Coupons
                      </Link>

                      <button
                        type="button"
                        onClick={() => signOut({ callbackUrl: "/" })}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 border-t border-slate-200 dark:border-slate-800"
                      >
                        <LogOut size={17} />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Hamburger Button (outside hidden nav!) */}
            <button
              type="button"
              className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => setMobileMenu((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenu}
            >
              {mobileMenu ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 space-y-4">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none"
              />
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
              >
                Go
              </button>
            </form>

            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenu(false)}
                  className="px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {item.name}
                </Link>
              ))}
              <Link
                href="/wishlist"
                onClick={() => setMobileMenu(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <Heart size={16} /> Wishlist
              </Link>
              <Link
                href="/compare"
                onClick={() => setMobileMenu(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <GitCompare size={16} /> Compare ({compareIds.length})
              </Link>
            </div>

            {session ? (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-col gap-1">
                {role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenu(false)}
                    className="px-3 py-2 rounded-xl text-sm font-semibold text-blue-600 dark:text-blue-400"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <Link
                  href="/account"
                  onClick={() => setMobileMenu(false)}
                  className="px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200"
                >
                  My Profile
                </Link>
                <Link
                  href="/orders"
                  onClick={() => setMobileMenu(false)}
                  className="px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200"
                >
                  My Orders
                </Link>
                <Link
                  href="/account/addresses"
                  onClick={() => setMobileMenu(false)}
                  className="px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200"
                >
                  Saved Addresses
                </Link>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="text-left px-3 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenu(false)}
                className="block text-center bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm"
              >
                Login / Sign Up
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
