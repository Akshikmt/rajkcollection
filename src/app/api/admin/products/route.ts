import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import {
  extractStoragePathFromUrl,
  getStorageFolderForCategory,
} from "@/lib/storage/mediaUrls";
import { revalidateStorefront } from "@/lib/supabase/revalidate";

function makeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 72) || "product"
  );
}

export async function GET(req: NextRequest) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = createSupabaseAdminClient();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category")?.trim();
  const status = searchParams.get("status")?.trim();
  const q = searchParams.get("q")?.trim().toLowerCase();

  let query = sb
    .from("products")
    .select("*, product_images(*)")
    .order("created_at", { ascending: false });

  if (category && category !== "all") {
    query = query.eq("collection_slug", category);
  }
  if (status && (status === "published" || status === "draft")) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const filtered = q
    ? (data ?? []).filter((p) =>
        [p.name, p.category, p.subcategory, p.fabric, p.primary_color_name]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
    : data ?? [];

  return NextResponse.json({ products: filtered });
}

export async function POST(req: NextRequest) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const price = Number(body.price);
    const discountedPriceRaw = body.discountedPrice;
    const discounted_price =
      discountedPriceRaw !== null &&
      discountedPriceRaw !== undefined &&
      discountedPriceRaw !== ""
        ? Number(discountedPriceRaw)
        : null;
    const collection_slug = String(body.collectionSlug ?? "").trim();
    const category = String(body.category ?? "").trim();

    if (!name || !collection_slug || !category || !Number.isFinite(price) || price < 0) {
      return NextResponse.json(
        { error: "Product name, category/collection, and valid price are required." },
        { status: 400 }
      );
    }

    const images: Array<{
      url: string;
      storagePath?: string;
      isTransparent?: boolean;
      altText?: string;
    }> = Array.isArray(body.images) ? body.images : [];

    if (images.length === 0 || !images[0]?.url) {
      return NextResponse.json(
        { error: "At least one uploaded product image is required." },
        { status: 400 }
      );
    }

    const sizes: string[] = Array.isArray(body.sizes) && body.sizes.length > 0
      ? body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean)
      : ["Free Size"];

    const colors: Array<{ name: string; hex: string }> =
      Array.isArray(body.colors) && body.colors.length > 0
        ? body.colors
            .filter((c: { name?: string }) => Boolean(c?.name?.trim()))
            .map((c: { name: string; hex?: string }) => ({
              name: c.name.trim(),
              hex: c.hex || "#22211E",
            }))
        : [{ name: "Natural", hex: "#22211E" }];

    const baseSlug = makeSlug(body.slug ? String(body.slug) : name);
    const sb = createSupabaseAdminClient();

    const { data: existingSlug } = await sb
      .from("products")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
    const primaryImg = images[0];
    const storage_folder = getStorageFolderForCategory(collection_slug);

    const payload = {
      slug,
      name,
      subtitle: String(body.subtitle ?? "").trim() || `${category} — Raj K Atelier`,
      description: String(body.description ?? "").trim() || name,
      price: Math.round(price),
      discounted_price:
        discounted_price !== null && Number.isFinite(discounted_price)
          ? Math.round(discounted_price)
          : null,
      collection_slug,
      category,
      subcategory: String(body.subcategory ?? category).trim(),
      product_type: String(body.productType ?? category).trim(),
      sizes,
      colors,
      primary_color_name: colors[0].name,
      primary_color_hex: colors[0].hex,
      accent_hex: String(body.accentHex ?? "#9A5337").trim(),
      fabric: String(body.fabric ?? "Handcrafted Silk Blend").trim(),
      craft: String(body.craft ?? "Atelier Craft").trim(),
      occasion: String(body.occasion ?? "Festive").trim(),
      pattern: String(body.pattern ?? "Classic").trim(),
      style_tag: String(body.productType ?? category).trim(),
      sleeve_length: String(body.sleeveLength ?? "Three-Quarter Sleeves").trim(),
      badge: body.badge ? String(body.badge).trim() : null,
      is_new_arrival: Boolean(body.isNewArrival),
      is_featured: Boolean(body.isFeatured),
      show_on_rack: Boolean(body.showOnRack),
      rack_label: body.rackLabel ? String(body.rackLabel).trim() : null,
      rack_size:
        body.rackSize === "short" || body.rackSize === "medium"
          ? body.rackSize
          : "full",
      rack_order: Number(body.rackOrder ?? 50) || 50,
      status: body.status === "draft" ? "draft" : "published",
      care_instructions:
        Array.isArray(body.careInstructions) && body.careInstructions.length > 0
          ? body.careInstructions
          : ["Dry clean recommended", "Store in breathable cotton cover"],
      primary_image_url: primaryImg.url,
      storage_folder,
      is_transparent: Boolean(primaryImg.isTransparent),
    };

    const { data: inserted, error: insErr } = await sb
      .from("products")
      .insert(payload)
      .select()
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    const imageRows = images.map((img, idx) => ({
      product_id: inserted.id,
      url: img.url,
      storage_path:
        img.storagePath || extractStoragePathFromUrl(img.url) || "",
      alt_text: img.altText || `${name} image ${idx + 1}`,
      is_primary: idx === 0,
      is_transparent: Boolean(img.isTransparent),
      sort_order: idx,
      mime_type: "image/avif",
    }));

    const { error: imgErr } = await sb.from("product_images").insert(imageRows);
    if (imgErr) {
      return NextResponse.json({ error: imgErr.message }, { status: 500 });
    }

    revalidateStorefront();
    return NextResponse.json({ product: { ...inserted, product_images: imageRows } }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create product";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
