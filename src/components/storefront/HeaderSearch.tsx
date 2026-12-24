"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Tag, X } from "lucide-react";
import {
  ALL_COLLECTION_PRODUCTS,
  findMatchingCollections,
  formatINR,
} from "@/data/collectionCatalog";
import { PRODUCTS, isTransparentCutout } from "@/data/products";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";
import { useCart } from "@/context/CartContext";
import { Product } from "@/types";

const QUICK_SEARCH_TERMS: Array<{ label: string; slug: string }> = [
  { label: "Kurtis", slug: "kurtis" },
  { label: "Straight Suits", slug: "straight-suits" },
  { label: "Sarees", slug: "sarees" },
  { label: "Blouses", slug: "blouses" },
  { label: "Cardigans", slug: "cardigans" },
];

interface HeaderSearchProps {
  /** Renders inline desktop navbar bar vs full-width expandable mobile header row */
  variant: "desktop" | "mobile";
  isOpen?: boolean;
  onClose?: () => void;
}

/**
 * Editorial search console for the top storefront header. Matches collection pages
 * (e.g. searching "sarees" redirects to `/collections/sarees`) as well as individual
 * products, and falls back to `/collections/all?q=...` for general keyword searches.
 */
export function HeaderSearch({
  variant,
  isOpen = true,
  onClose,
}: HeaderSearchProps) {
  const router = useRouter();
  const { openProductDetails, searchableProducts } = useCart();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const searchableItems = useMemo<Product[]>(() => {
    if (searchableProducts.length > 0) {
      return searchableProducts;
    }
    const combined: Product[] = [...ALL_COLLECTION_PRODUCTS, ...PRODUCTS];
    const seen = new Set<string>();
    return combined
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      })
      .map((item) => ({ ...item, image: resolveMediaUrl(item.image) }));
  }, [searchableProducts]);

  const matchedCollections = useMemo(
    () => findMatchingCollections(query).slice(0, 3),
    [query]
  );

  const results = useMemo(() => {
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    if (tokens.length === 0) {
      return searchableItems.slice(0, 5);
    }

    return searchableItems.filter((item) => {
      const haystack = [
        item.name,
        item.subtitle,
        item.category,
        item.collectionTag,
        item.fabric,
        item.craft,
        item.colorName,
        item.description,
        ...(item.keywords ?? []),
      ]
        .join(" ")
        .toLowerCase();

      return tokens.every((token) => haystack.includes(token));
    });
  }, [query, searchableItems]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query]);

  // Focus mobile search field automatically when opened
  useEffect(() => {
    if (variant === "mobile" && isOpen) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [variant, isOpen]);

  // Dismiss dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const navigateToCollection = (href: string) => {
    setFocused(false);
    setQuery("");
    onClose?.();
    router.push(href);
  };

  const handleSelectItem = (item: Product) => {
    openProductDetails(item);
    setFocused(false);
    setQuery("");
    onClose?.();
  };

  const submitSearchRedirect = () => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;

    if (matchedCollections.length > 0) {
      navigateToCollection(`/collections/${matchedCollections[0].slug}`);
      return;
    }

    navigateToCollection(`/collections/all?q=${encodeURIComponent(trimmedQuery)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setFocused(false);
      inputRef.current?.blur();
      onClose?.();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && results[activeIndex]) {
        handleSelectItem(results[activeIndex]);
        return;
      }
      if (query.trim()) {
        submitSearchRedirect();
        return;
      }
      if (results[0]) {
        handleSelectItem(results[0]);
      }
      return;
    }

    if (results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocused(true);
      setActiveIndex((prev) => (prev < 0 ? 0 : (prev + 1) % results.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocused(true);
      setActiveIndex((prev) =>
        prev <= 0 ? results.length - 1 : (prev - 1 + results.length) % results.length
      );
    }
  };

  if (variant === "mobile" && !isOpen) return null;

  const showDropdown = variant === "mobile" ? focused || query.trim().length > 0 : focused;
  const trimmed = query.trim();
  const primaryCollection = matchedCollections[0] ?? null;
  const fallbackHref = primaryCollection
    ? `/collections/${primaryCollection.slug}`
    : trimmed
      ? `/collections/all?q=${encodeURIComponent(trimmed)}`
      : "/collections/all";

  return (
    <div
      ref={containerRef}
      className={
        variant === "desktop"
          ? "relative hidden lg:block lg:w-44 xl:w-64"
          : "relative border-t border-[#302D29]/10 bg-[#F8F4EB] px-5 py-3 lg:hidden"
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearchRedirect();
        }}
        className="relative flex items-center"
      >
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#7A6154]"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search suits, kurtis, sarees, blouses..."
          aria-label="Search garments and collections"
          data-testid={`header-search-input-${variant}`}
          className="w-full rounded-[4px] border border-[#22211E]/20 bg-[#FAF7F2] py-1.5 pl-8 pr-8 text-xs text-[#22211E] placeholder:text-[#7A7369] transition focus:border-[#9A5337] focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="absolute right-2 rounded p-0.5 text-[#6B665E] transition hover:text-[#22211E]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Search results"
          data-testid={`header-search-results-${variant}`}
          className={
            variant === "desktop"
              ? "absolute right-0 top-[calc(100%+8px)] z-50 w-[340px] overflow-hidden rounded-[6px] border border-[#22211E]/15 bg-[#FAF7F2] shadow-2xl"
              : "mt-2.5 overflow-hidden rounded-[6px] border border-[#22211E]/15 bg-[#FAF7F2] shadow-xl"
          }
        >
          {/* Quick filter chips — redirect directly to the collection */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[#22211E]/10 bg-[#F3EEE5]/75 px-3.5 py-2.5">
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#8E6D5B]">
              Popular:
            </span>
            {QUICK_SEARCH_TERMS.map((term) => (
              <Link
                key={term.slug}
                href={`/collections/${term.slug}`}
                onClick={() => {
                  setFocused(false);
                  setQuery("");
                  onClose?.();
                }}
                className="rounded-[3px] border border-[#22211E]/15 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#22211E] transition hover:border-[#9A5337] hover:text-[#9A5337]"
              >
                {term.label}
              </Link>
            ))}
          </div>

          {/* Matching Collections Direct Links */}
          {matchedCollections.length > 0 && (
            <div className="border-b border-[#22211E]/10 bg-white/70">
              <div className="px-3.5 pt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#8E6D5B]">
                Collections
              </div>
              <div className="divide-y divide-[#22211E]/10">
                {matchedCollections.map((col) => (
                  <Link
                    key={col.slug}
                    href={`/collections/${col.slug}`}
                    onClick={() => {
                      setFocused(false);
                      setQuery("");
                      onClose?.();
                    }}
                    className="flex items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-[#F3EEE5]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9A5337]/12 text-[#9A5337]">
                        <Tag className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="font-atelier text-sm font-normal text-[#22211E]">
                          {col.title} Collection
                        </p>
                        <p className="text-[11px] text-[#6B665E]">
                          View all {col.title.toLowerCase()} with filters
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9A5337]" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results.length === 0 && matchedCollections.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-xs text-[#6B665E]">
                No items found for &ldquo;{trimmed}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="mt-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#9A5337] hover:underline"
              >
                Reset search
              </button>
            </div>
          ) : (
            <div className="max-h-[300px] divide-y divide-[#22211E]/10 overflow-y-auto">
              {results.length > 0 && (
                <div className="px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#8E6D5B]">
                  {trimmed
                    ? `${results.length} matching item${results.length === 1 ? "" : "s"}`
                    : "Featured items"}
                </div>
              )}
              {results.map((item, idx) => {
                const isActive = idx === activeIndex;
                const isTransparentGarment = isTransparentCutout(item.image, item.isTransparent);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => handleSelectItem(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition ${
                      isActive ? "bg-[#EFE8DC]" : "hover:bg-[#F3EEE5]"
                    }`}
                  >
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-[3px] border border-[#22211E]/10 bg-[#F4EFE6]">
                      <img
                        src={item.image}
                        alt={item.name}
                        className={`h-full w-full ${
                          isTransparentGarment
                            ? "object-contain p-1"
                            : "object-cover object-top"
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-atelier truncate text-sm font-normal text-[#22211E]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#6B665E]">
                        {item.category} · {item.fabric}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[#9A5337]">
                        {formatINR(item.price)}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8E6D5B]" />
                  </button>
                );
              })}
              <Link
                href={fallbackHref}
                onClick={() => {
                  setFocused(false);
                  setQuery("");
                  onClose?.();
                }}
                className="flex items-center justify-between bg-[#F3EEE5]/80 px-3.5 py-2.5 text-xs font-medium text-[#9A5337] transition hover:bg-[#EFE8DC]"
              >
                <span>
                  {primaryCollection
                    ? `View all ${primaryCollection.title} collection`
                    : trimmed
                      ? `Search "${trimmed}" in all collections`
                      : "Browse all women's collections with filters"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
