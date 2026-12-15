export type GarmentCategory = "Sarees" | "Kurtis" | "Anarkalis" | "Collections";

export type GarmentModelKey =
  | "silk-saree"
  | "designer-saree"
  | "embroidered-kurti"
  | "anarkali-suit"
  | "bridal-ethnic";

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: GarmentCategory;
  collectionTag: "New Arrivals" | "Bestsellers" | "Featured" | "Heritage";
  price: number;
  originalPrice?: number;
  fabric: string;
  craft: string;
  colorName: string;
  colorHex: string;
  accentHex: string;
  sizes: string[];
  image: string;
  modelKey: GarmentModelKey;
  description: string;
  careInstructions: string[];
  badge?: string;
}

export interface CartItem {
  product: Product;
  size: string;
  quantity: number;
}

export interface Testimonial {
  id: string;
  name: string;
  city: string;
  occasion: string;
  quote: string;
  purchasedItem: string;
}

export type IntroPhase =
  | "loading"
  | "portal"
  | "emergence"
  | "brand"
  | "hanger"
  | "transition"
  | "complete";
