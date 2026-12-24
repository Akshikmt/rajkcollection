"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2, Upload } from "lucide-react";
import { optimizeImageForUpload } from "@/lib/storage/optimizeImage";

export interface AdminBannerRecord {
  id: string;
  title: string;
  description: string;
  placement: "promo_carousel" | "hero_background" | "hero_wardrobe" | "about_section";
  image_url: string;
  storage_path: string;
  alt_text: string;
  link_href: string | null;
  display_order: number;
  is_active: boolean;
}

const PLACEMENTS = [
  { value: "promo_carousel", label: "Homepage Promotional Carousel" },
  { value: "hero_background", label: "Hero Courtyard Background" },
  { value: "hero_wardrobe", label: "Hero Wardrobe Visual" },
  { value: "about_section", label: "About Section Image" },
] as const;

export function BannersManagerTab({
  banners,
  onChanged,
}: {
  banners: AdminBannerRecord[];
  onChanged: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [placement, setPlacement] =
    useState<AdminBannerRecord["placement"]>("promo_carousel");
  const [linkHref, setLinkHref] = useState("/collections/all");
  const [displayOrder, setDisplayOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState("");
  const [storagePath, setStoragePath] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const opt = await optimizeImageForUpload(file, 1920);
      const fd = new FormData();
      fd.append("file", opt.file);
      fd.append("folder", placement === "promo_carousel" ? "banners" : "site");
      fd.append("isTransparent", String(opt.isTransparent));
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Banner upload failed");
      setImageUrl(json.url);
      setStoragePath(json.storagePath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setPlacement("promo_carousel");
    setLinkHref("/collections/all");
    setDisplayOrder(String(banners.filter((b) => b.placement === "promo_carousel").length + 1));
    setIsActive(true);
    setImageUrl("");
    setStoragePath("");
  };

  const startEdit = (b: AdminBannerRecord) => {
    setEditingId(b.id);
    setTitle(b.title);
    setDescription(b.description);
    setPlacement(b.placement);
    setLinkHref(b.link_href ?? "");
    setDisplayOrder(String(b.display_order));
    setIsActive(b.is_active);
    setImageUrl(b.image_url);
    setStoragePath(b.storage_path);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) {
      setError("Please upload a banner image.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        editingId ? `/api/admin/banners/${editingId}` : "/api/admin/banners",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description,
            placement,
            imageUrl,
            storagePath,
            altText: title,
            linkHref: linkHref || null,
            displayOrder: Number(displayOrder) || 1,
            isActive,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b: AdminBannerRecord) => {
    await fetch(`/api/admin/banners/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !b.is_active }),
    });
    onChanged();
  };

  const shiftOrder = async (b: AdminBannerRecord, delta: number) => {
    const nextOrder = Math.max(1, b.display_order + delta);
    await fetch(`/api/admin/banners/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayOrder: nextOrder }),
    });
    onChanged();
  };

  const handleDelete = async (b: AdminBannerRecord) => {
    if (!window.confirm(`Delete banner "${b.title}"?`)) return;
    await fetch(`/api/admin/banners/${b.id}`, { method: "DELETE" });
    onChanged();
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#22211E]/12 bg-white p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-atelier flex items-center gap-2 text-xl text-[#22211E]">
            <Plus className="h-4 w-4 text-[#9A5337]" />
            {editingId ? "Edit / Replace Banner" : "Upload Promotional Banner"}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-[#9A5337] hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Banner title"
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
          />
          <select
            value={placement}
            onChange={(e) =>
              setPlacement(e.target.value as AdminBannerRecord["placement"])
            }
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
          >
            {PLACEMENTS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short banner description"
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={linkHref}
              onChange={(e) => setLinkHref(e.target.value)}
              placeholder="Click URL (optional)"
              className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
            <input
              type="number"
              min={1}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              placeholder="Order"
              className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#22211E] px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[#9A5337]">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : imageUrl ? "Replace Image" : "Choose Banner Image"}
              <input
                type="file"
                accept="image/avif,image/webp,image/png,image/jpeg"
                onChange={(e) => handleUpload(e.target.files?.[0])}
                className="hidden"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#9A5337]"
              />
              Active on Website
            </label>
          </div>

          {imageUrl && (
            <div className="overflow-hidden rounded-xl border border-[#22211E]/15 bg-[#FAF7F2] sm:col-span-2">
              <img
                src={imageUrl}
                alt="Banner preview"
                className="max-h-44 w-full object-cover"
              />
            </div>
          )}
        </div>

        {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded-full bg-[#22211E] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[#9A5337] disabled:opacity-60"
          >
            {saving ? "Saving..." : editingId ? "Update Banner" : "Save Banner"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {banners.map((b) => (
          <div
            key={b.id}
            className="flex flex-col gap-4 rounded-xl border border-[#22211E]/12 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-4">
              <img
                src={b.image_url}
                alt={b.title}
                className="h-16 w-28 shrink-0 rounded-lg border border-[#22211E]/10 bg-[#FAF7F2] object-cover"
              />
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#9A5337]">
                  {b.placement.replace("_", " ")} · Order #{b.display_order}
                </p>
                <h4 className="font-atelier text-lg text-[#22211E]">{b.title}</h4>
                {b.description && (
                  <p className="text-xs text-[#6B665E]">{b.description}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftOrder(b, -1)}
                aria-label="Move order up"
                className="rounded-lg border border-[#22211E]/15 p-1.5 hover:bg-[#FAF7F2]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => shiftOrder(b, 1)}
                aria-label="Move order down"
                className="rounded-lg border border-[#22211E]/15 p-1.5 hover:bg-[#FAF7F2]"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => toggleActive(b)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                  b.is_active
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-stone-200 text-stone-700"
                }`}
              >
                {b.is_active ? "Active" : "Inactive"}
              </button>
              <button
                type="button"
                onClick={() => startEdit(b)}
                aria-label={`Edit ${b.title}`}
                className="rounded-lg p-1.5 text-[#6B665E] hover:bg-[#FAF7F2] hover:text-[#22211E]"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(b)}
                aria-label={`Delete ${b.title}`}
                className="rounded-lg p-1.5 text-[#6B665E] hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
