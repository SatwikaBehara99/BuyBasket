"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUploadThing } from "@/utils/uploadthing";
import { Trash2, UploadCloud } from "lucide-react";
import { categories } from "@/lib/categories";
import { useToast } from "@/context/ToastContext";

type VariantForm = {
  id?: string;
  variantName: string;
  sku: string;
  color: string;
  size: string;
  price: string;
  stock: string;
  image: string;
};

interface ProductInput {
  id: string;
  name: string;
  description?: string | null;
  brand?: string | null;
  featured?: boolean;
  status?: string;
  category?: string | null;
  subcategory?: string | null;
  subSubcategory?: string | null;
  variants: {
    id: string;
    name: string;
    sku?: string | null;
    color?: string | null;
    size?: string | null;
    price: number;
    stock: number;
    image?: string | null;
  }[];
}

export default function EditProductForm({
  product,
}: {
  product: ProductInput;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const { startUpload } = useUploadThing("variantImage");

  const [name, setName] = useState(product?.name || "");
  const [description, setDescription] = useState(product?.description || "");
  const [brand, setBrand] = useState(product?.brand || "");
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [status, setStatus] = useState(product?.status || "ACTIVE");
  const [productImage, setProductImage] = useState(
    product?.variants?.[0]?.image || ""
  );
  const [category, setCategory] = useState(product?.category || "");
  const [subCategory, setSubCategory] = useState(product?.subcategory || "");
  const [subSubCategory, setSubSubCategory] = useState(
    product?.subSubcategory || ""
  );
  const [saving, setSaving] = useState(false);

  const [variants, setVariants] = useState<VariantForm[]>(
    (product?.variants || []).map((v) => ({
      id: v.id,
      variantName: v.name || "",
      sku: v.sku || "",
      color: v.color || "",
      size: v.size || "",
      price: String(v.price ?? ""),
      stock: String(v.stock ?? ""),
      image: v.image || "",
    }))
  );

  const selectedCategory = categories.find((c) => c.name === category);
  const selectedSubcategory = selectedCategory?.sub.find(
    (s) => s.name === subCategory
  );

  async function handleUpload(file: File) {
    try {
      const res = await startUpload([file]);
      const uploadedUrl = res?.[0]?.ufsUrl || res?.[0]?.url;
      if (uploadedUrl) {
        setProductImage(uploadedUrl);
        setVariants((prev) =>
          prev.map((v) => ({
            ...v,
            image: uploadedUrl,
          }))
        );
        showToast("Product image uploaded", "success");
      }
    } catch {
      showToast("Image upload failed", "error");
    }
  }

  function updateVariant(
    i: number,
    field: keyof VariantForm,
    value: string
  ) {
    setVariants((prev) =>
      prev.map((item, idx) => (idx === i ? { ...item, [field]: value } : item))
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
        image: productImage || "/product-placeholder.svg",
      },
    ]);
  }

  function deleteVariant(index: number) {
    if (variants.length <= 1) {
      showToast("A product must keep at least one variant", "error");
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  async function saveChanges() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PUT",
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
            id: v.id,
            variantName: v.variantName || `Variant ${i + 1}`,
            sku: v.sku || null,
            color: v.color || null,
            size: v.size || null,
            price: Number(v.price),
            stock: Number(v.stock),
            image: v.image || productImage || "/product-placeholder.svg",
          })),
        }),
      });

      if (res.ok) {
        showToast("Product updated successfully", "success");
        router.push("/admin/products");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Update failed", "error");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 text-slate-900 dark:text-white">
      <h1 className="text-3xl font-bold mb-6">Edit Product</h1>

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Product Name"
        className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 w-full mb-4 bg-white dark:bg-slate-900"
      />

      <input
        value={brand}
        onChange={(e) => setBrand(e.target.value)}
        placeholder="Brand"
        className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 w-full mb-4 bg-white dark:bg-slate-900"
      />

      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description"
        rows={3}
        className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 w-full mb-6 bg-white dark:bg-slate-900"
      />

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <label className="flex items-center gap-3 border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
          />
          Featured Product
        </label>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900"
        >
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setSubCategory("");
            setSubSubCategory("");
          }}
          className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900"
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
          className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900"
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
          className="border border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900"
        >
          <option value="">Select Child Category</option>
          {selectedSubcategory?.sub.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition mb-6">
        <UploadCloud size={36} className="mb-2 text-slate-500" />
        <p className="text-sm text-slate-500">Upload New Product Image</p>
        <input
          type="file"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
        />
      </label>

      {productImage && (
        <img
          src={productImage}
          alt={name}
          className="w-36 h-36 object-cover rounded-xl border mb-8"
        />
      )}

      <h2 className="text-xl font-semibold mb-4">Product Variants</h2>
      {variants.map((v, i) => (
        <div
          key={v.id || i}
          className="border border-slate-200 dark:border-slate-700 rounded-2xl p-5 mb-4 bg-white dark:bg-slate-900"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              value={v.variantName}
              onChange={(e) => updateVariant(i, "variantName", e.target.value)}
              placeholder="Variant Name"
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
              placeholder="Size"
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

          <div className="flex justify-end mt-4">
            <button
              type="button"
              onClick={() => deleteVariant(i)}
              className="flex items-center gap-2 text-sm text-red-500 hover:text-red-600"
            >
              <Trash2 size={16} />
              Remove Variant
            </button>
          </div>
        </div>
      ))}

      <div className="flex gap-4 mt-6">
        <button
          type="button"
          onClick={addVariant}
          className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 px-5 py-3 rounded-xl text-sm font-semibold"
        >
          + Add Variant
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={saveChanges}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl text-sm font-semibold disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
