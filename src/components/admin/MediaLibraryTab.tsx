"use client";

import React, { useState } from "react";
import { Check, Copy, Trash2 } from "lucide-react";
import { STORAGE_FOLDER_OPTIONS } from "@/lib/storage/mediaUrls";

export interface AdminMediaRecord {
  id: string;
  storage_path: string;
  public_url: string;
  folder: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number | null;
  is_transparent: boolean;
  referenceCount: number;
}

export function MediaLibraryTab({
  assets,
  onChanged,
}: {
  assets: AdminMediaRecord[];
  onChanged: () => void;
}) {
  const [folderFilter, setFolderFilter] = useState("all");
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleAssets =
    folderFilter === "all"
      ? assets
      : assets.filter((a) => a.folder === folderFilter);

  const copyUrl = async (url: string, sp: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedPath(sp);
    window.setTimeout(() => setCopiedPath(null), 1500);
  };

  const handleDelete = async (asset: AdminMediaRecord) => {
    setError(null);
    if (!window.confirm(`Delete "${asset.storage_path}" from Supabase Storage?`)) {
      return;
    }
    const res = await fetch("/api/admin/media", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storagePath: asset.storage_path }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Cannot delete image.");
      return;
    }
    onChanged();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFolderFilter("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
            folderFilter === "all"
              ? "bg-[#22211E] text-white"
              : "border border-[#22211E]/15 bg-white text-[#4C4740]"
          }`}
        >
          All ({assets.length})
        </button>
        {STORAGE_FOLDER_OPTIONS.map((folder) => {
          const count = assets.filter((a) => a.folder === folder).length;
          return (
            <button
              key={folder}
              type="button"
              onClick={() => setFolderFilter(folder)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                folderFilter === folder
                  ? "bg-[#22211E] text-white"
                  : "border border-[#22211E]/15 bg-white text-[#4C4740]"
              }`}
            >
              {folder}/ ({count})
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {visibleAssets.map((a) => (
          <div
            key={a.storage_path}
            className="flex flex-col overflow-hidden rounded-xl border border-[#22211E]/12 bg-white"
          >
            <div className="relative aspect-[4/3] w-full bg-[#FAF7F2]">
              <img
                src={a.public_url}
                alt={a.file_name}
                loading="lazy"
                className={`h-full w-full ${
                  a.is_transparent ? "object-contain p-2" : "object-cover"
                }`}
              />
              <span className="absolute left-2 top-2 rounded bg-[#22211E]/80 px-1.5 py-0.5 text-[10px] text-white">
                {a.folder}/
              </span>
            </div>
            <div className="flex flex-1 flex-col justify-between p-2.5 text-[11px]">
              <div>
                <p className="truncate font-medium text-[#22211E]" title={a.file_name}>
                  {a.file_name}
                </p>
                <p className="mt-0.5 text-[#6B665E]">
                  {a.referenceCount > 0
                    ? `Used by ${a.referenceCount} item(s)`
                    : "Unreferenced"}
                  {a.file_size_bytes
                    ? ` · ${Math.round(a.file_size_bytes / 1024)} KB`
                    : ""}
                </p>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-[#22211E]/10 pt-2">
                <button
                  type="button"
                  onClick={() => copyUrl(a.public_url, a.storage_path)}
                  className="inline-flex items-center gap-1 text-[#9A5337] hover:underline"
                >
                  {copiedPath === a.storage_path ? (
                    <>
                      <Check className="h-3 w-3" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy URL
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(a)}
                  disabled={a.referenceCount > 0}
                  title={
                    a.referenceCount > 0
                      ? "Referenced images cannot be deleted"
                      : "Delete unreferenced image"
                  }
                  className="rounded p-1 text-[#6B665E] hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
