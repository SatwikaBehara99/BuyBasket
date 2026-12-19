"use client";

import { useCallback, useEffect, useState } from "react";
import { FolderTree, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  active: boolean;
}

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to add category", "error");
      return;
    }
    setName("");
    setDescription("");
    showToast("Category created", "success");
    loadCategories();
  };

  const toggleActive = async (cat: CategoryItem) => {
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !cat.active }),
    });
    if (res.ok) {
      showToast("Category status updated", "success");
      loadCategories();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Category deleted", "info");
      loadCategories();
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto text-slate-900 dark:text-white space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2.5">
          <FolderTree className="text-blue-600" /> Category Management
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage storefront product categories and visibility.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 grid md:grid-cols-3 gap-4"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category Name (e.g. Organic)"
          required
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        />
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-2.5 text-sm font-semibold flex items-center justify-center gap-2"
        >
          <Plus size={16} /> Add Category
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500">Loading categories...</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div>
                <h2 className="font-bold text-base">{cat.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Slug: {cat.slug}
                </p>
                {cat.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {cat.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleActive(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    cat.active
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {cat.active ? "Active" : "Hidden"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  aria-label={`Delete ${cat.name}`}
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
