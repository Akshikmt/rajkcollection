import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import { SUPABASE_MEDIA_BUCKET } from "@/lib/supabase/config";
import {
  extractStoragePathFromUrl,
  getStorageFolderForCategory,
} from "@/lib/storage/mediaUrls";
import { revalidateStorefront } from "@/lib/supabase/revalidate";

async function safelyDeleteUnreferencedStoragePaths(
  sb: ReturnType<typeof createSupabaseAdminClient>,
  candidatePaths: string[]
) {
  const uniquePaths = Array.from(new Set(candidatePaths.filter(Boolean)));
  for (const storagePath of uniquePaths) {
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

    const totalRefs =
      (imgRefs.count ?? 0) +
      (prodRefs.count ?? 0) +
      (bannerRefs.count ?? 0) +
      (colRefs.count ?? 0);

    if (totalRefs === 0) {
      await sb.storage.from(SUPABASE_MEDIA_BUCKET).remove([storagePath]);
      await sb.from("media_assets").delete().eq("storage_path", storagePath);
    }
  }
}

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
    const sb = createSupabaseAdminClient();

    const { data: existing, error: fetchErr } = await sb
      .from("products")
      .select("*, product_images(*)")
      .eq("id", id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.subtitle !== undefined) updates.subtitle = String(body.subtitle).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.price !== undefined) updates.price = Math.round(Number(body.price));
    if (body.discountedPrice !== undefined) {
      updates.discounted_price =
        body.discountedPrice !== null && body.discountedPrice !== ""
          ? Math.round(Number(body.discountedPrice))
          : null;
    }
    if (body.collectionSlug !== undefined) {
      updates.collection_slug = String(body.collectionSlug).trim();
      updates.storage_folder = getStorageFolderForCategory(String(body.collectionSlug));
    }
    if (body.category !== undefined) updates.category = String(body.category).trim();
    if (body.subcategory !== undefined) updates.subcategory = String(body.subcategory).trim();
    if (body.productType !== undefined) {
      updates.product_type = String(body.productType).trim();
      updates.style_tag = String(body.productType).trim();
    }
    if (Array.isArray(body.sizes)) {
      updates.sizes = body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean);
    }
    if (Array.isArray(body.colors) && body.colors.length > 0) {
      const normalizedColors = body.colors
        .filter((c: { name?: string }) => Boolean(c?.name?.trim()))
        .map((c: { name: string; hex?: string }) => ({
          name: c.name.trim(),
          hex: c.hex || "#22211E",
        }));
      if (normalizedColors.length > 0) {
        updates.colors = normalizedColors;
        updates.primary_color_name = normalizedColors[0].name;
        updates.primary_color_hex = normalizedColors[0].hex;
      }
    }
    if (body.fabric !== undefined) updates.fabric = String(body.fabric).trim();
    if (body.craft !== undefined) updates.craft = String(body.craft).trim();
    if (body.occasion !== undefined) updates.occasion = String(body.occasion).trim();
    if (body.pattern !== undefined) updates.pattern = String(body.pattern).trim();
    if (body.sleeveLength !== undefined) updates.sleeve_length = String(body.sleeveLength).trim();
    if (body.badge !== undefined) updates.badge = body.badge ? String(body.badge).trim() : null;
    if (body.isNewArrival !== undefined) updates.is_new_arrival = Boolean(body.isNewArrival);
    if (body.isFeatured !== undefined) updates.is_featured = Boolean(body.isFeatured);
    if (body.showOnRack !== undefined) updates.show_on_rack = Boolean(body.showOnRack);
    if (body.rackLabel !== undefined) updates.rack_label = body.rackLabel ? String(body.rackLabel).trim() : null;
    if (body.rackSize !== undefined) updates.rack_size = body.rackSize;
    if (body.status !== undefined) updates.status = body.status === "draft" ? "draft" : "published";

    let removedStoragePaths: string[] = [];

    if (Array.isArray(body.images) && body.images.length > 0) {
      const images: Array<{
        url: string;
        storagePath?: string;
        isTransparent?: boolean;
        altText?: string;
      }> = body.images;

      updates.primary_image_url = images[0].url;
      updates.is_transparent = Boolean(images[0].isTransparent);

      const nextPaths = new Set(
        images
          .map((img) => img.storagePath || extractStoragePathFromUrl(img.url) || "")
          .filter(Boolean)
      );

      const oldPaths: string[] = (existing.product_images ?? []).map(
        (img: { storage_path: string }) => img.storage_path
      );
      removedStoragePaths = oldPaths.filter((p) => p && !nextPaths.has(p));

      await sb.from("product_images").delete().eq("product_id", id);
      const imageRows = images.map((img, idx) => ({
        product_id: id,
        url: img.url,
        storage_path:
          img.storagePath || extractStoragePathFromUrl(img.url) || "",
        alt_text: img.altText || `${updates.name ?? existing.name} ${idx + 1}`,
        is_primary: idx === 0,
        is_transparent: Boolean(img.isTransparent),
        sort_order: idx,
        mime_type: "image/avif",
      }));
      await sb.from("product_images").insert(imageRows);
    }

    const { data: updated, error: updErr } = await sb
      .from("products")
      .update(updates)
      .eq("id", id)
      .select("*, product_images(*)")
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    if (removedStoragePaths.length > 0) {
      await safelyDeleteUnreferencedStoragePaths(sb, removedStoragePaths);
    }

    revalidateStorefront();
    return NextResponse.json({ product: updated });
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

  try {
    const { id } = await context.params;
    const sb = createSupabaseAdminClient();

    const { data: existing, error: fetchErr } = await sb
      .from("products")
      .select("primary_image_url, product_images(storage_path)")
      .eq("id", id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const candidatePaths: string[] = [
      ...(existing.product_images ?? []).map(
        (img: { storage_path: string }) => img.storage_path
      ),
    ];
    const primarySp = extractStoragePathFromUrl(existing.primary_image_url || "");
    if (primarySp) candidatePaths.push(primarySp);

    const { error: delErr } = await sb.from("products").delete().eq("id", id);
    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    await safelyDeleteUnreferencedStoragePaths(sb, candidatePaths);
    revalidateStorefront();

    return NextResponse.json({ deleted: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
