"use client";

import React, { useState } from "react";
import { Edit3, FolderPlus, Trash2, Upload } from "lucide-react";
import { optimizeImageForUpload } from "@/lib/storage/optimizeImage";

export interface AdminCollectionRecord {
  id: string;
  slug: string;
  title: string;
  banner_title: string;
  description: string;
  banner_image: string;
  subcategories: string[];
  display_order: number;
  is_active: boolean;
  show_as_lifestyle_card: boolean;
  productCount?: number;
}

export function CollectionsManagerTab({
  collections,
  onChanged,
}: {
  collections: AdminCollectionRecord[];
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [bannerTitle, setBannerTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subcategories, setSubcategories] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [showLifestyle, setShowLifestyle] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUploadBanner = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const opt = await optimizeImageForUpload(file, 1400);
      const fd = new FormData();
      fd.append("file", opt.file);
      fd.append("folder", "banners");
      fd.append("isTransparent", String(opt.isTransparent));
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      setBannerImage(json.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setBannerTitle("");
    setDescription("");
    setSubcategories("");
    setBannerImage("");
    setShowLifestyle(false);
  };

  const startEdit = (c: AdminCollectionRecord) => {
    setEditingId(c.id);
    setTitle(c.title);
    setBannerTitle(c.banner_title);
    setDescription(c.description);
    setSubcategories((c.subcategories ?? []).join(", "));
    setBannerImage(c.banner_image);
    setShowLifestyle(c.show_as_lifestyle_card);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title,
        bannerTitle: bannerTitle || title.toUpperCase(),
        description,
        bannerImage,
        subcategories: subcategories
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        showAsLifestyleCard: showLifestyle,
      };
      const res = await fetch(
        editingId ? `/api/admin/collections/${editingId}` : "/api/admin/collections",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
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

  const toggleFlag = async (
    c: AdminCollectionRecord,
    field: "isActive" | "showAsLifestyleCard",
    nextVal: boolean
  ) => {
    await fetch(`/api/admin/collections/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: nextVal }),
    });
    onChanged();
  };

  const handleDelete = async (c: AdminCollectionRecord) => {
    if (!window.confirm(`Delete collection "${c.title}"?`)) return;
    setError(null);
    const res = await fetch(`/api/admin/collections/${c.id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Cannot delete collection.");
      return;
    }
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
            <FolderPlus className="h-4 w-4 text-[#9A5337]" />
            {editingId ? "Edit Collection / Category" : "Create New Collection / Category"}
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
            placeholder="Collection title (e.g. Festive Lehengas)"
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            value={bannerTitle}
            onChange={(e) => setBannerTitle(e.target.value)}
            placeholder="Banner heading (e.g. FESTIVE LEHENGAS)"
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            value={subcategories}
            onChange={(e) => setSubcategories(e.target.value)}
            placeholder="Subcategories (comma separated)"
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm"
          />
          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#22211E]/20 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium hover:border-[#9A5337]">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : bannerImage ? "Replace Banner Image" : "Upload Banner Image"}
              <input
                type="file"
                accept="image/avif,image/webp,image/png,image/jpeg"
                onChange={(e) => handleUploadBanner(e.target.files?.[0])}
                className="hidden"
              />
            </label>
            {bannerImage && (
              <img
                src={bannerImage}
                alt="Collection preview"
                className="h-10 w-16 rounded border border-[#22211E]/15 object-cover"
              />
            )}
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Collection description shown at top of catalog..."
            className="rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3 py-2.5 text-sm sm:col-span-2"
          />
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#22211E]">
            <input
              type="checkbox"
              checked={showLifestyle}
              onChange={(e) => setShowLifestyle(e.target.checked)}
              className="h-4 w-4 accent-[#9A5337]"
            />
            Display in Homepage Lifestyle Cards Row
          </label>
        </div>

        {error && (
          <p className="mt-3 text-xs text-red-600">{error}</p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded-full bg-[#22211E] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white transition hover:bg-[#9A5337] disabled:opacity-60"
          >
            {saving ? "Saving..." : editingId ? "Update Collection" : "Add Collection"}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {collections.map((c) => (
          <div
            key={c.id}
            className="flex items-start justify-between gap-4 rounded-xl border border-[#22211E]/12 bg-white p-4"
          >
            <div className="flex min-w-0 items-start gap-3">
              {c.banner_image && (
                <img
                  src={c.banner_image}
                  alt={c.title}
                  className="h-14 w-14 shrink-0 rounded-lg border border-[#22211E]/10 bg-[#FAF7F2] object-contain p-1"
                />
              )}
              <div className="min-w-0">
                <h4 className="font-atelier truncate text-base text-[#22211E]">
                  {c.title}
                </h4>
                <p className="text-[11px] text-[#6B665E]">
                  /collections/{c.slug} · {c.productCount ?? 0} product(s)
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFlag(c, "isActive", !c.is_active)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                      c.is_active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {c.is_active ? "Active" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleFlag(c, "showAsLifestyleCard", !c.show_as_lifestyle_card)
                    }
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                      c.show_as_lifestyle_card
                        ? "bg-[#9A5337]/15 text-[#9A5337]"
                        : "bg-[#FAF7F2] text-[#6B665E]"
                    }`}
                  >
                    {c.show_as_lifestyle_card ? "Lifestyle Card" : "Standard"}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => startEdit(c)}
                aria-label={`Edit ${c.title}`}
                className="rounded-lg p-1.5 text-[#6B665E] hover:bg-[#FAF7F2] hover:text-[#22211E]"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c)}
                aria-label={`Delete ${c.title}`}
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
