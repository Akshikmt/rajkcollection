import { unstable_cache } from "next/cache";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";
import {
  ALL_COLLECTION_PRODUCTS,
  COLLECTION_DEFINITIONS,
  CollectionMeta,
  CollectionProduct,
  PRICE_COLLECTION_SLUGS,
  getCollectionMeta as getStaticCollectionMeta,
  getPriceCapForCollection,
  getProductsForCollection as getStaticProductsForCollection,
} from "@/data/collectionCatalog";
import { COLLECTION_GARMENTS, CollectionGarment } from "@/data/collections";
import { PRODUCTS, isTransparentCutout } from "@/data/products";
import { GarmentCategory, Product } from "@/types";

export interface StorefrontBanner {
  id: string;
  title: string;
  description?: string;
  image: string;
  alt: string;
  placement: string;
  linkHref?: string | null;
}

export interface LifestyleCardItem {
  title: string;
  href: string;
  image: string;
  alt: string;
}

export interface StorefrontHomepagePayload {
  banners: StorefrontBanner[];
  rackGarments: CollectionGarment[];
  lifestyleCards: LifestyleCardItem[];
  newArrivals: Product[];
  searchableProducts: Product[];
  siteAssets: {
    heroBackgroundUrl: string;
    heroWardrobeUrl: string;
    aboutImageUrl: string;
  };
}

interface DbColorEntry {
  name?: string;
  hex?: string;
}

interface DbProductImageRow {
  url: string;
  is_primary: boolean;
  is_transparent: boolean;
  sort_order: number;
}

interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  discounted_price: number | null;
  collection_slug: string;
  category: string;
  subcategory: string;
  product_type: string;
  sizes: string[];
  colors: DbColorEntry[] | null;
  primary_color_name: string;
  primary_color_hex: string;
  accent_hex: string;
  fabric: string;
  craft: string;
  occasion: string;
  pattern: string;
  style_tag: string;
  sleeve_length: string;
  badge: string | null;
  is_new_arrival: boolean;
  is_featured: boolean;
  show_on_rack: boolean;
  rack_label: string | null;
  rack_size: "full" | "medium" | "short" | null;
  rack_order: number;
  status: string;
  care_instructions: string[];
  rating: number | string;
  review_count: number;
  primary_image_url: string;
  is_transparent: boolean;
  product_images?: DbProductImageRow[];
}

interface DbCollectionRow {
  id: string;
  slug: string;
  title: string;
  banner_title: string;
  description: string;
  banner_image: string;
  subcategories: string[];
  display_order: number;
  is_active: boolean;
  show_as_lifestyle_card: boolean;
}

interface DbBannerRow {
  id: string;
  title: string;
  description: string;
  placement: string;
  image_url: string;
  alt_text: string;
  link_href: string | null;
  display_order: number;
  is_active: boolean;
}

const STATIC_PROMO_BANNERS: StorefrontBanner[] = [
  {
    id: "banner-1",
    title: "Raj K Collection — Premium Style. Prices You'll Love",
    image: resolveMediaUrl("/images/banners/raj-k-collection-prices.avif"),
    alt: "Raj K Collection — Premium Style. Prices You'll Love",
    placement: "promo_carousel",
  },
  {
    id: "banner-2",
    title: "Everyday Elegance in Bloom",
    image: resolveMediaUrl("/images/banners/everyday-elegance-in-bloom.avif"),
    alt: "Everyday Elegance in Bloom — Comfort You'll Love Every Day",
    placement: "promo_carousel",
  },
  {
    id: "banner-3",
    title: "Every Look Has Its Own Story",
    image: resolveMediaUrl("/images/banners/fashion-banner.avif"),
    alt: "Every Look Has Its Own Story — Explore Collection at Raj K Collection",
    placement: "promo_carousel",
  },
  {
    id: "banner-4",
    title: "Winter Looks, Warmer Vibes",
    image: resolveMediaUrl("/images/banners/Winter Looks, Warmer Vibes (1).avif"),
    alt: "Winter Looks, Warmer Vibes — Cardigans & Woolen Blouses",
    placement: "promo_carousel",
  },
  {
    id: "banner-5",
    title: "Free Gift Offer",
    image: resolveMediaUrl("/images/banners/free-gift-offer.avif"),
    alt: "A Little Gift, Just For You — Free Gift On Your First Purchase Above ₹2,000",
    placement: "promo_carousel",
  },
];

