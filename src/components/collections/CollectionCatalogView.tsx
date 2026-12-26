"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpDown, ChevronDown, Heart, Search, SlidersHorizontal, Star, X } from "lucide-react";
import {
  CollectionMeta,
  CollectionProduct,
  findMatchingCollections,
  formatINR,
  getPriceCapForCollection,
} from "@/data/collectionCatalog";
import { useCart } from "@/context/CartContext";
import { isTransparentCutout } from "@/data/products";
import { ProductDetails } from "@/components/storefront/ProductDetails";
import { FloatingWhatsApp } from "@/components/storefront/FloatingWhatsApp";

type SortOption = "featured" | "newest" | "price-asc" | "price-desc";
type PriceRangeId =
  | "under-400"
  | "401-500"
  | "under-500"
  | "501-1000"
  | "1001-1500"
  | "1501-3500"
  | "3501-8000"
  | "8001-18000"
  | "above-18000";

const PRICE_BRACKETS: Array<{ id: PriceRangeId; label: string; min: number; max: number }> = [
  { id: "under-400", label: "Under ₹400", min: 0, max: 400 },
  { id: "401-500", label: "₹401 – ₹500", min: 401, max: 500 },
  { id: "under-500", label: "Under ₹500", min: 0, max: 500 },
  { id: "501-1000", label: "₹501 – ₹1,000", min: 501, max: 1000 },
  { id: "1001-1500", label: "₹1,001 – ₹1,500", min: 1001, max: 1500 },
  { id: "1501-3500", label: "₹1,501 – ₹3,500", min: 1501, max: 3500 },
  { id: "3501-8000", label: "₹3,501 – ₹8,000", min: 3501, max: 8000 },
  { id: "8001-18000", label: "₹8,001 – ₹18,000", min: 8001, max: 18000 },
  { id: "above-18000", label: "Above ₹18,000", min: 18001, max: Infinity },
];

const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];

function FilterAccordionRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-[#22211E]/12">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-4 text-left"
      >
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#22211E]">
          {label}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[#4C4740] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && <div className="pb-4 pt-1">{children}</div>}
    </div>
  );
}

