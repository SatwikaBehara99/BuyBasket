"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { useUploadThing } from "@/utils/uploadthing";
import { categories } from "@/lib/categories";
import { useToast } from "@/context/ToastContext";

type VariantForm = {
  variantName: string;
  sku: string;
  color: string;
  size: string;
  price: string;
  stock: string;
  image: string;
};

export default function AddProductPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { startUpload } = useUploadThing("variantImage");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [brand, setBrand] = useState("");
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState("ACTIVE");
  const [productImage, setProductImage] = useState("");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [subSubCategory, setSubSubCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [variants, setVariants] = useState<VariantForm[]>([
    {
      variantName: "",
      sku: "",
      color: "",
      size: "",
      price: "",
      stock: "",
      image: "",
    },
  ]);

  async function handleUpload(file: File) {
    try {
      const res = await startUpload([file]);
      const uploadedUrl = res?.[0]?.ufsUrl || res?.[0]?.url;
      if (uploadedUrl) {
        setProductImage(uploadedUrl);
        showToast("Image uploaded successfully", "success");
      }
    } catch {
      showToast("Image upload failed", "error");
    }
  }

  function updateVariant(
    index: number,
    field: keyof VariantForm,
    value: string
  ) {
    setVariants((prev) =>
      prev.map((v, idx) => (idx === index ? { ...v, [field]: value } : v))
    );
  }

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      {
        variantName: "",
        sku: "",
        color: "",
        size: "",
        price: "",
        stock: "",
        image: "",
      },
    ]);
  }

  async function createProduct() {
    if (!name.trim()) {
      showToast("Product name is required", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          brand,
          featured,
          status,
          category,
          subcategory: subCategory,
          subSubCategory,
          variants: variants.map((v, i) => ({
            name: v.variantName || `Variant ${i + 1}`,
            sku: v.sku,
            color: v.color,
            size: v.size,
            price: Number(v.price),
            stock: Number(v.stock),
            image: v.image || productImage || "/product-placeholder.svg",
          })),
        }),
      });

      if (res.ok) {
        showToast("Product created!", "success");
        router.push("/admin/products");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Failed to create product", "error");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const selectedCategory = categories.find((c) => c.name === category);
  const selectedSubcategory = selectedCategory?.sub.find(
    (s) => s.name === subCategory
  );

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto text-slate-900 dark:text-white">
      <h1 className="text-3xl font-bold mb-8">Add Product</h1>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 mb-6 space-y-4">
        <h2 className="text-xl font-semibold">Product Details</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Product Name"
          className="w-full border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
        />
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          className="w-full border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
        />
        <input
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          placeholder="Brand (Apple, Nike, BuyBasket...)"
          className="w-full border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
        />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Categories</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSubCategory("");
              setSubSubCategory("");
            }}
            className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
          >
            <option value="">Select Category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={subCategory}
            onChange={(e) => {
              setSubCategory(e.target.value);
              setSubSubCategory("");
            }}
            className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
          >
            <option value="">Select Subcategory</option>
            {selectedCategory?.sub.map((sub) => (
              <option key={sub.id} value={sub.name}>
                {sub.name}
              </option>
            ))}
          </select>

          <select
            value={subSubCategory}
            onChange={(e) => setSubSubCategory(e.target.value)}
            className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
          >
            <option value="">Select Child Category</option>
            {selectedSubcategory?.sub.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Product Options</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block mb-2 text-sm font-medium">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
          <label className="flex items-center gap-3 mt-6">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <span className="font-medium">Featured Product</span>
          </label>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Product Image</h2>
        <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
          <UploadCloud size={38} className="text-slate-500 mb-2" />
          <p className="text-sm text-slate-500">Upload Product Image</p>
          <input
            type="file"
            className="hidden"
            onChange={(e) =>
              e.target.files?.[0] && handleUpload(e.target.files[0])
            }
          />
        </label>
        {productImage && (
          <img
            src={productImage}
            alt="Product preview"
            className="mt-4 w-36 h-36 object-cover rounded-xl border"
          />
        )}
      </div>

      <h2 className="text-2xl font-bold mb-4">Product Variants</h2>
      <div className="space-y-4">
        {variants.map((v, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6"
          >
            <h3 className="font-semibold text-base mb-4">Variant {i + 1}</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <input
                value={v.variantName}
                onChange={(e) =>
                  updateVariant(i, "variantName", e.target.value)
                }
                placeholder="Variant Name (e.g. 500g / 256GB)"
                className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
              />
              <input
                value={v.sku}
                onChange={(e) => updateVariant(i, "sku", e.target.value)}
                placeholder="SKU"
                className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
              />
              <input
                value={v.color}
                onChange={(e) => updateVariant(i, "color", e.target.value)}
                placeholder="Color"
                className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
              />
              <input
                value={v.size}
                onChange={(e) => updateVariant(i, "size", e.target.value)}
                placeholder="Size / Storage"
                className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
              />
              <input
                type="number"
                value={v.price}
                onChange={(e) => updateVariant(i, "price", e.target.value)}
                placeholder="Price"
                className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
              />
              <input
                type="number"
                value={v.stock}
                onChange={(e) => updateVariant(i, "stock", e.target.value)}
                placeholder="Stock"
                className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-4 mt-6">
        <button
          type="button"
          onClick={addVariant}
          className="bg-slate-200 dark:bg-slate-700 px-6 py-3 rounded-xl text-sm font-semibold"
        >
          + Add Variant
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={createProduct}
          className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl text-sm font-semibold disabled:opacity-50"
        >
          {submitting ? "Creating..." : "Create Product"}
        </button>
      </div>
    </div>
  );
}
