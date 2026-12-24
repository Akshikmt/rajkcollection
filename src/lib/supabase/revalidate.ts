import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateStorefront() {
  try {
    revalidateTag("products", "max");
    revalidateTag("collections", "max");
    revalidateTag("banners", "max");
    revalidatePath("/", "layout");
    revalidatePath("/collections/[slug]", "page");
  } catch {
    // Ignore when executed outside Next.js request context
  }
}
