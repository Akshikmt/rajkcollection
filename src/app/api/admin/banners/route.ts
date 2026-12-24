import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import { extractStoragePathFromUrl } from "@/lib/storage/mediaUrls";
import { revalidateStorefront } from "@/lib/supabase/revalidate";

export async function GET() {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = createSupabaseAdminClient();
  const { data, error } = await sb
    .from("banners")
    .select("*")
    .order("placement", { ascending: true })
    .order("display_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ banners: data ?? [] });
}

export async function POST(req: NextRequest) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const image_url = String(body.imageUrl ?? "").trim();
    const placement = String(body.placement ?? "promo_carousel").trim();

    if (!title || !image_url) {
      return NextResponse.json(
        { error: "Banner title and uploaded image are required." },
        { status: 400 }
      );
    }

    const storage_path =
      String(body.storagePath ?? "").trim() ||
      extractStoragePathFromUrl(image_url) ||
      "";

    const sb = createSupabaseAdminClient();
    const { data, error } = await sb
      .from("banners")
      .insert({
        title,
        description: String(body.description ?? "").trim(),
        placement,
        image_url,
        storage_path,
        alt_text: String(body.altText ?? title).trim(),
        link_href: body.linkHref ? String(body.linkHref).trim() : null,
        display_order: Number(body.displayOrder ?? 1) || 1,
        is_active: body.isActive !== false,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateStorefront();
    return NextResponse.json({ banner: data }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create banner";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
