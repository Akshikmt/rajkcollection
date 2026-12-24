import { Product, Testimonial } from "@/types";

export const PRODUCTS: Product[] = [
  {
    id: "rk-banarasi-01",
    slug: "maharani-crimson-banarasi-silk-saree",
    name: "Maharani Crimson Banarasi Silk Saree",
    subtitle: "Pure Katan Silk with Handwoven Kadwa Gold Zari",
    category: "Sarees",
    collectionTag: "Bestsellers",
    price: 28500,
    originalPrice: 34000,
    fabric: "100% Pure Katan Mulberry Silk",
    craft: "Handloom Kadwa Zari Brocade",
    colorName: "Royal Crimson & Antique Gold",
    colorHex: "#8B1A26",
    accentHex: "#D4AF37",
    sizes: ["Free Size (6.3m with Blouse)"],
    image: "/images/saree-banarasi-crimson.avif",
    modelKey: "silk-saree",
    badge: "Signature Heritage",
    description:
      "Woven over 180 artisan hours in Varanasi, this regal crimson Katan silk saree features luminous antique gold zari motifs along the pleats and an opulent floral kadwa pallu that catches candlelight with effortless grace.",
    careInstructions: [
      "Dry clean only with trusted silk specialist",
      "Store folded in unbleached muslin cloth",
      "Refold along alternate creases every 3 months",
    ],
  },
  {
    id: "rk-organza-02",
    slug: "noor-ivory-gold-banarasi-saree",
    name: "Noor Ivory & Gold Banarasi Saree",
    subtitle: "Soft Handwoven Silk with Delicate Floral Zari Pallu",
    category: "Sarees",
    collectionTag: "New Arrivals",
    price: 24900,
    fabric: "Pure Mulberry Silk & Zari",
    craft: "Handwoven Floral Brocade Border",
    colorName: "Warm Ivory & Champagne Gold",
    colorHex: "#EDE2CA",
    accentHex: "#C89E48",
    sizes: ["Free Size (6.3m with Blouse)"],
    image: "/images/wardrobe-sarees.avif",
    modelKey: "silk-saree",
    badge: "New Season",
    description:
      "Luminous ivory-cream mulberry silk woven with fine antique gold floral vines and a wide brocade border—tailored for sunlit rituals and evening gatherings.",
    careInstructions: [
      "Professional dry clean only",
      "Steam gently on reverse side with protective cloth",
      "Store folded in unbleached muslin wrap",
    ],
  },
  {
    id: "rk-kurti-03",
    slug: "baagh-sage-embroidered-linen-kurti",
    name: "Baagh Sage Floral Embroidered Kurti",
    subtitle: "Hand-Embroidered Blossom Motifs on Soft Olive Silk-Linen",
    category: "Kurtis",
    collectionTag: "New Arrivals",
    price: 11800,
    originalPrice: 13500,
    fabric: "Pure Chanderi Silk-Linen",
    craft: "Hand-Aari & Resham Floral Embroidery",
    colorName: "Sage Olive & Blush Resham",
    colorHex: "#66704A",
    accentHex: "#D9AC84",
    sizes: ["XS", "S", "M", "L", "XL"],
    image: "/images/wardrobe-kurtis.avif",
    modelKey: "embroidered-kurti",
    badge: "Ajmer Edit",
    description:
      "An effortless everyday silhouette in breathable olive-sage Chanderi linen, adorned with delicate blush-rose floral embroidery around the neckline placket and cuffs.",
    careInstructions: [
      "Dry clean recommended",
      "Iron on low silk setting on reverse",
      "Store in breathable garment bag",
    ],
  },
  {
    id: "rk-anarkali-04",
    slug: "rajpootana-heritage-couture-ensemble",
    name: "Rajpootana Royal Couture Ensemble",
    subtitle: "Signature Palace Atelier Silk Drape & Embroidered Suit",
    category: "Anarkalis",
    collectionTag: "Featured",
    price: 36500,
    fabric: "Pure Tissue Silk & Chanderi Lining",
    craft: "Jaipur Gota Patti & Zardozi Border",
    colorName: "Champagne Ivory & Crimson Gold",
    colorHex: "#EFE2CE",
    accentHex: "#D4AF37",
    sizes: ["XS", "S", "M", "L", "XL"],
    image: "/images/hero-campaign.avif",
    modelKey: "anarkali-suit",
    badge: "Runway Showstopper",
    description:
      "Tailored in our Rajasthan atelier with flowing silk kalis and heritage gold gota-patti borders—crafted for ceremonial grandeur and effortless twirl.",
    careInstructions: [
      "Specialist dry clean only",
      "Support weight on wide contoured wooden hanger",
      "Keep wrapped in acid-free tissue paper",
    ],
  },
  {
    id: "rk-kanjeevaram-05",
    slug: "nilambari-indigo-bandhani-banarasi-saree",
    name: "Nilambari Indigo Bandhani Silk Saree",
    subtitle: "Royal Indigo Crape Silk with Zari Bandhej & Gold Border",
    category: "Sarees",
    collectionTag: "Bestsellers",
    price: 32900,
    fabric: "Pure Crape Mulberry Silk",
    craft: "Hand-Tied Bandhani & Banarasi Zari",
    colorName: "Midnight Indigo & Antique Gold",
    colorHex: "#1E2D7D",
    accentHex: "#DFB858",
    sizes: ["Free Size (6.3m with Blouse)"],
    image: "/images/saree-indigo-kanjeevaram.avif",
    modelKey: "bridal-ethnic",
    badge: "Heirloom",
    description:
      "Hand-tied bandhani motifs over deep royal indigo crape silk, framed with an ornate woven Banarasi gold zari border and diamond-jaal pallu.",
    careInstructions: [
      "Dry clean only",
      "Air in indirect shade twice a year",
      "Store separately in pure cotton bag",
    ],
  },
  {
    id: "rk-festive-06",
    slug: "gulab-dusty-rose-zari-silk-saree",
    name: "Gulab Dusty Rose Festive Silk Saree",
    subtitle: "Lustrous Mauve-Rose Tissue Silk with Woven Gold Buttis",
    category: "Collections",
    collectionTag: "Featured",
    price: 22400,
    fabric: "Pure Tissue Mulberry Silk",
    craft: "Banarasi Gold Butti & Broad Zari Border",
    colorName: "Dusty Rose & Muted Gold",
    colorHex: "#9C605C",
    accentHex: "#CFA468",
    sizes: ["Free Size (6.3m with Blouse)"],
    image: "/images/wardrobe-festive.avif",
    modelKey: "designer-saree",
    badge: "Festive Edit",
    description:
      "Warm rose-mauve silk tissue woven with scattered gold buttis and a fluid, luminous zari border designed for twilight festivities.",
    careInstructions: [
      "Dry clean only",
      "Store wrapped in unbleached muslin",
      "Steam lightly from reverse",
    ],
  },
  {
    id: "rk-saree-07",
    slug: "kalyani-rosewood-kanjeevaram-saree",
    name: "Kalyani Rosewood Kanjeevaram Saree",
    subtitle: "Plum-Rose Bridal Mulberry Silk with Temple Zari Pallu",
    category: "Sarees",
    collectionTag: "New Arrivals",
    price: 34400,
    fabric: "Heavyweight 3-Ply Kanjeevaram Silk",
    craft: "Traditional Korvai Zari Weave",
    colorName: "Plum Rosewood & Antique Gold",
    colorHex: "#7A4858",
    accentHex: "#C89D48",
    sizes: ["Free Size (6.3m with Blouse)"],
    image: "/images/anarkali-ivory-royal.avif",
    modelKey: "designer-saree",
    description:
      "Rich plum-rosewood mulberry silk woven with finely detailed botanical zari motifs and an heirloom brocade border.",
    careInstructions: [
      "Dry clean only",
      "Refold regularly in soft cotton cloth",
    ],
  },
  {
    id: "rk-rail-08",
    slug: "ajmer-signature-trousseau-rail-edit",
    name: "Ajmer Signature Trousseau Trio",
    subtitle: "Curated Olive Kurti, Ivory Banarasi & Dusty Rose Saree Edit",
    category: "Collections",
    collectionTag: "Bestsellers",
    price: 49500,
    fabric: "Chanderi Linen & Pure Banarasi Silk",
    craft: "Hand Embroidery & Kadwa Zari",
    colorName: "Sage, Ivory & Dusty Rose",
    colorHex: "#66704A",
    accentHex: "#9A5337",
    sizes: ["S", "M", "L", "XL"],
    image: "/images/clothing-rail-hero.avif",
    modelKey: "embroidered-kurti",
    description:
      "Our signature Ajmer boutique trio combining an embroidered olive kurti, ivory-gold Banarasi silk drape, and dusty-rose festive saree.",
    careInstructions: [
      "Dry clean only",
      "Store separately in breathable garment bags",
    ],
  },
];

