import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import { SUPABASE_MEDIA_BUCKET } from "@/lib/supabase/config";
import { extractStoragePathFromUrl } from "@/lib/storage/mediaUrls";
import { revalidateStorefront } from "@/lib/supabase/revalidate";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.placement !== undefined) updates.placement = String(body.placement).trim();
    if (body.imageUrl !== undefined) {
      updates.image_url = String(body.imageUrl).trim();
      updates.storage_path =
        String(body.storagePath ?? "").trim() ||
        extractStoragePathFromUrl(String(body.imageUrl)) ||
        "";
    }
    if (body.altText !== undefined) updates.alt_text = String(body.altText).trim();
    if (body.linkHref !== undefined) {
      updates.link_href = body.linkHref ? String(body.linkHref).trim() : null;
    }
    if (body.displayOrder !== undefined) updates.display_order = Number(body.displayOrder);
    if (body.isActive !== undefined) updates.is_active = Boolean(body.isActive);

    const sb = createSupabaseAdminClient();
    const { data, error } = await sb
      .from("banners")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateStorefront();
    return NextResponse.json({ banner: data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Update failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const sb = createSupabaseAdminClient();

  const { data: existing } = await sb
    .from("banners")
    .select("storage_path")
    .eq("id", id)
    .single();

  const { error } = await sb.from("banners").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (existing?.storage_path) {
    const [bRefs, pRefs] = await Promise.all([
      sb
        .from("banners")
        .select("id", { count: "exact", head: true })
        .eq("storage_path", existing.storage_path),
      sb
        .from("product_images")
        .select("id", { count: "exact", head: true })
        .eq("storage_path", existing.storage_path),
    ]);
    if ((bRefs.count ?? 0) + (pRefs.count ?? 0) === 0) {
      await sb.storage.from(SUPABASE_MEDIA_BUCKET).remove([existing.storage_path]);
      await sb.from("media_assets").delete().eq("storage_path", existing.storage_path);
    }
  }

  revalidateStorefront();
  return NextResponse.json({ deleted: true });
}
