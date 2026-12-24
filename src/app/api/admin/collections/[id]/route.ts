import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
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
    if (body.bannerTitle !== undefined) updates.banner_title = String(body.bannerTitle).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.bannerImage !== undefined) updates.banner_image = String(body.bannerImage).trim();
    if (Array.isArray(body.subcategories)) {
      updates.subcategories = body.subcategories.map((s: unknown) => String(s).trim()).filter(Boolean);
    }
    if (body.displayOrder !== undefined) updates.display_order = Number(body.displayOrder);
    if (body.isActive !== undefined) updates.is_active = Boolean(body.isActive);
    if (body.showAsLifestyleCard !== undefined) {
      updates.show_as_lifestyle_card = Boolean(body.showAsLifestyleCard);
    }

    const sb = createSupabaseAdminClient();
    const { data, error } = await sb
      .from("collections")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateStorefront();
    return NextResponse.json({ collection: data });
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

  const { data: col } = await sb
    .from("collections")
    .select("slug")
    .eq("id", id)
    .single();

  if (col) {
    const { count } = await sb
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("collection_slug", col.slug);
    if ((count ?? 0) > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete collection while ${count} product(s) still belong to it. Reassign or delete those products first.`,
        },
        { status: 409 }
      );
    }
  }

  const { error } = await sb.from("collections").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidateStorefront();
  return NextResponse.json({ deleted: true });
}
