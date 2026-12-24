"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { ALL_COLLECTION_PRODUCTS, formatINR } from "@/data/collectionCatalog";
import { PRODUCTS, isTransparentCutout } from "@/data/products";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";
import { useCart } from "@/context/CartContext";
import { Product } from "@/types";

const QUICK_SEARCH_TERMS = ["Kurtis", "Straight Suits", "Sarees", "Blouses", "Cardigans"];

interface HeaderSearchProps {
  /** Renders inline desktop navbar bar vs full-width expandable mobile header row */
  variant: "desktop" | "mobile";
  isOpen?: boolean;
  onClose?: () => void;
}

/**
 * Editorial search console for the top storefront header. Filters active collection
 * and new-arrival garments by name, category, fabric, craft, and color, opening
 * the quick-view ProductDetails modal directly when an item is chosen.
 */
export function HeaderSearch({
  variant,
  isOpen = true,
  onClose,
}: HeaderSearchProps) {
  const { openProductDetails, searchableProducts } = useCart();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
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
    setActiveIndex(0);
  }, [query]);

  // Focus mobile search field automatically when opened
  useEffect(() => {
    if (variant === "mobile" && isOpen) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [variant, isOpen]);

  // Global "/" shortcut focuses desktop search console
  useEffect(() => {
    if (variant !== "desktop") return;
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      if (window.innerWidth < 1024) return;
      e.preventDefault();
      inputRef.current?.focus();
      setFocused(true);
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [variant]);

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

  const handleSelectItem = (item: Product) => {
    openProductDetails(item);
    setFocused(false);
    setQuery("");
    onClose?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setFocused(false);
      inputRef.current?.blur();
      onClose?.();
      return;
    }

    if (results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocused(true);
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocused(true);
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[activeIndex] ?? results[0];
      if (target) handleSelectItem(target);
    }
  };

  if (variant === "mobile" && !isOpen) return null;

  const showDropdown = variant === "mobile" ? focused || query.trim().length > 0 : focused;
  const trimmed = query.trim();

  return (
    <div
      ref={containerRef}
      className={
        variant === "desktop"
          ? "relative hidden lg:block lg:w-44 xl:w-64"
          : "relative border-t border-[#302D29]/10 bg-[#F8F4EB] px-5 py-3 lg:hidden"
      }
    >
      <div className="relative flex items-center">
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
          aria-label="Search garments"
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
      </div>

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
          {/* Quick filter chips */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[#22211E]/10 bg-[#F3EEE5]/75 px-3.5 py-2.5">
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#8E6D5B]">
              Popular:
            </span>
            {QUICK_SEARCH_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  setFocused(true);
                  inputRef.current?.focus();
                }}
                className="rounded-[3px] border border-[#22211E]/15 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#22211E] transition hover:border-[#9A5337] hover:text-[#9A5337]"
              >
                {term}
              </button>
            ))}
          </div>

          {results.length === 0 ? (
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
            <div className="max-h-[340px] divide-y divide-[#22211E]/10 overflow-y-auto">
              <div className="px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#8E6D5B]">
                {trimmed
                  ? `${results.length} matching item${results.length === 1 ? "" : "s"}`
                  : "Featured items"}
              </div>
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
                href="/collections/all"
                onClick={() => {
                  setFocused(false);
                  onClose?.();
                }}
                className="flex items-center justify-between bg-[#F3EEE5]/80 px-3.5 py-2.5 text-xs font-medium text-[#9A5337] transition hover:bg-[#EFE8DC]"
              >
                <span>Browse all women&apos;s collections with filters</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
