"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search, Trash2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";

type Blog = {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
};

const PAGE_SIZE = 12;

function isUnconfiguredRemote(src: string) {
  return (
    src.startsWith("http") &&
    !src.includes("utfs.io") &&
    !src.includes("ufs.sh")
  );
}

export default function ManageBlogs() {
  const { showToast } = useToast();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const fetchBlogs = useCallback(async () => {
    const res = await fetch("/api/blogs");
    const data = await res.json();
    setBlogs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/blogs")
      .then((res) => res.json())
      .then((data) => {
        if (active) setBlogs(Array.isArray(data) ? data : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredBlogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return blogs;
    return blogs.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        (b.description && b.description.toLowerCase().includes(q))
    );
  }, [blogs, search]);

  const totalPages = Math.max(1, Math.ceil(filteredBlogs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleBlogs = filteredBlogs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  async function handleDelete(id: string) {
    if (!id) return;
    if (!confirm("Delete this blog?")) return;

    const res = await fetch(`/api/admin/blogs/${id}`, {
      method: "DELETE",
    });

    if (res.ok) {
      showToast("Blog deleted", "success");
      fetchBlogs();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "Delete failed", "error");
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto text-slate-900 dark:text-white">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Manage Blogs</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {filteredBlogs.length} articles • Page {currentPage} of {totalPages}
          </p>
        </div>
        <Link
          href="/admin/blogs/new"
          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
        >
          <Plus size={16} />
          New Blog
        </Link>
      </div>

      <div className="relative max-w-md mb-6">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search blogs..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
            />
          ))}
        </div>
      ) : visibleBlogs.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">No blogs available</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleBlogs.map((blog) => {
            const src = blog.image || "/product-placeholder.svg";
            return (
              <div
                key={blog.id}
                className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs bg-white dark:bg-slate-900 flex flex-col justify-between"
              >
                <div>
                  <div className="w-full h-44 flex justify-center items-center bg-slate-100 dark:bg-slate-950 rounded-xl mb-4 p-3 overflow-hidden">
                    <Image
                      src={src}
                      alt={blog.title}
                      width={300}
                      height={160}
                      unoptimized={isUnconfiguredRemote(src)}
                      className="max-h-36 w-auto object-contain rounded"
                    />
                  </div>
                  <h2 className="text-base font-semibold line-clamp-2">
                    {blog.title}
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400 text-sm mt-2 line-clamp-3">
                    {blog.description ?? "No description"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(blog.id)}
                  className="mt-4 inline-flex items-center gap-1.5 w-fit bg-red-600 text-white px-3.5 py-2 rounded-xl text-xs font-semibold hover:bg-red-700"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm disabled:opacity-40"
          >
            <ChevronLeft size={16} />
            Prev
          </button>
          <span className="text-sm font-medium px-3 tabular-nums">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm disabled:opacity-40"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
