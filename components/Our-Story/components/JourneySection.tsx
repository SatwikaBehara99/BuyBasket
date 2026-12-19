import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShoppingBag, Sparkles } from "lucide-react";

const highlights = [
  "Multi-category catalog from Grocery and Pantry to Electronics and Apparel",
  "Live variant-level stock checks and transparent checkout breakdowns",
  "Dedicated customer account controls for orders, addresses, and returns",
];

export default function JourneySection() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 items-center gap-10 lg:gap-12">
        <div className="lg:col-span-6 space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-3.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
            <ShoppingBag size={14} />
            About BuyBasket
          </span>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            Everything You Need,{" "}
            <span className="text-blue-600 dark:text-blue-400">
              In One Basket
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            BuyBasket was created with a practical vision: bring everyday
            household staples, electronics, fashion, footwear, home upgrades,
            personal care, fitness gear, and books together into one clean,
            dependable online shopping experience.
          </p>

          <ul className="space-y-2.5 pt-1">
            {highlights.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
              >
                <CheckCircle2
                  size={17}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-sm font-semibold transition-colors"
            >
              Browse Catalog
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/blogs"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 px-6 py-3 text-sm font-semibold transition-colors"
            >
              Read Stories &amp; Guides
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 shadow-lg">
            <Image
              src="/hero-shopping.jpeg"
              alt="BuyBasket online shopping assortment"
              width={680}
              height={500}
              priority
              sizes="(max-width: 1024px) 100vw, 560px"
              className="w-full h-[300px] sm:h-[380px] object-cover"
            />
            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  BuyBasket Storefront
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                  Designed for clarity, speed, and everyday value
                </p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shrink-0">
                <Sparkles size={18} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