export function isTransparentCutout(
  src: string,
  explicitFlag?: boolean | null
): boolean {
  if (typeof explicitFlag === "boolean") return explicitFlag;
  return /\/(?:garment-|garments\/|collections\/\d|\d{2}-)/.test(src);
}

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "t1",
    name: "Ananya Singhania",
    city: "Jaipur",
    occasion: "Sister's Sangeet",
    quote:
      "The Maharani Banarasi drape felt weightless yet regal. Every fold caught the courtyard lights exactly like a heritage heirloom piece.",
    purchasedItem: "Maharani Crimson Banarasi Silk Saree",
  },
  {
    id: "t2",
    name: "Meera Subramanian",
    city: "Ajmer",
    occasion: "Family Ritual",
    quote:
      "The olive floral kurti and ivory Banarasi saree feel effortless yet deeply rooted in craft. Truly worth dressing up for.",
    purchasedItem: "Baagh Sage Floral Embroidered Kurti",
  },
  {
    id: "t3",
    name: "Kavya Malhotra",
    city: "New Delhi",
    occasion: "Diwali Soirée",
    quote:
      "The dusty rose silk tissue drapes like liquid light. I have never received as many compliments on weave and comfort.",
    purchasedItem: "Gulab Dusty Rose Festive Silk Saree",
  },
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
