import Link from "next/link";
import {
  BookOpen,
  Dumbbell,
  Footprints,
  Home,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
} from "lucide-react";

const homeCategories = [
  {
    name: "Grocery",
    href: "/products?category=Grocery",
    icon: ShoppingBasket,
    color: "bg-emerald-50 dark:bg-emerald-950/60",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    name: "Fashion",
    href: "/products?category=Fashion",
    icon: Shirt,
    color: "bg-rose-50 dark:bg-rose-950/60",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  {
    name: "Footwear",
    href: "/products?category=Footwear",
    icon: Footprints,
    color: "bg-amber-50 dark:bg-amber-950/60",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  {
    name: "Electronics",
    href: "/products?category=Electronics",
    icon: Smartphone,
    color: "bg-blue-50 dark:bg-blue-950/60",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  {
    name: "Home & Kitchen",
    href: "/products?category=Home%20%26%20Kitchen",
    icon: Home,
    color: "bg-orange-50 dark:bg-orange-950/60",
    iconColor: "text-orange-600 dark:text-orange-400",
  },
  {
    name: "Beauty",
    href: "/products?category=Beauty%20%26%20Personal%20Care",
    icon: Sparkles,
    color: "bg-purple-50 dark:bg-purple-950/60",
    iconColor: "text-purple-600 dark:text-purple-400",
  },
  {
    name: "Sports",
    href: "/products?category=Sports%20%26%20Fitness",
    icon: Dumbbell,
    color: "bg-cyan-50 dark:bg-cyan-950/60",
    iconColor: "text-cyan-600 dark:text-cyan-400",
  },
  {
    name: "Books",
    href: "/products?category=Books",
    icon: BookOpen,
    color: "bg-indigo-50 dark:bg-indigo-950/60",
    iconColor: "text-indigo-600 dark:text-indigo-400",
  },
];

export default function Categories() {
  return (
    <section
      id="categories"
      className="py-14 sm:py-16 bg-slate-50 dark:bg-slate-950 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Browse Departments
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Shop By Category
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
            Jump straight into curated aisles across everyday essentials, tech,
            apparel, and lifestyle.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5 sm:gap-4">
          {homeCategories.map((category) => {
            const Icon = category.icon;
            return (
              <Link
                key={category.name}
                href={category.href}
                className="group rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col items-center justify-center text-center shadow-xs hover:shadow-md hover:-translate-y-1 hover:border-blue-500/70 dark:hover:border-blue-500/70 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${category.color} transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon size={22} className={category.iconColor} />
                </div>
                <h3 className="mt-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {category.name}
                </h3>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
