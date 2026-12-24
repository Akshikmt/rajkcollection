import React from "react";
import { redirect } from "next/navigation";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import { SUPABASE_MEDIA_BUCKET } from "@/lib/supabase/config";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    redirect("/admin/login");
  }

  const sb = createSupabaseAdminClient();
  const [prodRes, colRes, banRes, mediaRes] = await Promise.all([
    sb
      .from("products")
      .select("*, product_images(*)")
      .order("created_at", { ascending: false }),
    sb.from("collections").select("*").order("display_order", { ascending: true }),
    sb
      .from("banners")
      .select("*")
      .order("placement", { ascending: true })
      .order("display_order", { ascending: true }),
    sb
      .from("media_assets")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const schemaReady = !prodRes.error && !colRes.error && !banRes.error;
  const products = prodRes.data ?? [];
  const collections = colRes.data ?? [];
  const banners = banRes.data ?? [];
  const rawMedia = mediaRes.data ?? [];

  const countByCollection = new Map<string, number>();
  for (const p of products) {
    countByCollection.set(
      p.collection_slug,
      (countByCollection.get(p.collection_slug) ?? 0) + 1
    );
  }

  const refCount = new Map<string, number>();
  for (const p of products) {
    for (const img of p.product_images ?? []) {
      if (img.storage_path) {
        refCount.set(img.storage_path, (refCount.get(img.storage_path) ?? 0) + 1);
      }
    }
  }
  for (const b of banners) {
    if (b.storage_path) {
      refCount.set(b.storage_path, (refCount.get(b.storage_path) ?? 0) + 1);
    }
  }
  for (const c of collections) {
    const marker = `/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/`;
    const idx = (c.banner_image || "").indexOf(marker);
    if (idx >= 0) {
      const sp = decodeURIComponent(c.banner_image.slice(idx + marker.length));
      refCount.set(sp, (refCount.get(sp) ?? 0) + 1);
    }
  }

  return (
    <AdminDashboard
      adminEmail={adminUser.email ?? "admin@rajkcollection.com"}
      schemaReady={schemaReady}
      initialProducts={products}
      initialCollections={collections.map((c) => ({
        ...c,
        productCount: countByCollection.get(c.slug) ?? 0,
      }))}
      initialBanners={banners}
      initialMedia={rawMedia.map((m) => ({
        ...m,
        referenceCount: refCount.get(m.storage_path) ?? 0,
      }))}
    />
  );
}
