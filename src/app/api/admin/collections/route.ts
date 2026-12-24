import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import { revalidateStorefront } from "@/lib/supabase/revalidate";

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "collection"
  );
}

export async function GET() {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = createSupabaseAdminClient();
  const [{ data: collections, error }, { data: products }] = await Promise.all([
    sb
      .from("collections")
      .select("*")
      .order("display_order", { ascending: true }),
    sb.from("products").select("collection_slug"),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const countMap = new Map<string, number>();
  for (const p of products ?? []) {
    countMap.set(p.collection_slug, (countMap.get(p.collection_slug) ?? 0) + 1);
  }

  return NextResponse.json({
    collections: (collections ?? []).map((c) => ({
      ...c,
      productCount: countMap.get(c.slug) ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }

    const slug = slugify(body.slug ? String(body.slug) : title);
    const sb = createSupabaseAdminClient();

    const { data, error } = await sb
      .from("collections")
      .insert({
        slug,
        title,
        banner_title: String(body.bannerTitle ?? title.toUpperCase()).trim(),
        description: String(body.description ?? "").trim(),
        banner_image: String(body.bannerImage ?? "").trim(),
        subcategories: Array.isArray(body.subcategories)
          ? body.subcategories.map((s: unknown) => String(s).trim()).filter(Boolean)
          : [],
        display_order: Number(body.displayOrder ?? 99) || 99,
        is_active: body.isActive !== false,
        show_as_lifestyle_card: Boolean(body.showAsLifestyleCard),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateStorefront();
    return NextResponse.json({ collection: data }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create collection";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
