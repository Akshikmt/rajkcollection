import { SUPABASE_MEDIA_BUCKET, SUPABASE_URL } from "@/lib/supabase/config";

export const STORAGE_BASE_URL = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}`;

export const STORAGE_URL_BY_LOCAL_PATH: Record<string, string> = {
  "/images/collections/01-ikat-dress.avif": `${STORAGE_BASE_URL}/kurtis/01-ikat-dress.avif`,
  "/images/garments/01_ikat_dress.avif": `${STORAGE_BASE_URL}/kurtis/01-ikat-dress.avif`,
  "/images/collections/03-ivory-olive.avif": `${STORAGE_BASE_URL}/kurtis/03-ivory-olive.avif`,
  "/images/collections/03-navy-floral-kurti.avif": `${STORAGE_BASE_URL}/kurtis/03-navy-floral-kurti.avif`,
  "/images/garment-sage-kurti.avif": `${STORAGE_BASE_URL}/kurtis/garment-sage-kurti.avif`,
  "/images/kurti-emerald-chanderi.avif": `${STORAGE_BASE_URL}/kurtis/kurti-emerald-chanderi.avif`,
  "/images/kurti-rose-chikankari.avif": `${STORAGE_BASE_URL}/kurtis/kurti-rose-chikankari.avif`,
  "/images/catalog/lyra-cut.avif": `${STORAGE_BASE_URL}/kurtis/lyra-cut.avif`,
  "/images/wardrobe-kurtis.avif": `${STORAGE_BASE_URL}/kurtis/wardrobe-kurtis.avif`,

  "/images/collections/02-rust-suit.avif": `${STORAGE_BASE_URL}/suits/02-rust-suit.avif`,
  "/images/collections/04-magenta-anarkali.avif": `${STORAGE_BASE_URL}/suits/04-magenta-anarkali.avif`,
  "/images/collections/04-magenta-anarkali-suit.avif": `${STORAGE_BASE_URL}/suits/04-magenta-anarkali-suit.avif`,
  "/images/collections/08-marigold-coord-set.avif": `${STORAGE_BASE_URL}/suits/08-marigold-coord-set.avif`,
  "/images/collections/09-maroon-night-gown.avif": `${STORAGE_BASE_URL}/suits/09-maroon-night-gown.avif`,
  "/images/garment-ivory-suit.avif": `${STORAGE_BASE_URL}/suits/garment-ivory-suit.avif`,
  "/images/garment-magenta-suit.avif": `${STORAGE_BASE_URL}/suits/garment-magenta-suit.avif`,
  "/images/anarkali-ivory-royal.avif": `${STORAGE_BASE_URL}/suits/anarkali-ivory-royal.avif`,
  "/images/catalog/frock-suit.avif": `${STORAGE_BASE_URL}/suits/frock-suit.avif`,
  "/images/catalog/gown.avif": `${STORAGE_BASE_URL}/suits/gown.avif`,

  "/images/collections/05-blush-saree.avif": `${STORAGE_BASE_URL}/sarees/05-blush-saree.avif`,
  "/images/collections/05-gold-maroon-saree.avif": `${STORAGE_BASE_URL}/sarees/05-gold-maroon-saree.avif`,
  "/images/collections/06-mustard-saree.avif": `${STORAGE_BASE_URL}/sarees/06-mustard-saree.avif`,
  "/images/garment-rose-saree.avif": `${STORAGE_BASE_URL}/sarees/garment-rose-saree.avif`,
  "/images/saree-banarasi-crimson.avif": `${STORAGE_BASE_URL}/sarees/saree-banarasi-crimson.avif`,
  "/images/saree-champagne-organza.avif": `${STORAGE_BASE_URL}/sarees/saree-champagne-organza.avif`,
  "/images/saree-indigo-kanjeevaram.avif": `${STORAGE_BASE_URL}/sarees/saree-indigo-kanjeevaram.avif`,
  "/images/wardrobe-sarees.avif": `${STORAGE_BASE_URL}/sarees/wardrobe-sarees.avif`,
  "/images/wardrobe-festive.avif": `${STORAGE_BASE_URL}/sarees/wardrobe-festive.avif`,

  "/images/collections/07-emerald-blouse.avif": `${STORAGE_BASE_URL}/blouses/07-emerald-blouse.avif`,
  "/images/collections/10-oatmeal-cardigan.avif": `${STORAGE_BASE_URL}/blouses/10-oatmeal-cardigan.avif`,
  "/images/catalog/blouse.avif": `${STORAGE_BASE_URL}/blouses/blouse.avif`,
  "/images/catalog/woolen-blouse.avif": `${STORAGE_BASE_URL}/blouses/woolen-blouse.avif`,
  "/images/catalog/cardigan.avif": `${STORAGE_BASE_URL}/blouses/cardigan.avif`,

  "/images/collections/lifestyle-socks.avif": `${STORAGE_BASE_URL}/accessories/lifestyle-socks.avif`,
  "/images/collections/lifestyle-beauty-accessories.avif": `${STORAGE_BASE_URL}/jewellery/lifestyle-beauty-accessories.avif`,
  "/images/collections/lifestyle-innerwear-essentials.avif": `${STORAGE_BASE_URL}/innerwear/lifestyle-innerwear-essentials.avif`,

  "/images/banners/raj-k-collection-prices.avif": `${STORAGE_BASE_URL}/banners/raj-k-collection-prices.avif`,
  "/images/banners/everyday-elegance-in-bloom.avif": `${STORAGE_BASE_URL}/banners/everyday-elegance-in-bloom.avif`,
  "/images/banners/fashion-banner.avif": `${STORAGE_BASE_URL}/banners/fashion-banner.avif`,
  "/images/banners/Winter Looks, Warmer Vibes (1).avif": `${STORAGE_BASE_URL}/banners/winter-looks-warmer-vibes.avif`,
  "/images/banners/free-gift-offer.avif": `${STORAGE_BASE_URL}/banners/free-gift-offer.avif`,

  "/images/hero-campaign.avif": `${STORAGE_BASE_URL}/new-arrivals/hero-campaign.avif`,
  "/images/clothing-rail-hero.avif": `${STORAGE_BASE_URL}/new-arrivals/clothing-rail-hero.avif`,

  "/images/golden-pink-palace-foyer.avif": `${STORAGE_BASE_URL}/site/golden-pink-palace-foyer.avif`,
  "/images/wardrobe-almirah.avif": `${STORAGE_BASE_URL}/site/wardrobe-almirah.avif`,
  "/images/about-atelier.avif": `${STORAGE_BASE_URL}/site/about-atelier.avif`,
};

export function resolveMediaUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  return STORAGE_URL_BY_LOCAL_PATH[pathOrUrl] ?? pathOrUrl;
}

export function extractStoragePathFromUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split("?")[0]);
}

export const CATEGORY_STORAGE_FOLDER_MAP: Record<string, string> = {
  kurtis: "kurtis",
  "straight-kurtis": "kurtis",
  "frock-kurtis": "kurtis",
  "lyra-cut": "kurtis",
  sarees: "sarees",
  "light-sarees": "sarees",
  "heavy-sarees": "sarees",
  suits: "suits",
  "straight-suits": "suits",
  "frock-suits": "suits",
  "anarkali-suits": "suits",
  gowns: "suits",
  corset: "suits",
  "night-gowns": "suits",
  blouses: "blouses",
  "woolen-blouses": "blouses",
  cardigans: "blouses",
  accessories: "accessories",
  socks: "accessories",
  jewellery: "jewellery",
  "beauty-accessories": "jewellery",
  innerwear: "innerwear",
  "innerwear-essentials": "innerwear",
  banners: "banners",
  "new-arrivals": "new-arrivals",
};

export function getStorageFolderForCategory(categorySlugOrName: string): string {
  const normalized = categorySlugOrName
    .trim()
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return CATEGORY_STORAGE_FOLDER_MAP[normalized] ?? "new-arrivals";
}

export const STORAGE_FOLDER_OPTIONS = [
  "kurtis",
  "sarees",
  "suits",
  "blouses",
  "accessories",
  "jewellery",
  "innerwear",
  "banners",
  "new-arrivals",
  "site",
] as const;
