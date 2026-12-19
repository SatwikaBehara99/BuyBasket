import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function FeaturedProducts() {
  const baseSelect = {
    id: true,
    name: true,
    brand: true,
    category: true,
    variants: {
      select: {
        id: true,
        price: true,
        stock: true,
        image: true,
      },
      orderBy: { price: "asc" as const },
      take: 1,
    },
  };

  let products = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      featured: true,
    },
    select: baseSelect,
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  if (products.length < 4) {
    products = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: baseSelect,
      orderBy: { createdAt: "desc" },
      take: 8,
    });
  }

  const productIds = products.map((p) => p.id);
  const reviewStats =
    productIds.length > 0
      ? await prisma.review.groupBy({
          by: ["productId"],
          where: {
            productId: { in: productIds },
            status: "APPROVED",
          },
          _avg: { rating: true },
          _count: { rating: true },
        })
      : [];

  const statsMap = new Map(
    reviewStats.map((r) => [
      r.productId,
      {
        avg: r._avg.rating ? r._avg.rating.toFixed(1) : "4.5",
        count: r._count.rating,
      },
    ])
  );

  return (
    <section className="py-14 sm:py-16 bg-white dark:bg-slate-900/60 border-y border-slate-200/70 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Handpicked Picks
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Featured Products
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Popular catalog items with live pricing and stock availability.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 shrink-0 group"
          >
            View All Products
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => {
            const variant = product.variants[0];
            if (!variant) return null;

            const mrp = Math.round(variant.price * 1.15);
            const discount =
              mrp > variant.price
                ? Math.round(((mrp - variant.price) / mrp) * 100)
                : 0;
            const stats = statsMap.get(product.id);
            const reviewCount = stats?.count ?? 0;
            const avgRating = stats?.avg ?? "4.5";

            return (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="relative h-52 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 overflow-hidden p-5">
                  {discount > 0 && (
                    <span className="absolute top-3 right-3 rounded-full bg-emerald-600 text-white text-[11px] px-2.5 py-1 font-semibold">
                      {discount}% OFF
                    </span>
                  )}

                  {product.brand && (
                    <span className="absolute top-3 left-3 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 text-[11px] px-2.5 py-1 font-medium">
                      {product.brand}
                    </span>
                  )}

                  {variant.stock === 0 && (
                    <span className="absolute bottom-3 left-3 rounded-full bg-red-600 text-white text-[11px] px-2.5 py-1 font-semibold">
                      Out of Stock
                    </span>
                  )}

                  <Image
                    src={variant.image || "/product-placeholder.svg"}
                    alt={product.name}
                    width={190}
                    height={190}
                    sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 220px"
                    className="object-contain h-40 w-auto group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {product.category}
                    </p>
                    <h3 className="mt-1 font-semibold text-sm sm:text-base text-slate-900 dark:text-white line-clamp-2 min-h-[2.75rem]">
                      {product.name}
                    </h3>

                    <div className="flex items-center gap-1.5 mt-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        <Star
                          size={12}
                          className="fill-amber-400 text-amber-400"
                        />
                        {avgRating}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {reviewCount > 0 ? `(${reviewCount} reviews)` : "Verified pick"}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                        ₹{variant.price.toLocaleString("en-IN")}
                      </span>
                      {mrp > variant.price && (
                        <span className="line-through text-slate-400 text-xs tabular-nums">
                          ₹{mrp.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <p className="text-emerald-600 dark:text-emerald-400 text-xs font-medium mt-1">
                      {variant.price >= 499
                        ? "Free Delivery"
                        : "Fast Delivery Available"}
                    </p>
                  </div>

                  <span
                    className={`mt-4 block text-center w-full py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      variant.stock === 0
                        ? "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        : "bg-slate-900 dark:bg-blue-600 text-white group-hover:bg-blue-600 dark:group-hover:bg-blue-500"
                    }`}
                  >
                    {variant.stock === 0 ? "Out of Stock" : "View Details"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