const STATIC_LIFESTYLE_CARDS: LifestyleCardItem[] = [
  {
    title: "Beauty & Accessories",
    href: "/collections/beauty-accessories",
    image: resolveMediaUrl("/images/collections/lifestyle-beauty-accessories.avif"),
    alt: "Satin scrunchies, pearl hair clips, gold necklace, jhumkas, lipsticks, and nail polishes",
  },
  {
    title: "Innerwear & Essentials",
    href: "/collections/innerwear-essentials",
    image: resolveMediaUrl("/images/collections/lifestyle-innerwear-essentials.avif"),
    alt: "Lace innerwear and everyday essentials displayed on marble podiums",
  },
  {
    title: "Socks",
    href: "/collections/socks",
    image: resolveMediaUrl("/images/collections/lifestyle-socks.avif"),
    alt: "Cable-knit, ribbed, ankle, and patterned woollen socks on wooden trays",
  },
];

function mapDbProductToCollectionProduct(row: DbProductRow): CollectionProduct {
  const sortedImages = [...(row.product_images ?? [])].sort(
    (a, b) => (a.is_primary === b.is_primary ? a.sort_order - b.sort_order : a.is_primary ? -1 : 1)
  );
  const imageUrls = sortedImages.map((img) => resolveMediaUrl(img.url)).filter(Boolean);
  const primaryImage =
    imageUrls[0] || resolveMediaUrl(row.primary_image_url) || resolveMediaUrl("/images/garment-ivory-suit.avif");
  const parsedColors = Array.isArray(row.colors)
    ? row.colors
        .filter((c): c is { name: string; hex: string } => Boolean(c?.name))
        .map((c) => ({ name: c.name, hex: c.hex || "#22211E" }))
    : [];

  const effectivePrice =
    row.discounted_price !== null &&
    row.discounted_price !== undefined &&
    row.discounted_price > 0 &&
    row.discounted_price < row.price
      ? row.discounted_price
      : row.price;

  const strikePrice =
    row.discounted_price !== null &&
    row.discounted_price !== undefined &&
    row.discounted_price > 0 &&
    row.discounted_price < row.price
      ? row.price
      : undefined;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle || row.category,
    category: (row.category || "Collections") as GarmentCategory,
    collectionSlug: row.collection_slug,
    subcategory: row.subcategory || row.category,
    collectionTag: row.is_new_arrival
      ? "New Arrivals"
      : row.is_featured
        ? "Featured"
        : "Bestsellers",
    price: effectivePrice,
    originalPrice: strikePrice,
    fabric: row.fabric || "Handcrafted Blend",
    craft: row.craft || "Atelier Craft",
    colorName: parsedColors[0]?.name || row.primary_color_name || "Natural",
    colorHex: parsedColors[0]?.hex || row.primary_color_hex || "#22211E",
    accentHex: row.accent_hex || "#9A5337",
    colors: parsedColors.length > 0 ? parsedColors : undefined,
    sizes: row.sizes?.length ? row.sizes : ["Free Size"],
    image: primaryImage,
    images: imageUrls.length > 0 ? imageUrls : [primaryImage],
    isTransparent: isTransparentCutout(primaryImage, row.is_transparent),
    modelKey: "embroidered-kurti",
    badge: row.badge ?? undefined,
    occasion: row.occasion || "Everyday",
    pattern: row.pattern || "Classic",
    styleTag: row.style_tag || row.product_type || row.category,
    sleeveLength: row.sleeve_length || "N/A",
    rating: Number(row.rating) || 4.8,
    reviewCount: Number(row.review_count) || 12,
    description: row.description || row.subtitle || row.name,
    careInstructions: row.care_instructions?.length
      ? row.care_instructions
      : ["Dry clean recommended", "Store in breathable cotton cover"],
  };
}

