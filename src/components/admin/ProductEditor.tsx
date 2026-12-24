"use client";

import React, { useState } from "react";
import { ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import { optimizeImageForUpload } from "@/lib/storage/optimizeImage";
import { getStorageFolderForCategory } from "@/lib/storage/mediaUrls";

export interface AdminCollectionOption {
  slug: string;
  title: string;
}

export interface ProductImageItem {
  url: string;
  storagePath?: string;
  isTransparent?: boolean;
  altText?: string;
}

export interface AdminProductRecord {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  discounted_price: number | null;
  collection_slug: string;
  category: string;
  subcategory: string;
  product_type: string;
  sizes: string[];
  colors: Array<{ name: string; hex: string }>;
  fabric: string;
  craft: string;
  occasion: string;
  pattern: string;
  sleeve_length: string;
  badge: string | null;
  is_new_arrival: boolean;
  is_featured: boolean;
  show_on_rack: boolean;
  rack_label: string | null;
  rack_size: "full" | "medium" | "short";
  status: "draft" | "published";
  primary_image_url: string;
  is_transparent: boolean;
  product_images?: Array<{
    url: string;
    storage_path: string;
    is_primary: boolean;
    is_transparent: boolean;
    sort_order: number;
  }>;
}

const DEFAULT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];

const PRESET_COLORS = [
  { name: "Black", hex: "#1B1B1B" },
  { name: "White", hex: "#F7F5F0" },
  { name: "Red", hex: "#A81C24" },
  { name: "Pink", hex: "#D46A84" },
  { name: "Blue", hex: "#1E3F72" },
  { name: "Green", hex: "#1F5E3B" },
  { name: "Yellow", hex: "#E3A71E" },
  { name: "Ivory", hex: "#EDE6D6" },
  { name: "Maroon", hex: "#6B1222" },
  { name: "Gold", hex: "#C89B3C" },
];

const DEFAULT_COLLECTION_OPTIONS: AdminCollectionOption[] = [
  { slug: "kurtis", title: "Kurtis" },
  { slug: "straight-kurtis", title: "Straight Kurtis" },
  { slug: "frock-kurtis", title: "Frock Kurtis" },
  { slug: "lyra-cut", title: "Lyra Cut" },
  { slug: "sarees", title: "Sarees" },
  { slug: "light-sarees", title: "Light Sarees" },
  { slug: "heavy-sarees", title: "Heavy Sarees" },
  { slug: "suits", title: "Suits" },
  { slug: "straight-suits", title: "Straight Suits" },
  { slug: "frock-suits", title: "Frock Suits" },
  { slug: "anarkali-suits", title: "Anarkali Suits" },
  { slug: "blouses", title: "Blouses" },
  { slug: "woolen-blouses", title: "Woolen Blouses" },
  { slug: "cardigans", title: "Cardigans" },
  { slug: "gowns", title: "Gowns" },
  { slug: "corset", title: "Corset" },
  { slug: "night-gowns", title: "Night Gowns" },
  { slug: "beauty-accessories", title: "Beauty & Accessories (Accessories / Jewellery)" },
  { slug: "innerwear-essentials", title: "Innerwear & Essentials" },
  { slug: "socks", title: "Socks" },
];

interface ProductEditorProps {
  collections: AdminCollectionOption[];
  initialProduct?: AdminProductRecord | null;
  onSaved: () => void;
  onCancel?: () => void;
}

