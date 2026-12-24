export type WomenClothingCategory =
  | "Straight Suits"
  | "Frock Suits"
  | "Anarkali Suits"
  | "Straight Kurtis"
  | "Frock Kurtis"
  | "Lyra Cut"
  | "Blouses"
  | "Light Sarees"
  | "Heavy Sarees"
  | "Gowns"
  | "Woolen Blouses"
  | "Cardigans";

export type GarmentCategory =
  | "Sarees"
  | "Kurtis"
  | "Anarkalis"
  | "Collections"
  | "Corset"
  | "Night Gowns"
  | "Beauty & Accessories"
  | "Innerwear & Essentials"
  | "Socks"
  | WomenClothingCategory;

export type GarmentModelKey =
  | "silk-saree"
  | "designer-saree"
  | "embroidered-kurti"
  | "anarkali-suit"
  | "bridal-ethnic";

export type ApparelWeight = "Light & Everyday" | "Heavy & Festive" | "Winter & Woolen";

export type ColorFamily =
  | "Ivory & Cream"
  | "Crimson & Maroon"
  | "Mustard & Gold"
  | "Rose & Pink"
  | "Sage & Olive"
  | "Indigo & Plum"
  | "Beige & Camel";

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
  colors?: Array<{ name: string; hex: string }>;
  image: string;
  images?: string[];
  isTransparent?: boolean;
  modelKey: GarmentModelKey;
  description: string;
  careInstructions: string[];
  badge?: string;
  weightTag?: ApparelWeight;
  colorFamily?: ColorFamily;
  inStock?: boolean;
  occasion?: string;
  keywords?: string[];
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
