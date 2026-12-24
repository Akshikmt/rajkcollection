"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Edit3,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatINR } from "@/data/products";
import {
  AdminProductRecord,
  ProductEditor,
} from "./ProductEditor";
import {
  AdminCollectionRecord,
  CollectionsManagerTab,
} from "./CollectionsManagerTab";
import {
  AdminBannerRecord,
  BannersManagerTab,
} from "./BannersManagerTab";
import {
  AdminMediaRecord,
  MediaLibraryTab,
} from "./MediaLibraryTab";

type AdminTab =
  | "overview"
  | "add-product"
  | "products"
  | "collections"
  | "banners"
  | "media";

interface AdminDashboardProps {
  adminEmail: string;
  schemaReady: boolean;
  initialProducts: AdminProductRecord[];
  initialCollections: AdminCollectionRecord[];
  initialBanners: AdminBannerRecord[];
  initialMedia: AdminMediaRecord[];
}

export function AdminDashboard({
  adminEmail,
  schemaReady,
  initialProducts,
  initialCollections,
  initialBanners,
  initialMedia,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [products, setProducts] = useState<AdminProductRecord[]>(initialProducts);
  const [collections, setCollections] =
    useState<AdminCollectionRecord[]>(initialCollections);
  const [banners, setBanners] = useState<AdminBannerRecord[]>(initialBanners);
  const [media, setMedia] = useState<AdminMediaRecord[]>(initialMedia);

  const [editingProduct, setEditingProduct] =
    useState<AdminProductRecord | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [pRes, cRes, bRes, mRes] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/admin/collections"),
        fetch("/api/admin/banners"),
        fetch("/api/admin/media"),
      ]);
      if (pRes.ok) setProducts((await pRes.json()).products ?? []);
      if (cRes.ok) setCollections((await cRes.json()).collections ?? []);
      if (bRes.ok) setBanners((await bRes.json()).banners ?? []);
      if (mRes.ok) setMedia((await mRes.json()).assets ?? []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const toggleProductStatus = async (p: AdminProductRecord) => {
    const nextStatus = p.status === "published" ? "draft" : "published";
    await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await refreshAll();
  };

  const deleteProduct = async (p: AdminProductRecord) => {
    if (!window.confirm(`Delete "${p.name}"? Unreferenced images will be removed safely.`)) {
      return;
    }
    await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    await refreshAll();
  };

  const filteredProducts = products.filter((p) => {
    if (
      productCategoryFilter !== "all" &&
      p.collection_slug !== productCategoryFilter
    ) {
      return false;
    }
    if (productSearch.trim()) {
      const q = productSearch.trim().toLowerCase();
      return [p.name, p.category, p.fabric, p.collection_slug]
        .join(" ")
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  const publishedCount = products.filter((p) => p.status === "published").length;
  const activeBannerCount = banners.filter((b) => b.is_active).length;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
    { id: "add-product", label: "Add New Product", icon: PlusCircle },
    { id: "products", label: "Manage Products", icon: Package },
    { id: "collections", label: "Collections & Categories", icon: FolderKanban },
    { id: "banners", label: "Promotional Banners", icon: Sparkles },
    { id: "media", label: "Uploaded Images", icon: ImageIcon },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#22211E]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#22211E]/10 bg-white/95 px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#9A5337]">
              Raj K Collection · Admin Atelier
            </p>
            <h1 className="font-atelier text-xl text-[#22211E] sm:text-2xl">
              Store Management Console
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#6B665E] sm:inline">
              {adminEmail}
            </span>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#22211E]/20 px-3.5 py-1.5 text-xs font-medium hover:border-[#9A5337] hover:text-[#9A5337]"
            >
              <span>View Store</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#22211E] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[#9A5337]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 lg:grid-cols-12">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <nav className="flex flex-wrap gap-1.5 rounded-2xl border border-[#22211E]/12 bg-white p-3 lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setActiveTab(item.id);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition ${
                    active
                      ? "bg-[#22211E] text-white"
                      : "text-[#4C4740] hover:bg-[#FAF7F2] hover:text-[#22211E]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Logout</span>
            </button>
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 lg:col-span-9">
          {!schemaReady && (
            <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h2 className="font-semibold">
                    One-time Supabase SQL Schema &amp; Seed Pending
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed">
                    Storage images are already uploaded to your <code>rajk-media</code> bucket,
                    but PostgreSQL tables have not been created yet. Open your{" "}
                    <strong>Supabase Dashboard → SQL Editor</strong>, run{" "}
                    <code>supabase/schema.sql</code>, and then execute{" "}
                    <code>npm run seed:supabase</code> once in the project terminal.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: "Total Products", val: products.length, sub: `${publishedCount} published` },
                  { label: "Collections", val: collections.length, sub: "Active categories" },
                  { label: "Active Banners", val: activeBannerCount, sub: `${banners.length} total slots` },
                  { label: "Stored Images", val: media.length, sub: "AVIF / WebP in Storage" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[#22211E]/12 bg-white p-5"
                  >
                    <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#8E6D5B]">
                      {stat.label}
                    </p>
                    <p className="font-atelier mt-2 text-3xl text-[#22211E]">
                      {stat.val}
                    </p>
                    <p className="mt-1 text-xs text-[#6B665E]">{stat.sub}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#22211E]/12 bg-white p-6">
                <h2 className="font-atelier text-2xl text-[#22211E]">
                  Quick Actions
                </h2>
                <p className="mt-1 text-xs text-[#6B665E]">
                  New products and banner updates publish directly to your live storefront without rebuilding or redeploying.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("add-product")}
                    className="rounded-full bg-[#22211E] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[#9A5337]"
                  >
                    + Add New Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("banners")}
                    className="rounded-full border border-[#22211E]/20 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] hover:border-[#9A5337]"
                  >
                    Manage Banners
                  </button>
                  <button
                    type="button"
                    onClick={refreshAll}
                    disabled={refreshing}
                    className="rounded-full border border-[#22211E]/20 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] hover:border-[#9A5337]"
                  >
                    {refreshing ? "Refreshing..." : "Refresh Data"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "add-product" && (
            <ProductEditor
              collections={collections.map((c) => ({ slug: c.slug, title: c.title }))}
              onSaved={async () => {
                await refreshAll();
                setActiveTab("products");
              }}
            />
          )}

          {activeTab === "products" && (
            <div className="space-y-5">
              {editingProduct ? (
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-atelier text-2xl text-[#22211E]">
                      Editing: {editingProduct.name}
                    </h2>
                  </div>
                  <ProductEditor
                    collections={collections.map((c) => ({
                      slug: c.slug,
                      title: c.title,
                    }))}
                    initialProduct={editingProduct}
                    onCancel={() => setEditingProduct(null)}
                    onSaved={async () => {
                      setEditingProduct(null);
                      await refreshAll();
                    }}
                  />
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#22211E]/12 bg-white p-4">
                    <div className="relative min-w-[220px] flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B665E]" />
                      <input
                        type="search"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search products by name, fabric, or category..."
                        className="w-full rounded-lg border border-[#22211E]/18 bg-[#FAF7F2]/60 py-2 pl-9 pr-3 text-sm focus:border-[#9A5337] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <select
                      value={productCategoryFilter}
                      onChange={(e) => setProductCategoryFilter(e.target.value)}
                      className="rounded-lg border border-[#22211E]/18 bg-[#FAF7F2]/60 px-3 py-2 text-xs font-medium"
                    >
                      <option value="all">All Categories ({products.length})</option>
                      {collections.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setActiveTab("add-product")}
                      className="rounded-full bg-[#22211E] px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[#9A5337]"
                    >
                      + Add Product
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {filteredProducts.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-[#22211E]/12 bg-white p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={p.primary_image_url}
                            alt={p.name}
                            className={`h-20 w-16 shrink-0 rounded-lg border border-[#22211E]/10 bg-[#FAF7F2] ${
                              p.is_transparent
                                ? "object-contain p-1"
                                : "object-cover object-top"
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9A5337]">
                              {p.category} · /collections/{p.collection_slug}
                              {p.is_new_arrival ? " · New Arrival" : ""}
                            </p>
                            <h3 className="font-atelier truncate text-lg text-[#22211E]">
                              {p.name}
                            </h3>
                            <p className="text-xs text-[#6B665E]">
                              {formatINR(p.discounted_price || p.price)}
                              {p.discounted_price && p.discounted_price < p.price
                                ? ` (MRP ${formatINR(p.price)})`
                                : ""}{" "}
                              · Sizes: {(p.sizes ?? []).join(", ")}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleProductStatus(p)}
                            className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                              p.status === "published"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-stone-200 text-stone-700"
                            }`}
                          >
                            {p.status === "published" ? "Published" : "Draft"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            aria-label={`Edit ${p.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#22211E]/15 px-3 py-1.5 text-xs hover:bg-[#FAF7F2]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(p)}
                            aria-label={`Delete ${p.name}`}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "collections" && (
            <CollectionsManagerTab
              collections={collections}
              onChanged={refreshAll}
            />
          )}

          {activeTab === "banners" && (
            <BannersManagerTab banners={banners} onChanged={refreshAll} />
          )}

          {activeTab === "media" && (
            <MediaLibraryTab assets={media} onChanged={refreshAll} />
          )}
        </main>
      </div>
    </div>
  );
}
