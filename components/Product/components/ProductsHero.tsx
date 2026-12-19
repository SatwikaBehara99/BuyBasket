import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

interface Props {
  totalCount?: number;
  activeCategory?: string;
}

export default function ProductsHero({ totalCount, activeCategory }: Props) {
  return (
    <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <Sparkles size={13} />
              BuyBasket Catalog
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              {activeCategory ? activeCategory : "Explore All Products"}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
              Browse groceries, electronics, fashion, and home essentials with
              live stock status and instant variant selection.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {typeof totalCount === "number" && (
              <span className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                {totalCount.toLocaleString("en-IN")} live items
              </span>
            )}
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-500 text-white px-4 py-2 text-xs sm:text-sm font-semibold transition-colors"
            >
              Compare Items
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