export function CollectionCatalogView({
  meta,
  products,
}: {
  meta: CollectionMeta;
  products: CollectionProduct[];
}) {
  const router = useRouter();
  const { openProductDetails } = useCart();

  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedFabrics, setSelectedFabrics] = useState<string[]>([]);
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>([]);
  const [selectedPatterns, setSelectedPatterns] = useState<string[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<PriceRangeId[]>([]);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [selectedSleeves, setSelectedSleeves] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(18);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearchQuery(q);
  }, []);

  const toggleItem = (value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const togglePrice = (id: PriceRangeId) => {
    setSelectedPrices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleWishlist = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const clearAllFilters = () => {
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedCategories([]);
    setSelectedFabrics([]);
    setSelectedOccasions([]);
    setSelectedPatterns([]);
    setSelectedPrices([]);
    setSelectedStyles([]);
    setSelectedSleeves([]);
    setSearchQuery("");
  };

  // Derive distinct filter options strictly from this collection's products
  const priceCap = getPriceCapForCollection(meta.slug);
  const groupByTopCategory = meta.slug === "all" || priceCap !== null;

  const relevantPriceBrackets = useMemo(() => {
    if (priceCap === 500) {
      return PRICE_BRACKETS.filter((b) => b.id === "under-400" || b.id === "401-500");
    }
    if (priceCap === 1000) {
      return PRICE_BRACKETS.filter((b) => b.id === "under-500" || b.id === "501-1000");
    }
    if (priceCap === 1500) {
      return PRICE_BRACKETS.filter(
        (b) => b.id === "under-500" || b.id === "501-1000" || b.id === "1001-1500"
      );
    }
    return PRICE_BRACKETS.filter(
      (b) => b.id !== "under-400" && b.id !== "401-500"
    );
  }, [priceCap]);

  const filterOptions = useMemo(() => {
    const sizeSet = new Set<string>();
    const colorMap = new Map<string, string>();
    const categorySet = new Set<string>();
    const fabricSet = new Set<string>();
    const occasionSet = new Set<string>();
    const patternSet = new Set<string>();
    const styleSet = new Set<string>();
    const sleeveSet = new Set<string>();

    for (const p of products) {
      p.sizes.forEach((s) => sizeSet.add(s));
      colorMap.set(p.colorName, p.colorHex);
      categorySet.add(groupByTopCategory ? p.category : p.subcategory);
      fabricSet.add(p.fabric);
      occasionSet.add(p.occasion);
      patternSet.add(p.pattern);
      styleSet.add(p.styleTag);
      sleeveSet.add(p.sleeveLength);
    }

    return {
      sizes: ALL_SIZES.filter((s) => sizeSet.has(s)),
      colors: Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex })),
      categories: Array.from(categorySet),
      fabrics: Array.from(fabricSet),
      occasions: Array.from(occasionSet),
      patterns: Array.from(patternSet),
      styles: Array.from(styleSet),
      sleeves: Array.from(sleeveSet),
    };
  }, [products, groupByTopCategory]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];

    const list = products.filter((p) => {
      if (tokens.length > 0) {
        const haystack = [
          p.name,
          p.subtitle,
          p.category,
          p.subcategory,
          p.fabric,
          p.craft,
          p.colorName,
          p.occasion,
          p.pattern,
          p.styleTag,
          p.description,
        ]
          .join(" ")
          .toLowerCase();
        if (!tokens.every((token) => haystack.includes(token))) {
          return false;
        }
      }
      if (selectedSizes.length > 0 && !selectedSizes.some((s) => p.sizes.includes(s))) {
        return false;
      }
      if (selectedColors.length > 0 && !selectedColors.includes(p.colorName)) {
        return false;
      }
      const catValue = groupByTopCategory ? p.category : p.subcategory;
      if (selectedCategories.length > 0 && !selectedCategories.includes(catValue)) {
        return false;
      }
      if (selectedFabrics.length > 0 && !selectedFabrics.includes(p.fabric)) {
        return false;
      }
      if (selectedOccasions.length > 0 && !selectedOccasions.includes(p.occasion)) {
        return false;
      }
      if (selectedPatterns.length > 0 && !selectedPatterns.includes(p.pattern)) {
        return false;
      }
      if (selectedPrices.length > 0) {
        const matchesBracket = selectedPrices.some((id) => {
          const b = PRICE_BRACKETS.find((br) => br.id === id);
          return b ? p.price >= b.min && p.price <= b.max : false;
        });
        if (!matchesBracket) return false;
      }
      if (selectedStyles.length > 0 && !selectedStyles.includes(p.styleTag)) {
        return false;
      }
      if (selectedSleeves.length > 0 && !selectedSleeves.includes(p.sleeveLength)) {
        return false;
      }
      return true;
    });

    if (sortBy === "price-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "newest") {
      return [...list].sort(
        (a, b) =>
          (b.collectionTag === "New Arrivals" ? 1 : 0) -
          (a.collectionTag === "New Arrivals" ? 1 : 0)
      );
    }
    return list;
  }, [
    products,
    groupByTopCategory,
    selectedSizes,
    selectedColors,
    selectedCategories,
    selectedFabrics,
    selectedOccasions,
    selectedPatterns,
    selectedPrices,
    selectedStyles,
    selectedSleeves,
    searchQuery,
    sortBy,
  ]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  useEffect(() => {
    setVisibleCount(18);
  }, [
    meta.slug,
    searchQuery,
    sortBy,
    selectedSizes,
    selectedColors,
    selectedCategories,
    selectedFabrics,
    selectedOccasions,
    selectedPatterns,
    selectedPrices,
    selectedStyles,
    selectedSleeves,
  ]);

  const activeFilterCount =
    (searchQuery.trim() ? 1 : 0) +
    selectedSizes.length +
    selectedColors.length +
    selectedCategories.length +
    selectedFabrics.length +
    selectedOccasions.length +
    selectedPatterns.length +
    selectedPrices.length +
    selectedStyles.length +
    selectedSleeves.length;

  const renderCheckboxList = (
    options: string[],
    selected: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => (
    <div className="space-y-2.5">
      {options.map((opt) => {
        const checked = selected.includes(opt);
        return (
          <label
            key={opt}
            className="flex cursor-pointer items-center gap-2.5 text-xs text-[#4C4740] hover:text-[#22211E]"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleItem(opt, setter)}
              className="h-3.5 w-3.5 rounded-[2px] border-[#22211E]/30 accent-[#22211E]"
            />
            <span className={checked ? "font-medium text-[#22211E]" : ""}>{opt}</span>
          </label>
        );
      })}
    </div>
  );

  const renderSidebarContent = () => (
    <div>
      <div className="flex items-center justify-between border-b border-[#22211E]/12 pb-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#22211E]" />
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-[#22211E]">
            FILTER
          </span>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-[11px] font-medium text-[#9A5337] hover:underline"
          >
            Clear ({activeFilterCount})
          </button>
        )}
      </div>

      <FilterAccordionRow label="SIZE">
        <div className="flex flex-wrap gap-1.5">
          {filterOptions.sizes.map((size) => {
            const active = selectedSizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleItem(size, setSelectedSizes)}
                className={`min-w-[38px] border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? "border-[#22211E] bg-[#22211E] text-white"
                    : "border-[#22211E]/20 bg-white text-[#302D29] hover:border-[#22211E]"
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </FilterAccordionRow>

      <FilterAccordionRow label="COLORS">
        <div className="space-y-2">
          {filterOptions.colors.map((c) => {
            const active = selectedColors.includes(c.name);
            return (
              <label
                key={c.name}
                className="flex cursor-pointer items-center gap-2.5 text-xs text-[#4C4740] hover:text-[#22211E]"
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleItem(c.name, setSelectedColors)}
                  className="h-3.5 w-3.5 rounded-[2px] border-[#22211E]/30 accent-[#22211E]"
                />
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-[#22211E]/25"
                  style={{ backgroundColor: c.hex }}
                />
                <span className={active ? "font-medium text-[#22211E]" : ""}>{c.name}</span>
              </label>
            );
          })}
        </div>
      </FilterAccordionRow>

      <FilterAccordionRow label="CATEGORY">
        {renderCheckboxList(filterOptions.categories, selectedCategories, setSelectedCategories)}
      </FilterAccordionRow>

      <FilterAccordionRow label="FABRIC">
        {renderCheckboxList(filterOptions.fabrics, selectedFabrics, setSelectedFabrics)}
      </FilterAccordionRow>

      <FilterAccordionRow label="OCCASION">
        {renderCheckboxList(filterOptions.occasions, selectedOccasions, setSelectedOccasions)}
      </FilterAccordionRow>

      <FilterAccordionRow label="PATTERN AND PRINT">
        {renderCheckboxList(filterOptions.patterns, selectedPatterns, setSelectedPatterns)}
      </FilterAccordionRow>

      <FilterAccordionRow label="PRICE RANGE">
        <div className="space-y-2.5">
          {relevantPriceBrackets.map((bracket) => {
            const checked = selectedPrices.includes(bracket.id);
            return (
              <label
                key={bracket.id}
                className="flex cursor-pointer items-center gap-2.5 text-xs text-[#4C4740] hover:text-[#22211E]"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePrice(bracket.id)}
                  className="h-3.5 w-3.5 rounded-[2px] border-[#22211E]/30 accent-[#22211E]"
                />
                <span className={checked ? "font-medium text-[#22211E]" : ""}>
                  {bracket.label}
                </span>
              </label>
            );
          })}
        </div>
      </FilterAccordionRow>

      <FilterAccordionRow label="STYLE">
        {renderCheckboxList(filterOptions.styles, selectedStyles, setSelectedStyles)}
      </FilterAccordionRow>

      <FilterAccordionRow label="SLEEVE LENGTH">
        {renderCheckboxList(filterOptions.sleeves, selectedSleeves, setSelectedSleeves)}
      </FilterAccordionRow>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-[#22211E]">
      {/* Dedicated Top Search Engine Bar (replaces storefront navbar inside explore catalog) */}
      <header className="sticky top-0 z-30 border-b border-[#22211E]/10 bg-[#FAF7F2] px-4 py-3.5 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 sm:gap-5">
          <Link
            href="/"
            aria-label="Back to home"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#22211E]/15 bg-white px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-[#22211E] transition-colors hover:border-[#9A5337] hover:text-[#9A5337]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Home</span>
          </Link>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = searchQuery.trim();
              if (!trimmed) return;
              const matches = findMatchingCollections(trimmed);
              if (matches.length > 0 && matches[0].slug !== meta.slug) {
                router.push(`/collections/${matches[0].slug}`);
              } else if (filteredProducts.length === 0 && meta.slug !== "all") {
                router.push(`/collections/all?q=${encodeURIComponent(trimmed)}`);
              }
            }}
            className="relative mx-auto flex w-full max-w-2xl items-center"
          >
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 h-4 w-4 text-[#6B665E]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search straight suits, kurtis, sarees, blouses, fabrics, colors..."
              aria-label="Search collections"
              data-testid="catalog-search-input"
              className="w-full rounded-full border border-[#22211E]/20 bg-white py-2.5 pl-11 pr-10 text-sm text-[#22211E] placeholder:text-[#8E877E] shadow-[0_2px_10px_rgba(34,24,14,0.04)] transition-colors focus:border-[#9A5337] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 flex h-6 w-6 items-center justify-center rounded-full text-[#6B665E] hover:bg-[#F2ECE1] hover:text-[#22211E]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          <span className="hidden shrink-0 text-xs text-[#6B665E] md:inline">
            {filteredProducts.length} results
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-16 pt-4 sm:px-8 lg:px-10">
        <div className="flex items-start gap-8 lg:gap-10">
          {/* Left Filter Sidebar matching reference layout */}
          <aside
            aria-label="Filter collection"
            className="hidden w-[240px] shrink-0 pt-2 lg:block xl:w-[260px]"
          >
            <div className="sticky top-20">{renderSidebarContent()}</div>
          </aside>

          {/* Right Main Column: Breadcrumb, Category Banner, Count + Sort Bar, 3-Col Grid */}
          <div className="min-w-0 flex-1">
            {/* Subtle breadcrumb + description line above banner */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B665E]">
              <p className="truncate">
                <Link href="/" className="hover:text-[#22211E]">
                  Home
                </Link>
                <span className="mx-1.5">/</span>
                <span className="text-[#22211E]">{meta.title}</span>
                <span className="mx-2 hidden text-[#8E877E] sm:inline">—</span>
                <span className="hidden text-[#6B665E] sm:inline">{meta.description}</span>
              </p>
            </div>

            {/* Category Banner (rich crimson-maroon backdrop + garment showcase + bold serif title) */}
            <div className="relative flex h-[145px] w-full items-center justify-between overflow-hidden bg-gradient-to-r from-[#5D060E] via-[#8E0A16] to-[#460307] px-6 sm:h-[185px] sm:px-12 lg:h-[210px] lg:px-16">
              <div className="relative z-10 flex h-full items-end pt-3 sm:ml-[18%]">
                <img
                  src={meta.bannerImage}
                  alt={meta.title}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  className="h-[130px] w-auto object-contain object-bottom drop-shadow-[0_12px_22px_rgba(0,0,0,0.45)] sm:h-[170px] lg:h-[195px]"
                />
              </div>

              <div className="relative z-10 ml-auto text-right">
                <h1 className="font-atelier text-2xl font-normal uppercase tracking-[0.06em] text-white sm:text-4xl lg:text-5xl">
                  {meta.bannerTitle}
                </h1>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_45%,rgba(255,255,255,0.09)_0%,transparent_60%)]"
              />
            </div>

            {/* Count + Sort Bar */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="inline-flex items-center gap-1.5 border border-[#22211E]/20 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#22211E] lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
                </button>
                <p className="text-xs text-[#6B665E]" data-testid="collection-product-count">
                  {filteredProducts.length} products
                </p>
              </div>

              <label className="relative flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[#6B665E]">
                <ArrowUpDown className="h-3.5 w-3.5 text-[#22211E]" />
                <span className="hidden sm:inline">SORT</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort products"
                  data-testid="collection-sort-select"
                  className="cursor-pointer appearance-none bg-transparent pr-5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#22211E] focus:outline-none"
                >
                  <option value="featured">FEATURED</option>
                  <option value="newest">NEWEST</option>
                  <option value="price-asc">PRICE: LOW TO HIGH</option>
                  <option value="price-desc">PRICE: HIGH TO LOW</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-[#22211E]" />
              </label>
            </div>

            {/* Active Filter Chips when any filter applied */}
            {activeFilterCount > 0 && (
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {[
                  ...(searchQuery.trim()
                    ? [{ label: `"${searchQuery.trim()}"`, clear: () => setSearchQuery("") }]
                    : []),
                  ...selectedSizes.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedSizes) })),
                  ...selectedColors.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedColors) })),
                  ...selectedCategories.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedCategories) })),
                  ...selectedFabrics.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedFabrics) })),
                  ...selectedOccasions.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedOccasions) })),
                  ...selectedPatterns.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedPatterns) })),
                  ...selectedPrices.map((id) => ({
                    label: PRICE_BRACKETS.find((b) => b.id === id)?.label ?? id,
                    clear: () => togglePrice(id),
                  })),
                  ...selectedStyles.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedStyles) })),
                  ...selectedSleeves.map((v) => ({ label: v, clear: () => toggleItem(v, setSelectedSleeves) })),
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.clear}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#22211E]/18 bg-[#FAF7F2] px-3 py-1 text-[11px] text-[#22211E] hover:border-[#22211E]"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[11px] font-medium text-[#9A5337] hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* 3-Column Product Grid matching reference screenshot */}
            {filteredProducts.length === 0 ? (
              <div className="border border-[#22211E]/10 bg-[#FAF7F2] py-16 text-center">
                <p className="font-atelier text-2xl text-[#22211E]">
                  No products match the selected filters
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-4 bg-[#22211E] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div
                data-testid="collection-product-grid"
                className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3"
              >
                {visibleProducts.map((product, index) => {
                  const isTransparent = isTransparentCutout(product.image, product.isTransparent);
                  const isSaved = wishlistIds.includes(product.id);
                  const isAboveFold = index < 6;
                  return (
                    <article key={product.id} className="group flex flex-col">
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4EFE6]">
                        <button
                          type="button"
                          onClick={() => openProductDetails(product)}
                          aria-label={`View ${product.name}`}
                          className="h-full w-full text-left"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            loading={isAboveFold ? "eager" : "lazy"}
                            decoding={isAboveFold ? "sync" : "async"}
                            fetchPriority={index < 3 ? "high" : "auto"}
                            className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                              isTransparent ? "object-contain p-3" : "object-cover object-top"
                            }`}
                          />
                        </button>

                        {/* Bottom-left Rating Pill */}
                        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-[3px] bg-white/95 px-2 py-0.5 text-[11px] font-medium text-[#22211E] shadow-sm">
                          <Star className="h-3 w-3 fill-[#E26A7E] text-[#E26A7E]" />
                          <span>
                            {product.rating.toFixed(1)} | ({product.reviewCount})
                          </span>
                        </div>

                        {/* Bottom-right Wishlist Heart */}
                        <button
                          type="button"
                          onClick={(e) => toggleWishlist(e, product.id)}
                          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                          className="absolute bottom-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/20 text-white transition hover:bg-black/40"
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              isSaved ? "fill-[#E26A7E] text-[#E26A7E]" : "text-white"
                            }`}
                          />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => openProductDetails(product)}
                        className="mt-2.5 block w-full text-left"
                      >
                        <h2 className="truncate text-[13px] font-normal text-[#22211E] group-hover:text-[#9A5337]">
                          {product.name}
                        </h2>
                      </button>

                      <div className="mt-1 flex items-baseline gap-2 text-[13px]">
                        <span className="font-semibold text-[#22211E]">
                          {formatINR(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="text-xs text-[#8E877E] line-through">
                            {formatINR(product.originalPrice)}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {visibleCount < filteredProducts.length && (
              <div className="mt-10 flex flex-col items-center gap-2 text-center">
                <p className="text-xs text-[#6B665E]">
                  Showing {visibleProducts.length} of {filteredProducts.length} products
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 18)}
                  className="rounded-full border border-[#22211E]/25 bg-[#FAF7F2] px-7 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#22211E] transition hover:border-[#9A5337] hover:bg-[#9A5337] hover:text-white"
                >
                  Load More Products
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden">
          <div className="flex items-center justify-between border-b border-[#22211E]/12 px-5 py-4">
            <span className="text-xs font-medium uppercase tracking-[0.2em]">FILTER</span>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              aria-label="Close filters"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pt-2">{renderSidebarContent()}</div>
          <div className="border-t border-[#22211E]/12 p-4">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="w-full bg-[#22211E] py-3 text-xs font-medium uppercase tracking-[0.16em] text-white"
            >
              Apply ({filteredProducts.length} products)
            </button>
          </div>
        </div>
      )}

      <ProductDetails />
      <FloatingWhatsApp />
    </div>
  );
}
