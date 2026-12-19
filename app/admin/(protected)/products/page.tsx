import Image from "next/image";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import DeleteButton from "@/components/admin/components/DeleteButton";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

function isUnconfiguredRemote(src: string) {
  return (
    src.startsWith("http") &&
    !src.includes("utfs.io") &&
    !src.includes("ufs.sh")
  );
}

interface Props {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function AdminProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  const search = (params.search || "").trim();
  const requestedPage = Number.parseInt(params.page || "1", 10);
  const safePage =
    Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const where: Prisma.ProductWhereInput = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { brand: { contains: search, mode: "insensitive" } },
          { category: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};

  const productSelect = {
    id: true,
    name: true,
    description: true,
    status: true,
    category: true,
    subcategory: true,
    subSubcategory: true,
    variants: {
      select: {
        id: true,
        name: true,
        price: true,
        stock: true,
        image: true,
      },
      orderBy: { price: "asc" as const },
    },
  };

  const [totalCount, initialProducts] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      select: productSelect,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(safePage, totalPages);
  const products =
    safePage !== currentPage && totalCount > 0
      ? await prisma.product.findMany({
          where,
          select: productSelect,
          orderBy: { createdAt: "desc" },
          skip: (currentPage - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        })
      : initialProducts;

  const buildPageHref = (page: number) => {
    const sp = new URLSearchParams();
    if (search) sp.set("search", search);
    if (page > 1) sp.set("page", String(page));
    const q = sp.toString();
    return q ? `/admin/products?${q}` : "/admin/products";
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto text-slate-900 dark:text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Manage Products</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm tabular-nums">
            {totalCount.toLocaleString("en-IN")} total products • Page{" "}
            {currentPage} of {totalPages}
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <Plus size={17} />
          Add Product
        </Link>
      </div>

      {/* Search Bar */}
      <form method="GET" action="/admin/products" className="mb-6 flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search by product name, brand, or category..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-blue-600 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
        >
          Search
        </button>
        {search && (
          <Link
            href="/admin/products"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Clear
          </Link>
        )}
      </form>

      {/* Product List */}
      {products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-lg font-semibold">No matching products</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Try clearing your search or add a new product.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {products.map((product) => {
            const thumb = product.variants[0]?.image || "/product-placeholder.svg";
            return (
              <div
                key={product.id}
                className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs bg-white dark:bg-slate-900 hover:shadow-md transition"
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-5">
                  <div className="flex gap-4 sm:gap-5">
                    <div className="relative w-24 h-24 shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-2 overflow-hidden">
                      <Image
                        src={thumb}
                        alt={product.name}
                        width={88}
                        height={88}
                        unoptimized={isUnconfiguredRemote(thumb)}
                        className="object-contain h-20 w-auto"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg sm:text-xl font-semibold">
                          {product.name}
                        </h2>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            product.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {product.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {product.category && (
                          <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-0.5 rounded-md text-xs font-medium">
                            {product.category}
                          </span>
                        )}
                        {product.subcategory && (
                          <span className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-md text-xs font-medium">
                            {product.subcategory}
                          </span>
                        )}
                        {product.subSubcategory && (
                          <span className="bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 px-2.5 py-0.5 rounded-md text-xs font-medium">
                            {product.subSubcategory}
                          </span>
                        )}
                      </div>

                      <p className="text-slate-500 dark:text-slate-400 text-sm mt-2 max-w-2xl line-clamp-2">
                        {product.description || "No description"}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2.5 shrink-0">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
                    >
                      <Pencil size={15} />
                      Edit
                    </Link>

                    <DeleteButton id={product.id}>
                      <div className="flex items-center gap-1.5">
                        <Trash2 size={15} />
                      </div>
                    </DeleteButton>
                  </div>
                </div>

                {/* Variants */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                    Variants ({product.variants.length})
                  </h3>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {product.variants.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60"
                      >
                        <div className="font-medium text-sm truncate pr-2">
                          {v.name}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-bold text-sm tabular-nums">
                            ₹{v.price.toLocaleString("en-IN")}
                          </div>
                          <div
                            className={`text-xs ${
                              v.stock <= 5
                                ? "text-amber-600 dark:text-amber-400 font-semibold"
                                : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            Stock: {v.stock}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Admin products pagination"
          className="mt-8 flex flex-wrap items-center justify-center gap-2"
        >
          {currentPage > 1 ? (
            <Link
              href={buildPageHref(currentPage - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={16} />
              Prev
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 px-3.5 py-2 text-sm text-slate-400">
              <ChevronLeft size={16} />
              Prev
            </span>
          )}

          {Array.from({ length: totalPages }, (_, idx) => idx + 1)
            .filter(
              (page) =>
                page === 1 ||
                page === totalPages ||
                Math.abs(page - currentPage) <= 1
            )
            .map((page, index, visible) => {
              const prev = visible[index - 1];
              return (
                <span key={page} className="inline-flex items-center gap-2">
                  {prev && page - prev > 1 && (
                    <span className="px-1 text-slate-400">…</span>
                  )}
                  <Link
                    href={buildPageHref(page)}
                    aria-current={page === currentPage ? "page" : undefined}
                    className={`min-w-9 h-9 px-3 rounded-xl text-sm font-semibold flex items-center justify-center ${
                      page === currentPage
                        ? "bg-blue-600 text-white"
                        : "border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {page}
                  </Link>
                </span>
              );
            })}

          {currentPage < totalPages ? (
            <Link
              href={buildPageHref(currentPage + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Next
              <ChevronRight size={16} />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 px-3.5 py-2 text-sm text-slate-400">
              Next
              <ChevronRight size={16} />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
