import { Product } from "@/types";
export { formatINR } from "./products";

export type CollectionFilterCategory =
  | "All Collections"
  | "Kurtis"
  | "Anarkali Suits"
  | "Sarees"
  | "Ethnic Sets"
  | "Festive Wear";

export const COLLECTION_CATEGORIES: CollectionFilterCategory[] = [
  "All Collections",
  "Kurtis",
  "Anarkali Suits",
  "Sarees",
  "Ethnic Sets",
  "Festive Wear",
];

export interface CollectionGarment extends Product {
  collectionCategory: Exclude<CollectionFilterCategory, "All Collections">;
  filterCategories: Array<Exclude<CollectionFilterCategory, "All Collections">>;
  stockStatus: "In Stock" | "Low Stock" | "Atelier Piece";
  stockLabel: string;
}

export const COLLECTION_GARMENTS: CollectionGarment[] = [
  {
    id: "col-ikat-tiered-01",
    slug: "gulmohar-pastel-ikat-tiered-maxi",
    name: "Gulmohar Pastel Ikat Dress",
    subtitle: "Hand-embroidered cotton yoke with tiered pastel diamond print",
    category: "Kurtis",
    collectionCategory: "Kurtis",
    filterCategories: ["Kurtis", "Ethnic Sets"],
    collectionTag: "New Arrivals",
    price: 4850,
    originalPrice: 5600,
    fabric: "100% Breathable Mul Cotton",
    craft: "Artisanal Diamond Ikat & Mirror-Thread Yoke",
    colorName: "Ivory Cream, Peach & Sage Mint",
    colorHex: "#E8B78E",
    accentHex: "#7EB2A2",
    sizes: ["S", "M", "L", "XL", "XXL"],
    stockStatus: "In Stock",
    stockLabel: "In Stock · Ships in 48 hours",
    image: "/images/collections/01-ikat-dress.png",
    modelKey: "embroidered-kurti",
    description:
      "A sunlit day-to-evening tiered flare dress in airy handloom cotton, finished with delicate pastel threadwork along the neckline and gathered three-quarter cuffs.",
    careInstructions: [
      "Gentle cold hand wash separately",
      "Dry flat in shade",
      "Steam iron on low cotton setting",
    ],
  },
  {
    id: "col-rust-silk-02",
    slug: "marwar-rust-scallop-silk-suit",
    name: "Marwar Rust Scalloped Anarkali",
    subtitle: "V-neck Chanderi silk kalidar with scalloped organza dupatta",
    category: "Anarkalis",
    collectionCategory: "Anarkali Suits",
    filterCategories: ["Anarkali Suits", "Festive Wear", "Ethnic Sets"],
    collectionTag: "Featured",
    price: 12900,
    originalPrice: 14800,
    fabric: "Pure Chanderi Silk & Sheer Organza",
    craft: "Zari Marodi Medallions & Scallop Edging",
    colorName: "Burnt Terracotta Rust & Antique Gold",
    colorHex: "#AE4719",
    accentHex: "#D4AF37",
    sizes: ["S", "M", "L", "XL", "XXL"],
    stockStatus: "In Stock",
    stockLabel: "In Stock · Ready to Dispatch",
    image: "/images/collections/02-rust-suit.png",
    modelKey: "anarkali-suit",
    badge: "Festive Edit",
    description:
      "Rich terracotta silk flared into graceful vertical kalis with antique gold floral buttis, paired with a feather-light scalloped organza dupatta.",
    careInstructions: [
      "Specialist dry clean only",
      "Store hung on contoured wooden hanger",
      "Light steam from reverse",
    ],
  },
  {
    id: "col-ivory-olive-03",
    slug: "mewar-ivory-olive-dupatta-set",
    name: "Mewar Ivory & Olive Kurti Set",
    subtitle: "Crisp cotton-silk straight kurti with tasseled olive organza dupatta",
    category: "Kurtis",
    collectionCategory: "Kurtis",
    filterCategories: ["Kurtis", "Ethnic Sets"],
    collectionTag: "New Arrivals",
    price: 7450,
    fabric: "Woven Cotton Silk & Embroidered Organza",
    craft: "Botanical Resham Yoke & Diamond Jaal Dupatta",
    colorName: "Warm Ivory Cream & Olive Green",
    colorHex: "#EDE7DB",
    accentHex: "#6D7B3B",
    sizes: ["S", "M", "L", "XL", "XXL"],
    stockStatus: "In Stock",
    stockLabel: "In Stock · Ships in 24 hours",
    image: "/images/collections/03-ivory-olive.png",
    modelKey: "embroidered-kurti",
    badge: "Ajmer Bestseller",
    description:
      "Ivory woven cotton-silk tailored with an intricate olive botanical neckline medallion and accompanied by a hand-tasseled olive organza dupatta.",
    careInstructions: [
      "Dry clean recommended",
      "Steam iron on low setting",
      "Store in breathable muslin cover",
    ],
  },
  {
    id: "col-magenta-anarkali-04",
    slug: "pushkar-rani-peacock-anarkali-set",
    name: "Pushkar Rani Peacock Anarkali",
    subtitle: "Hand-embroidered peacock yoke with palazzo & scalloped dupatta",
    category: "Anarkalis",
    collectionCategory: "Anarkali Suits",
    filterCategories: ["Anarkali Suits", "Ethnic Sets", "Festive Wear"],
    collectionTag: "Bestsellers",
    price: 15800,
    originalPrice: 17900,
    fabric: "Pure Mulberry Silk Blend & Chiffon Dupatta",
    craft: "Multi-Thread Peacock Resham & Zari Gota Scallop",
    colorName: "Rani Magenta & Teal Gold",
    colorHex: "#B50B4D",
    accentHex: "#2F8C84",
    sizes: ["S", "M", "L", "XL", "XXL"],
    stockStatus: "Low Stock",
    stockLabel: "Low Stock · Few Pieces Left",
    image: "/images/collections/04-magenta-anarkali.png",
    modelKey: "anarkali-suit",
    badge: "Atelier Favorite",
    description:
      "Vibrant Rani pink flared kurta adorned with signature Rajasthani peacock motifs across the yoke and cuffs, complete with wide-leg palazzo pants and tasseled scalloped dupatta.",
    careInstructions: [
      "Dry clean only",
      "Avoid direct spritzing of perfume on zari work",
      "Hang on cushioned wooden hanger",
    ],
  },
  {
    id: "col-blush-saree-05",
    slug: "gulabi-blush-zardosi-organza-saree",
    name: "Gulabi Blush Rose Saree",
    subtitle: "Delicate tonal florals with broad pearl & cutdana zari border",
    category: "Sarees",
    collectionCategory: "Sarees",
    filterCategories: ["Sarees", "Festive Wear"],
    collectionTag: "Bestsellers",
    price: 22400,
    originalPrice: 25500,
    fabric: "Pure Soft Silk Organza",
    craft: "Hand-Cutdana, Pearl & Floral Zardosi Border",
    colorName: "Blush Rose & Champagne Pearl",
    colorHex: "#D38385",
    accentHex: "#DEC1A1",
    sizes: ["Free Size", "S", "M", "L", "XL"],
    stockStatus: "Atelier Piece",
    stockLabel: "In Stock · Custom Blouse Fit Included",
    image: "/images/collections/05-blush-saree.png",
    modelKey: "designer-saree",
    badge: "Trousseau Edit",
    description:
      "Luminous dusty-blush silk organza shimmering with subtle woven vines and an ornate pearl-and-zari border tailored for intimate weddings and sangeets.",
    careInstructions: [
      "Specialist dry clean only",
      "Wrap in acid-free butter paper",
      "Light indirect steam only",
    ],
  },
  {
    id: "col-mustard-saree-06",
    slug: "haldi-mustard-purple-scallop-saree",
    name: "Haldi Mustard & Plum Saree",
    subtitle: "Scalloped mustard gold organza drape with violet embroidered blouse",
    category: "Sarees",
    collectionCategory: "Sarees",
    filterCategories: ["Sarees", "Festive Wear"],
    collectionTag: "Featured",
    price: 19600,
    fabric: "Gossamer Silk Georgette & Velvet-Silk Blouse",
    craft: "Mirror-Thread Scallop & Royal Paisley Blouse",
    colorName: "Marigold Mustard & Deep Plum",
    colorHex: "#C78E18",
    accentHex: "#4B134F",
    sizes: ["Free Size", "S", "M", "L", "XL"],
    stockStatus: "In Stock",
    stockLabel: "In Stock · Ships in 48 hours",
    image: "/images/collections/06-mustard-saree.png",
    modelKey: "bridal-ethnic",
    badge: "Haldi Special",
    description:
      "Radiant haldi-mustard gossamer saree edged in delicate sequined scallops, contrasted with an heirloom plum-purple blouse embroidered in antique gold paisleys.",
    careInstructions: [
      "Dry clean only",
      "Store blouse separately inside muslin pouch",
      "Do not wring or direct-press sequins",
    ],
  },
];
