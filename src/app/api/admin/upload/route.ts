import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getVerifiedAdminUser,
} from "@/lib/supabase/admin";
import { SUPABASE_MEDIA_BUCKET } from "@/lib/supabase/config";
import { STORAGE_FOLDER_OPTIONS } from "@/lib/storage/mediaUrls";

const ALLOWED_MIME = new Set([
  "image/avif",
  "image/webp",
  "image/png",
  "image/jpeg",
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function sanitizeBaseName(name: string): string {
  const stem = name.replace(/\.[^.]+$/, "");
  return (
    stem
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "asset"
  );
}

function extFromMime(mime: string, originalName: string): string {
  if (mime === "image/avif") return "avif";
  if (mime === "image/webp") return "webp";
  if (mime === "image/png") return "png";
  if (mime === "image/jpeg") return "jpg";
  const match = originalName.toLowerCase().match(/\.(avif|webp|png|jpe?g)$/);
  return match ? match[1].replace("jpeg", "jpg") : "avif";
}

export async function POST(req: NextRequest) {
  const adminUser = await getVerifiedAdminUser();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") ?? "new-arrivals")
      .trim()
      .toLowerCase();
    const isTransparent =
      String(formData.get("isTransparent") ?? "false").toLowerCase() === "true";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        {
          error:
            "Unsupported format. Please upload AVIF, WebP, PNG, or JPEG.",
        },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File must be non-empty and under 5 MB." },
        { status: 400 }
      );
    }

    const folder = STORAGE_FOLDER_OPTIONS.includes(
      rawFolder as (typeof STORAGE_FOLDER_OPTIONS)[number]
    )
      ? rawFolder
      : "new-arrivals";

    const safeBase = sanitizeBaseName(file.name);
    const ext = extFromMime(file.type, file.name);
    const fileName = `${safeBase}-${Date.now()}.${ext}`;
    const storagePath = `${folder}/${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const sb = createSupabaseAdminClient();
    const { error: uploadError } = await sb.storage
      .from(SUPABASE_MEDIA_BUCKET)
      .upload(storagePath, buffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: uploadError.message },
        { status: 500 }
      );
    }

    const { data: pub } = sb.storage
      .from(SUPABASE_MEDIA_BUCKET)
      .getPublicUrl(storagePath);

    await sb.from("media_assets").upsert(
      {
        bucket: SUPABASE_MEDIA_BUCKET,
        storage_path: storagePath,
        public_url: pub.publicUrl,
        folder,
        file_name: fileName,
        mime_type: file.type,
        file_size_bytes: file.size,
        is_transparent: isTransparent,
      },
      { onConflict: "storage_path" }
    );

    return NextResponse.json({
      url: pub.publicUrl,
      storagePath,
      fileName,
      folder,
      bytes: file.size,
      mimeType: file.type,
      isTransparent,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