export function ProductEditor({
  collections,
  initialProduct,
  onSaved,
  onCancel,
}: ProductEditorProps) {
  const collectionOptions =
    collections.length > 0 ? collections : DEFAULT_COLLECTION_OPTIONS;

  const initialImages: ProductImageItem[] = initialProduct?.product_images?.length
    ? [...initialProduct.product_images]
        .sort((a, b) => (a.is_primary === b.is_primary ? a.sort_order - b.sort_order : a.is_primary ? -1 : 1))
        .map((img) => ({
          url: img.url,
          storagePath: img.storage_path,
          isTransparent: img.is_transparent,
        }))
    : initialProduct?.primary_image_url
      ? [
          {
            url: initialProduct.primary_image_url,
            isTransparent: initialProduct.is_transparent,
          },
        ]
      : [];

  const [name, setName] = useState(initialProduct?.name ?? "");
  const [subtitle, setSubtitle] = useState(initialProduct?.subtitle ?? "");
  const [description, setDescription] = useState(initialProduct?.description ?? "");
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [discountedPrice, setDiscountedPrice] = useState(
    initialProduct?.discounted_price ? String(initialProduct.discounted_price) : ""
  );
  const [collectionSlug, setCollectionSlug] = useState(
    initialProduct?.collection_slug ?? collectionOptions[0]?.slug ?? "kurtis"
  );
  const [productType, setProductType] = useState(
    initialProduct?.product_type ?? ""
  );
  const [fabric, setFabric] = useState(initialProduct?.fabric ?? "");
  const [craft, setCraft] = useState(initialProduct?.craft ?? "");
  const [occasion, setOccasion] = useState(initialProduct?.occasion ?? "Festive");
  const [pattern, setPattern] = useState(initialProduct?.pattern ?? "Floral");
  const [sleeveLength, setSleeveLength] = useState(
    initialProduct?.sleeve_length ?? "Three-Quarter Sleeves"
  );
  const [badge, setBadge] = useState(initialProduct?.badge ?? "");

  const [sizes, setSizes] = useState<string[]>(
    initialProduct?.sizes?.length ? initialProduct.sizes : ["S", "M", "L", "XL"]
  );
  const [customSize, setCustomSize] = useState("");

  const [colors, setColors] = useState<Array<{ name: string; hex: string }>>(
    initialProduct?.colors?.length
      ? initialProduct.colors
      : [{ name: "Pink", hex: "#D46A84" }]
  );
  const [customColorName, setCustomColorName] = useState("");
  const [customColorHex, setCustomColorHex] = useState("#9A5337");

  const [isNewArrival, setIsNewArrival] = useState(
    initialProduct?.is_new_arrival ?? false
  );
  const [isFeatured, setIsFeatured] = useState(
    initialProduct?.is_featured ?? false
  );
  const [showOnRack, setShowOnRack] = useState(
    initialProduct?.show_on_rack ?? false
  );
  const [rackLabel, setRackLabel] = useState(initialProduct?.rack_label ?? "");
  const [rackSize, setRackSize] = useState<"full" | "medium" | "short">(
    initialProduct?.rack_size ?? "full"
  );
  const [status, setStatus] = useState<"published" | "draft">(
    initialProduct?.status ?? "published"
  );

  const [images, setImages] = useState<ProductImageItem[]>(initialImages);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const selectedCollection = collectionOptions.find(
    (c) => c.slug === collectionSlug
  );

  const uploadFiles = async (fileList: FileList | null, replaceIdx?: number) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setInfoMessage(null);
    setUploading(true);

    const allowed = new Set(["image/avif", "image/webp", "image/png", "image/jpeg"]);
    const folder = getStorageFolderForCategory(collectionSlug);

    try {
      const uploadedItems: ProductImageItem[] = [];
      for (const rawFile of Array.from(fileList)) {
        if (!allowed.has(rawFile.type)) {
          throw new Error(
            `${rawFile.name}: Unsupported type. Please choose AVIF, WebP, PNG, or JPEG.`
          );
        }
        if (rawFile.size > 5 * 1024 * 1024) {
          throw new Error(`${rawFile.name}: File exceeds 5 MB limit.`);
        }

        const opt = await optimizeImageForUpload(rawFile, 1400);
        const fd = new FormData();
        fd.append("file", opt.file);
        fd.append("folder", folder);
        fd.append("isTransparent", String(opt.isTransparent));

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || `Upload failed for ${rawFile.name}`);
        }

        uploadedItems.push({
          url: json.url,
          storagePath: json.storagePath,
          isTransparent: Boolean(json.isTransparent),
        });
      }

      if (typeof replaceIdx === "number" && uploadedItems[0]) {
        setImages((prev) =>
          prev.map((item, i) => (i === replaceIdx ? uploadedItems[0] : item))
        );
      } else {
        setImages((prev) => [...prev, ...uploadedItems]);
      }
      setInfoMessage(
        `Uploaded ${uploadedItems.length} optimized image(s) to ${folder}/.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const toggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const addCustomSize = () => {
    const val = customSize.trim();
    if (!val) return;
    if (!sizes.includes(val)) setSizes((prev) => [...prev, val]);
    setCustomSize("");
  };

  const toggleColor = (preset: { name: string; hex: string }) => {
    setColors((prev) =>
      prev.some((c) => c.name.toLowerCase() === preset.name.toLowerCase())
        ? prev.filter((c) => c.name.toLowerCase() !== preset.name.toLowerCase())
        : [...prev, preset]
    );
  };

  const addCustomColor = () => {
    const val = customColorName.trim();
    if (!val) return;
    if (!colors.some((c) => c.name.toLowerCase() === val.toLowerCase())) {
      setColors((prev) => [...prev, { name: val, hex: customColorHex }]);
    }
    setCustomColorName("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (images.length === 0) {
      setError("Please upload at least one product image.");
      return;
    }

    setSaving(true);
    try {
      const categoryLabel =
        selectedCollection?.title?.split(" (")[0] || collectionSlug;

      const payload = {
        name,
        subtitle,
        description,
        price: Number(price),
        discountedPrice: discountedPrice ? Number(discountedPrice) : null,
        collectionSlug,
        category: categoryLabel,
        subcategory: categoryLabel,
        productType: productType || categoryLabel,
        fabric,
        craft,
        occasion,
        pattern,
        sleeveLength,
        badge: badge || null,
        sizes,
        colors,
        isNewArrival,
        isFeatured,
        showOnRack,
        rackLabel: showOnRack ? rackLabel || categoryLabel : null,
        rackSize,
        status,
        images,
      };

      const endpoint = initialProduct
        ? `/api/admin/products/${initialProduct.id}`
        : "/api/admin/products";
      const method = initialProduct ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save product.");
      }

      if (!initialProduct) {
        setName("");
        setSubtitle("");
        setDescription("");
        setPrice("");
        setDiscountedPrice("");
        setImages([]);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      {/* A. Product Images */}
      <section className="rounded-xl border border-[#22211E]/12 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-atelier text-xl text-[#22211E]">
              A. Product Images
            </h3>
            <p className="text-xs text-[#6B665E]">
              Upload one or multiple images (auto-optimized to AVIF/WebP; PNG transparency preserved). Folder:{" "}
              <span className="font-medium text-[#9A5337]">
                {getStorageFolderForCategory(collectionSlug)}/
              </span>
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#22211E] px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-white transition hover:bg-[#9A5337]">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? "Optimizing & Uploading..." : "Upload Images"}</span>
            <input
              type="file"
              accept="image/avif,image/webp,image/png,image/jpeg"
              multiple
              disabled={uploading}
              onChange={(e) => {
                uploadFiles(e.target.files);
                e.target.value = "";
              }}
              className="hidden"
            />
          </label>
        </div>

        {images.length === 0 ? (
          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#22211E]/15 bg-[#FAF7F2]/60 py-10 text-center transition hover:border-[#9A5337]/50">
            <ImagePlus className="h-8 w-8 text-[#9A5337]" />
            <p className="mt-2 text-sm font-medium text-[#22211E]">
              Click to select clothing photos (AVIF, WebP, PNG, JPG · max 5 MB)
            </p>
            <input
              type="file"
              accept="image/avif,image/webp,image/png,image/jpeg"
              multiple
              disabled={uploading}
              onChange={(e) => {
                uploadFiles(e.target.files);
                e.target.value = "";
              }}
              className="hidden"
            />
          </label>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {images.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className="relative overflow-hidden rounded-xl border border-[#22211E]/12 bg-[#FAF7F2]"
              >
                <div className="aspect-[3/4] w-full overflow-hidden">
                  <img
                    src={img.url}
                    alt={`Preview ${idx + 1}`}
                    className={`h-full w-full ${
                      img.isTransparent ? "object-contain p-2" : "object-cover object-top"
                    }`}
                  />
                </div>
                {idx === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-[#22211E]/85 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">
                    Primary
                  </span>
                )}
                <div className="flex items-center justify-between gap-1 border-t border-[#22211E]/10 bg-white px-2 py-1.5">
                  <label className="cursor-pointer text-[11px] font-medium text-[#9A5337] hover:underline">
                    Replace
                    <input
                      type="file"
                      accept="image/avif,image/webp,image/png,image/jpeg"
                      disabled={uploading}
                      onChange={(e) => {
                        uploadFiles(e.target.files, idx);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove image"
                    className="rounded p-1 text-[#6B665E] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* B & E. Collection/Category + Product Info */}
      <section className="rounded-xl border border-[#22211E]/12 bg-white p-5 sm:p-6">
        <h3 className="font-atelier text-xl text-[#22211E]">
          B &amp; E. Category Assignment &amp; Product Information
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Collection / Category *
            </label>
            <select
              value={collectionSlug}
              onChange={(e) => setCollectionSlug(e.target.value)}
              required
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            >
              {collectionOptions.map((col) => (
                <option key={col.slug} value={col.slug}>
                  {col.title}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#6B665E]">
              Product will strictly appear in this collection &amp; matching searches.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jaipur Indigo Embroidered Kurti"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Product Price (INR) *
            </label>
            <input
              type="number"
              required
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="2950"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Discounted Price (Optional INR)
            </label>
            <input
              type="number"
              min={0}
              value={discountedPrice}
              onChange={(e) => setDiscountedPrice(e.target.value)}
              placeholder="2450"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Product Type
            </label>
            <input
              type="text"
              value={productType}
              onChange={(e) => setProductType(e.target.value)}
              placeholder="Straight Cut / Handloom Drape / Embroidered Set"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Short editorial tagline"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Product Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Craft, silhouette details, styling notes..."
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Fabric
            </label>
            <input
              type="text"
              value={fabric}
              onChange={(e) => setFabric(e.target.value)}
              placeholder="Pure Cotton / Chanderi Silk / Organza"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Artisanal Craft
            </label>
            <input
              type="text"
              value={craft}
              onChange={(e) => setCraft(e.target.value)}
              placeholder="Resham Embroidery / Zari Border"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Occasion
            </label>
            <input
              type="text"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              placeholder="Everyday / Festive / Bridal"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Pattern &amp; Print
            </label>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Floral / Solid with Zari / Ikat"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Sleeve Length
            </label>
            <input
              type="text"
              value={sleeveLength}
              onChange={(e) => setSleeveLength(e.target.value)}
              placeholder="Three-Quarter Sleeves / Full Sleeves / N/A"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
              Badge Label (Optional)
            </label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="Ajmer Bestseller / Festive Edit"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
          </div>
        </div>
      </section>

      {/* C & D. Sizes & Colours */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#22211E]/12 bg-white p-5 sm:p-6">
          <h3 className="font-atelier text-xl text-[#22211E]">
            C. Available Sizes
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from(new Set([...DEFAULT_SIZES, ...sizes])).map((size) => {
              const active = sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-[#22211E] bg-[#22211E] text-white"
                      : "border-[#22211E]/20 bg-white text-[#302D29] hover:border-[#9A5337]"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              placeholder="Custom size (e.g. 38, 40, Unstitched)"
              className="flex-1 rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={addCustomSize}
              className="inline-flex items-center gap-1 rounded-lg border border-[#22211E]/20 px-3 py-2 text-xs font-medium hover:border-[#9A5337]"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#22211E]/12 bg-white p-5 sm:p-6">
          <h3 className="font-atelier text-xl text-[#22211E]">
            D. Available Colours
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESET_COLORS.map((preset) => {
              const active = colors.some(
                (c) => c.name.toLowerCase() === preset.name.toLowerCase()
              );
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => toggleColor(preset)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-[#9A5337] bg-[#FAF7F2] text-[#22211E] ring-1 ring-[#9A5337]"
                      : "border-[#22211E]/20 bg-white text-[#302D29]"
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-[#22211E]/25"
                    style={{ backgroundColor: preset.hex }}
                  />
                  {preset.name}
                </button>
              );
            })}
          </div>
          {colors.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {colors.map((c) => (
                <span
                  key={c.name}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F2ECE1] px-2.5 py-1 text-[11px] text-[#22211E]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-[#22211E]/20"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                  <button
                    type="button"
                    onClick={() =>
                      setColors((prev) => prev.filter((item) => item.name !== c.name))
                    }
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="mt-4 flex items-center gap-2">
            <input
              type="color"
              value={customColorHex}
              onChange={(e) => setCustomColorHex(e.target.value)}
              aria-label="Pick custom colour swatch"
              className="h-8 w-10 cursor-pointer rounded border border-[#22211E]/20 bg-white p-0.5"
            />
            <input
              type="text"
              value={customColorName}
              onChange={(e) => setCustomColorName(e.target.value)}
              placeholder="Other colour name (e.g. Emerald)"
              className="flex-1 rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={addCustomColor}
              className="inline-flex items-center gap-1 rounded-lg border border-[#22211E]/20 px-3 py-2 text-xs font-medium hover:border-[#9A5337]"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </div>
      </section>

      {/* Storefront Placement & Publication Status */}
      <section className="rounded-xl border border-[#22211E]/12 bg-white p-5 sm:p-6">
        <h3 className="font-atelier text-xl text-[#22211E]">
          Storefront Placement &amp; Publication
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#22211E]/15 px-3.5 py-2.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={isNewArrival}
              onChange={(e) => setIsNewArrival(e.target.checked)}
              className="h-4 w-4 accent-[#9A5337]"
            />
            New Arrival Toggle
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#22211E]/15 px-3.5 py-2.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#9A5337]"
            />
            Featured Product Toggle
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#22211E]/15 px-3.5 py-2.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={showOnRack}
              onChange={(e) => setShowOnRack(e.target.checked)}
              className="h-4 w-4 accent-[#9A5337]"
            />
            Show on Hanging Rack
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "published" | "draft")}
            aria-label="Publication status"
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2 text-xs font-medium"
          >
            <option value="published">Published (Live on Store)</option>
            <option value="draft">Draft (Hidden from Store)</option>
          </select>
        </div>

        {showOnRack && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
                Hanging Rack Pill Label
              </label>
              <input
                type="text"
                value={rackLabel}
                onChange={(e) => setRackLabel(e.target.value)}
                placeholder="e.g. Kurtis / Suits / Sarees"
                className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]">
                Hanging Rack Height
              </label>
              <select
                value={rackSize}
                onChange={(e) =>
                  setRackSize(e.target.value as "full" | "medium" | "short")
                }
                className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2 text-xs"
              >
                <option value="full">Full Length (Suits, Kurtis, Sarees, Gowns)</option>
                <option value="medium">Medium Length (Cardigans)</option>
                <option value="short">Short Top (Blouses)</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {infoMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {infoMessage}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#22211E]/20 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#22211E] hover:bg-[#F2ECE1]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving || uploading}
          className="rounded-full bg-[#22211E] px-8 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF7F2] transition hover:bg-[#9A5337] disabled:opacity-60"
        >
          {saving
            ? "Saving..."
            : initialProduct
              ? "Save Product Changes"
              : "Save & Publish Product"}
        </button>
      </div>
    </form>
  );
}