function getStaticFallbackHomepage(): StorefrontHomepagePayload {
  const mappedStaticProducts: Product[] = PRODUCTS.map((p) => ({
    ...p,
    image: resolveMediaUrl(p.image),
    images: [resolveMediaUrl(p.image)],
  }));

  const preferredOrder = [
    "rk-organza-02",
    "rk-kurti-03",
    "rk-festive-06",
    "rk-banarasi-01",
    "rk-anarkali-04",
    "rk-kanjeevaram-05",
    "rk-saree-07",
  ];
  const newArrivals = preferredOrder
    .map((id) => mappedStaticProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  const rackGarments: CollectionGarment[] = COLLECTION_GARMENTS.map((g) => ({
    ...g,
    image: resolveMediaUrl(g.image),
    images: [resolveMediaUrl(g.image)],
    isTransparent: true,
  }));

  const searchableStaticCatalog: Product[] = ALL_COLLECTION_PRODUCTS.map((item) => ({
    ...item,
    image: resolveMediaUrl(item.image),
    images: [resolveMediaUrl(item.image)],
    isTransparent: isTransparentCutout(item.image),
  }));

  const mergedSearch: Product[] = [...mappedStaticProducts];
  const seen = new Set(mappedStaticProducts.map((p) => p.slug));
  for (const item of searchableStaticCatalog) {
    if (!seen.has(item.slug)) {
      seen.add(item.slug);
      mergedSearch.push(item);
    }
  }

  return {
    banners: STATIC_PROMO_BANNERS,
    rackGarments,
    lifestyleCards: STATIC_LIFESTYLE_CARDS,
    newArrivals,
    searchableProducts: mergedSearch,
    siteAssets: {
      heroBackgroundUrl: resolveMediaUrl("/images/golden-pink-palace-foyer.avif"),
      heroWardrobeUrl: resolveMediaUrl("/images/wardrobe-almirah.avif"),
      aboutImageUrl: resolveMediaUrl("/images/about-atelier.avif"),
    },
  };
}

export const getStorefrontHomepageData = unstable_cache(
  async (): Promise<StorefrontHomepagePayload> => {
    const fallback = getStaticFallbackHomepage();
    try {
      const sb = createPublicSupabaseClient();

      const [bannersRes, productsRes, collectionsRes] = await Promise.all([
        sb
          .from("banners")
          .select("id,title,description,placement,image_url,alt_text,link_href,display_order,is_active")
          .eq("is_active", true)
          .order("display_order", { ascending: true }),
        sb
          .from("products")
          .select("*, product_images(url,is_primary,is_transparent,sort_order)")
          .eq("status", "published")
          .order("created_at", { ascending: false }),
        sb
          .from("collections")
          .select("*")
          .eq("is_active", true)
          .order("display_order", { ascending: true }),
      ]);

      const bannersRows = (bannersRes.data ?? []) as DbBannerRow[];
      const productRows = (productsRes.data ?? []) as DbProductRow[];
      const collectionRows = (collectionsRes.data ?? []) as DbCollectionRow[];

      const promoBanners: StorefrontBanner[] =
        !bannersRes.error &&
        bannersRows.some((b) => b.placement === "promo_carousel")
          ? bannersRows
              .filter((b) => b.placement === "promo_carousel")
              .map((b) => ({
                id: b.id,
                title: b.title,
                description: b.description,
                image: resolveMediaUrl(b.image_url),
                alt: b.alt_text || b.title,
                placement: b.placement,
                linkHref: b.link_href,
              }))
          : fallback.banners;

      const heroBg = bannersRows.find((b) => b.placement === "hero_background");
      const heroWardrobe = bannersRows.find((b) => b.placement === "hero_wardrobe");
      const aboutAsset = bannersRows.find((b) => b.placement === "about_section");

      if (productsRes.error || productRows.length === 0) {
        return {
          ...fallback,
          banners: promoBanners,
          siteAssets: {
            heroBackgroundUrl: heroBg
              ? resolveMediaUrl(heroBg.image_url)
              : fallback.siteAssets.heroBackgroundUrl,
            heroWardrobeUrl: heroWardrobe
              ? resolveMediaUrl(heroWardrobe.image_url)
              : fallback.siteAssets.heroWardrobeUrl,
            aboutImageUrl: aboutAsset
              ? resolveMediaUrl(aboutAsset.image_url)
              : fallback.siteAssets.aboutImageUrl,
          },
        };
      }

      const mappedAll = productRows.map(mapDbProductToCollectionProduct);

      // Rack garments from published products flagged show_on_rack
      const rackRows = productRows
        .filter((r) => r.show_on_rack)
        .sort((a, b) => a.rack_order - b.rack_order);

      const rackGarments: CollectionGarment[] =
        rackRows.length > 0
          ? rackRows.map((r) => {
              const mapped = mapDbProductToCollectionProduct(r);
              return {
                ...mapped,
                collectionCategory: "Kurtis",
                filterCategories: ["Kurtis"],
                stockStatus: "In Stock",
                stockLabel: "In Stock",
                rackLabel: r.rack_label || r.category,
                rackSize: r.rack_size || "full",
                collectionHref: `/collections/${r.collection_slug}`,
              };
            })
          : fallback.rackGarments;

      // New Arrivals showcase
      const dbNewArrivals = productRows
        .filter((r) => r.is_new_arrival)
        .map(mapDbProductToCollectionProduct);

      const newArrivals =
        dbNewArrivals.length > 0 ? dbNewArrivals : fallback.newArrivals;

      // Lifestyle cards below the rack
      const dbLifestyle = collectionRows
        .filter((c) => c.show_as_lifestyle_card)
        .map((c) => ({
          title: c.title,
          href: `/collections/${c.slug}`,
          image: resolveMediaUrl(c.banner_image),
          alt: c.description || c.title,
        }));

      return {
        banners: promoBanners,
        rackGarments,
        lifestyleCards:
          dbLifestyle.length > 0 ? dbLifestyle : fallback.lifestyleCards,
        newArrivals,
        searchableProducts: mappedAll,
        siteAssets: {
          heroBackgroundUrl: heroBg
            ? resolveMediaUrl(heroBg.image_url)
            : fallback.siteAssets.heroBackgroundUrl,
          heroWardrobeUrl: heroWardrobe
            ? resolveMediaUrl(heroWardrobe.image_url)
            : fallback.siteAssets.heroWardrobeUrl,
          aboutImageUrl: aboutAsset
            ? resolveMediaUrl(aboutAsset.image_url)
            : fallback.siteAssets.aboutImageUrl,
        },
      };
    } catch {
      return fallback;
    }
  },
  ["storefront-homepage-v1"],
  { tags: ["products", "collections", "banners"], revalidate: 60 }
);

function matchesCollectionSlug(slug: string, productSlug: string): boolean {
  if (slug === "all") return true;
  if (slug === "kurtis") {
    return ["kurtis", "straight-kurtis", "frock-kurtis", "lyra-cut"].includes(
      productSlug
    );
  }
  if (slug === "suits") {
    return ["suits", "straight-suits", "frock-suits", "anarkali-suits"].includes(
      productSlug
    );
  }
  if (slug === "sarees") {
    return ["sarees", "light-sarees", "heavy-sarees"].includes(productSlug);
  }
  return productSlug === slug;
}

export const getStorefrontCollectionData = unstable_cache(
  async (
    slug: string
  ): Promise<{
    meta: CollectionMeta;
    products: CollectionProduct[];
    allSearchableProducts: CollectionProduct[];
  }> => {
    const staticMeta = getStaticCollectionMeta(slug);
    const resolvedStaticMeta: CollectionMeta = {
      ...staticMeta,
      bannerImage: resolveMediaUrl(staticMeta.bannerImage),
    };
    const staticProducts = getStaticProductsForCollection(slug).map((p) => ({
      ...p,
      image: resolveMediaUrl(p.image),
      images: [resolveMediaUrl(p.image)],
      isTransparent: isTransparentCutout(p.image),
    }));
    const staticAll = ALL_COLLECTION_PRODUCTS.map((p) => ({
      ...p,
      image: resolveMediaUrl(p.image),
      images: [resolveMediaUrl(p.image)],
      isTransparent: isTransparentCutout(p.image),
    }));

    try {
      const sb = createPublicSupabaseClient();
      const [colRes, prodRes] = await Promise.all([
        sb
          .from("collections")
          .select("*")
          .eq("is_active", true)
          .eq("slug", slug)
          .maybeSingle(),
        sb
          .from("products")
          .select("*, product_images(url,is_primary,is_transparent,sort_order)")
          .eq("status", "published")
          .order("created_at", { ascending: false }),
      ]);

      const dbCol = colRes.data as DbCollectionRow | null;
      const dbProds = (prodRes.data ?? []) as DbProductRow[];

      const priceCap = getPriceCapForCollection(slug);
      const isSpecialCollection = slug === "all" || priceCap !== null;

      const meta: CollectionMeta = isSpecialCollection
        ? resolvedStaticMeta
        : dbCol
          ? {
              slug: dbCol.slug,
              title: dbCol.title,
              bannerTitle: dbCol.banner_title,
              description: dbCol.description,
              bannerImage: resolveMediaUrl(dbCol.banner_image),
              subcategories: dbCol.subcategories ?? [],
            }
          : resolvedStaticMeta;

      if (prodRes.error || dbProds.length === 0) {
        return {
          meta,
          products: staticProducts,
          allSearchableProducts: staticAll,
        };
      }

      const allMapped = dbProds.map(mapDbProductToCollectionProduct);
      const filtered =
        priceCap !== null
          ? allMapped.filter((p) => p.price <= priceCap)
          : allMapped.filter((p) => matchesCollectionSlug(slug, p.collectionSlug));

      return {
        meta,
        products: filtered,
        allSearchableProducts: allMapped,
      };
    } catch {
      return {
        meta: resolvedStaticMeta,
        products: staticProducts,
        allSearchableProducts: staticAll,
      };
    }
  },
  ["storefront-collection-v1"],
  { tags: ["products", "collections"], revalidate: 60 }
);

export async function getAllCollectionSlugs(): Promise<string[]> {
  const staticSlugs = [
    "all",
    ...PRICE_COLLECTION_SLUGS,
    ...COLLECTION_DEFINITIONS.map((c) => c.slug),
  ];
  try {
    const sb = createPublicSupabaseClient();
    const { data, error } = await sb
      .from("collections")
      .select("slug")
      .eq("is_active", true);
    if (error || !data || data.length === 0) return staticSlugs;
    return Array.from(
      new Set(["all", ...staticSlugs, ...data.map((r: { slug: string }) => r.slug)])
    );
  } catch {
    return staticSlugs;
  }
}
