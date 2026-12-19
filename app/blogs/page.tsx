import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

function isUnconfiguredRemote(src: string) {
  return (
    src.startsWith("http") &&
    !src.includes("utfs.io") &&
    !src.includes("ufs.sh")
  );
}

interface Props {
  searchParams: Promise<{ page?: string }>;
}

export default async function BlogsPage({ searchParams }: Props) {
  const params = await searchParams;
  const requestedPage = Number.parseInt(params.page || "1", 10);
  const safePage =
    Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const blogSelect = {
    id: true,
    title: true,
    description: true,
    image: true,
    createdAt: true,
  };

  const [totalCount, initialBlogs] = await Promise.all([
    prisma.blog.count(),
    prisma.blog.findMany({
      select: blogSelect,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(safePage, totalPages);
  const blogs =
    safePage !== currentPage && totalCount > 0
      ? await prisma.blog.findMany({
          select: blogSelect,
          orderBy: { createdAt: "desc" },
          skip: (currentPage - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        })
      : initialBlogs;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 py-10 sm:py-12 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <BookOpen size={13} />
              Editorial Journal
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">
              BuyBasket Stories &amp; Guides
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1.5 text-sm sm:text-base">
              Product highlights, buying tips, and everyday inspiration.
            </p>
          </div>
          <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            {totalCount.toLocaleString("en-IN")} articles
          </p>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {blogs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
            <h2 className="text-xl font-bold">No Stories Published Yet</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Check back soon for curated buying guides and announcements.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogs.map((blog) => {
              const src = blog.image || "/product-placeholder.svg";
              return (
                <Link
                  href={`/blogs/${blog.id}`}
                  key={blog.id}
                  className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
                >
                  <div className="relative w-full h-52 flex items-center justify-center bg-slate-100 dark:bg-slate-950 p-4 overflow-hidden">
                    <Image
                      src={src}
                      alt={blog.title}
                      width={360}
                      height={200}
                      unoptimized={isUnconfiguredRemote(src)}
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 360px"
                      className="max-h-44 w-auto object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(blog.createdAt).toLocaleDateString("en-IN", {
                          dateStyle: "medium",
                        })}
                      </p>
                      <h2 className="mt-1.5 font-semibold text-lg text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {blog.title}
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400 text-sm mt-2 line-clamp-3 leading-relaxed">
                        {blog.description ?? "No content available"}
                      </p>
                    </div>

                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400">
                      Read Article
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="Blog pagination"
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
          >
            {currentPage > 1 ? (
              <Link
                href={currentPage === 2 ? "/blogs" : `/blogs?page=${currentPage - 1}`}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft size={16} />
                Prev
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 px-3.5 py-2 text-sm font-medium text-slate-400">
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
                      href={page === 1 ? "/blogs" : `/blogs?page=${page}`}
                      aria-current={page === currentPage ? "page" : undefined}
                      className={`min-w-9 h-9 px-3 rounded-xl text-sm font-semibold flex items-center justify-center transition-colors ${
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
                href={`/blogs?page=${currentPage + 1}`}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Next
                <ChevronRight size={16} />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 px-3.5 py-2 text-sm font-medium text-slate-400">
                Next
                <ChevronRight size={16} />
              </span>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
