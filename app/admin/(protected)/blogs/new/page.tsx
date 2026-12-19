"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUploadThing } from "@/utils/uploadthing";
import { useToast } from "@/context/ToastContext";

export default function NewBlogPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { startUpload } = useUploadThing("variantImage");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      showToast("Title and description are required", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, image }),
      });

      if (res.ok) {
        showToast("Blog published", "success");
        router.push("/admin/blogs");
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Error creating blog", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const res = await startUpload([file]);
      const url = res?.[0]?.ufsUrl || res?.[0]?.url;
      if (url) {
        setImage(url);
        showToast("Blog image uploaded", "success");
      } else {
        showToast("Image upload failed", "error");
      }
    } catch {
      showToast("Image upload failed", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-2xl mx-auto text-slate-900 dark:text-white">
      <h1 className="text-2xl font-bold mb-6">Add Blog Post</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          placeholder="Blog Title"
          className="border border-slate-300 dark:border-slate-700 p-3 w-full rounded-xl bg-white dark:bg-slate-900"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <textarea
          rows={5}
          placeholder="Description / Article Content"
          className="border border-slate-300 dark:border-slate-700 p-3 w-full rounded-xl bg-white dark:bg-slate-900"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <div className="border border-slate-300 dark:border-slate-700 p-4 rounded-xl bg-white dark:bg-slate-900">
          <label className="block text-sm font-medium mb-2">
            Cover Image (optional)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                handleImageUpload(e.target.files[0]);
              }
            }}
          />
        </div>

        {uploading && (
          <p className="text-sm text-slate-500">Uploading image...</p>
        )}

        {image && (
          <img
            src={image}
            alt="Blog cover preview"
            className="w-full h-48 object-cover rounded-xl border"
          />
        )}

        <button
          type="submit"
          disabled={saving || uploading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold text-sm disabled:opacity-50"
        >
          {saving ? "Publishing..." : "Create Blog"}
        </button>
      </form>
    </div>
  );
}
