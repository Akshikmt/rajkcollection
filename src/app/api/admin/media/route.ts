import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import { SUPABASE_MEDIA_BUCKET } from "@/lib/supabase/config";

export async function GET(req: NextRequest) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const folder = searchParams.get("folder")?.trim();

  const sb = createSupabaseAdminClient();
  let mediaQuery = sb
    .from("media_assets")
    .select("*")
    .order("created_at", { ascending: false });

  if (folder && folder !== "all") {
    mediaQuery = mediaQuery.eq("folder", folder);
  }

  const [mediaRes, imgRes, bannerRes, colRes] = await Promise.all([
    mediaQuery,
    sb.from("product_images").select("storage_path"),
    sb.from("banners").select("storage_path"),
    sb.from("collections").select("banner_image"),
  ]);

  if (mediaRes.error) {
    return NextResponse.json({ error: mediaRes.error.message }, { status: 500 });
  }

  const refCount = new Map<string, number>();
  for (const row of imgRes.data ?? []) {
    if (row.storage_path) {
      refCount.set(row.storage_path, (refCount.get(row.storage_path) ?? 0) + 1);
    }
  }
  for (const row of bannerRes.data ?? []) {
    if (row.storage_path) {
      refCount.set(row.storage_path, (refCount.get(row.storage_path) ?? 0) + 1);
    }
  }
  for (const row of colRes.data ?? []) {
    const marker = `/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/`;
    const idx = (row.banner_image || "").indexOf(marker);
    if (idx >= 0) {
      const sp = decodeURIComponent(row.banner_image.slice(idx + marker.length));
      refCount.set(sp, (refCount.get(sp) ?? 0) + 1);
    }
  }

  const assets = (mediaRes.data ?? []).map((a) => ({
    ...a,
    referenceCount: refCount.get(a.storage_path) ?? 0,
  }));

  return NextResponse.json({ assets });
}

export async function DELETE(req: NextRequest) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const storagePath = String(body.storagePath ?? "").trim();
    if (!storagePath) {
      return NextResponse.json({ error: "storagePath required" }, { status: 400 });
    }

    const sb = createSupabaseAdminClient();
    const [imgRefs, prodRefs, bannerRefs, colRefs] = await Promise.all([
      sb
        .from("product_images")
        .select("id", { count: "exact", head: true })
        .eq("storage_path", storagePath),
      sb
        .from("products")
        .select("id", { count: "exact", head: true })
        .ilike("primary_image_url", `%${storagePath}%`),
      sb
        .from("banners")
        .select("id", { count: "exact", head: true })
        .eq("storage_path", storagePath),
      sb
        .from("collections")
        .select("id", { count: "exact", head: true })
        .ilike("banner_image", `%${storagePath}%`),
    ]);

    const total =
      (imgRefs.count ?? 0) +
      (prodRefs.count ?? 0) +
      (bannerRefs.count ?? 0) +
      (colRefs.count ?? 0);

    if (total > 0) {
      return NextResponse.json(
        {
          error: `Image is still referenced by ${total} active product(s), banner(s), or collection(s).`,
        },
        { status: 409 }
      );
    }

    await sb.storage.from(SUPABASE_MEDIA_BUCKET).remove([storagePath]);
    await sb.from("media_assets").delete().eq("storage_path", storagePath);

    return NextResponse.json({ deleted: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
