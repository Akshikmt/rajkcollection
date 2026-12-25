"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Product } from "@/types";
import { formatINR } from "@/data/products";
import { useCart } from "@/context/CartContext";

interface NewArrivalsSectionProps {
  products: Product[];
}

/**
 * Horizontal editorial New Arrivals showcase styled in the site's warm blush-pink
 * and walnut-terracotta palette, featuring left editorial typography with flourish,
 * View All toggle, compact 2x2 mobile grid slider (4 cards visible simultaneously),
 * and desktop 3-up horizontal carousel with side arrows.
 */
export function NewArrivalsSection({ products }: NewArrivalsSectionProps) {
  const { openProductDetails } = useCart();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [mobilePage, setMobilePage] = useState(0);

  const mobilePages = useMemo(() => {
    const pages: Product[][] = [];
    for (let i = 0; i < products.length; i += 4) {
      pages.push(products.slice(i, i + 4));
    }
    return pages;
  }, [products]);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  const updateMobileScrollState = useCallback(() => {
    const el = mobileTrackRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextPage = Math.round(el.scrollLeft / el.clientWidth);
    setMobilePage(Math.min(Math.max(0, nextPage), Math.max(0, mobilePages.length - 1)));
  }, [mobilePages.length]);

  useEffect(() => {
    if (showAll) return;
    updateScrollState();
    updateMobileScrollState();
    const onResize = () => {
      updateScrollState();
      updateMobileScrollState();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [showAll, products.length, updateScrollState, updateMobileScrollState]);

  const scrollByCard = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.offsetWidth + 20 : Math.max(260, Math.round(el.clientWidth / 3));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const scrollToMobilePage = (targetPage: number) => {
    const el = mobileTrackRef.current;
    if (!el) return;
    const clamped = Math.min(Math.max(0, targetPage), Math.max(0, mobilePages.length - 1));
    setMobilePage(clamped);
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section
      id="new-arrivals"
      aria-label="New Arrivals"
      className="relative scroll-mt-20 py-16 sm:py-24"
      style={{
        backgroundColor: "#F8ECE6",
        backgroundImage:
          "radial-gradient(ellipse at 14% 22%, rgba(252, 245, 240, 0.96) 0%, rgba(247, 232, 224, 0.5) 48%, transparent 78%), linear-gradient(135deg, #FBF4EF 0%, #F5E5DC 52%, #FAF3EE 100%)",
      }}
    >
      {/* Gradual top & bottom color transitions into neighboring #FAF7F2 sections */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-20 bg-gradient-to-b from-[#FAF7F2] via-[#FAF7F2]/60 to-transparent sm:h-28"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-20 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2]/60 to-transparent sm:h-28"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 sm:px-10 lg:grid-cols-12 lg:gap-6">
        {/* Left Editorial Column */}
        <div className="flex flex-col items-center text-center lg:col-span-3 lg:items-start lg:text-left">
          <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#8E6D5B]">
            Explore Our Latest Picks
          </p>

          <h2 className="font-atelier mt-3 text-[3.1rem] font-normal leading-[0.98] tracking-[-0.015em] sm:text-[3.5rem]">
            <span className="block text-[#3A251D]">New</span>
            <span className="block text-[#793C24]">Arrivals</span>
          </h2>

          {/* Ornamental warm-brown curve + star */}
          <svg
            width="164"
            height="18"
            viewBox="0 0 164 18"
            fill="none"
            aria-hidden="true"
            className="mt-2.5 text-[#9A5337]"
          >
            <path
              d="M2 8.5C34 5 72 13 114 9.5C128 8.3 139 6.5 147 6"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <path
              d="M156 2L157.3 6.2L161.5 7.5L157.3 8.8L156 13L154.7 8.8L150.5 7.5L154.7 6.2L156 2Z"
              fill="currentColor"
            />
          </svg>

          <p className="font-atelier mt-3 text-[15px] italic text-[#6D5448] sm:text-base">
            Fresh styles, timeless elegance.
          </p>

          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            data-testid="new-arrivals-view-all"
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#793C24]/45 bg-[#FCF7F3]/80 px-6 py-2 text-xs font-medium text-[#5A2B1A] transition hover:border-[#793C24] hover:bg-[#793C24] hover:text-white"
          >
            <span>{showAll ? "Show Carousel" : "View All →"}</span>
          </button>
        </div>

        {/* Right Portrait Carousel with Mobile 2x2 Grid Pager + Desktop Side Arrows */}
        <div className="lg:col-span-9">
          {showAll ? (
            <div
              data-testid="new-arrivals-grid"
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3"
            >
              {products.map((product) => (
                <ArrivalCard
                  key={product.id}
                  product={product}
                  onView={() => openProductDetails(product)}
                />
              ))}
            </div>
          ) : (
            <>
              {/* Mobile-only 2x2 Grid Slider (4 compact cards visible simultaneously) */}
              <div className="sm:hidden">
                <div
                  ref={mobileTrackRef}
                  onScroll={updateMobileScrollState}
                  data-testid="new-arrivals-mobile-track"
                  className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {mobilePages.map((pageItems, pageIdx) => (
                    <div
                      key={`mobile-page-${pageIdx}`}
                      className="grid w-full shrink-0 snap-start grid-cols-2 gap-2.5"
                    >
                      {pageItems.map((product) => (
                        <ArrivalCard
                          key={product.id}
                          product={product}
                          onView={() => openProductDetails(product)}
                        />
                      ))}
                    </div>
                  ))}
                </div>

                {mobilePages.length > 1 && (
                  <div className="mt-4 flex items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => scrollToMobilePage(mobilePage - 1)}
                      disabled={mobilePage === 0}
                      aria-label="Previous new arrivals page"
                      data-testid="new-arrivals-mobile-prev"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8C5B8] bg-[#FCF8F4] text-[#793C24] shadow-sm transition hover:border-[#793C24] hover:bg-white disabled:cursor-default disabled:opacity-35"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      {mobilePages.map((_, idx) => (
                        <button
                          key={`mobile-dot-${idx}`}
                          type="button"
                          onClick={() => scrollToMobilePage(idx)}
                          aria-label={`Show new arrivals page ${idx + 1}`}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            idx === mobilePage
                              ? "w-5 bg-[#793C24]"
                              : "w-2 bg-[#793C24]/30"
                          }`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => scrollToMobilePage(mobilePage + 1)}
                      disabled={mobilePage >= mobilePages.length - 1}
                      aria-label="Next new arrivals page"
                      data-testid="new-arrivals-mobile-next"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8C5B8] bg-[#FCF8F4] text-[#793C24] shadow-sm transition hover:border-[#793C24] hover:bg-white disabled:cursor-default disabled:opacity-35"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Tablet & Desktop Horizontal Carousel */}
              <div className="hidden items-center gap-3 sm:flex sm:gap-4">
                <button
                  type="button"
                  onClick={() => scrollByCard(-1)}
                  disabled={!canScrollLeft}
                  aria-label="Previous new arrivals"
                  data-testid="new-arrivals-prev"
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D8C5B8] bg-[#FCF8F4] text-[#793C24] shadow-sm transition hover:border-[#793C24] hover:bg-white ${
                    canScrollLeft ? "opacity-100" : "pointer-events-none opacity-0"
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div
                  ref={trackRef}
                  onScroll={updateScrollState}
                  data-testid="new-arrivals-track"
                  className="flex min-w-0 flex-1 snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="w-[270px] shrink-0 snap-start lg:w-[calc((100%-40px)/3)]"
                    >
                      <ArrivalCard
                        product={product}
                        onView={() => openProductDetails(product)}
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => scrollByCard(1)}
                  disabled={!canScrollRight}
                  aria-label="Next new arrivals"
                  data-testid="new-arrivals-next"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D8C5B8] bg-[#FCF8F4] text-[#793C24] shadow-sm transition hover:border-[#793C24] hover:bg-white disabled:cursor-default disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function ArrivalCard({
  product,
  onView,
}: {
  product: Product;
  onView: () => void;
}) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[10px] border border-[#E5D3C8] bg-[#FCF9F5] shadow-[0_6px_22px_rgba(92,50,32,0.05)] transition duration-300 hover:-translate-y-1 hover:border-[#C99B84] hover:shadow-[0_14px_30px_rgba(92,50,32,0.09)] sm:rounded-[12px]">
      <button
        type="button"
        onClick={onView}
        aria-label={`View ${product.name}`}
        className="relative aspect-[5/6] w-full overflow-hidden bg-[#EFE6DF] text-left sm:aspect-[3/4]"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <span className="absolute left-2 top-2 rounded-full bg-[#FCF8F4] px-2.5 py-0.5 text-[9px] font-medium text-[#793C24] shadow-sm sm:left-3 sm:top-3 sm:px-3.5 sm:py-1 sm:text-[11px]">
          New
        </span>
      </button>

      <div className="flex flex-1 flex-col justify-between px-2.5 pb-2.5 pt-2 sm:px-4 sm:pb-4 sm:pt-3.5">
        <button
          type="button"
          onClick={onView}
          className="block w-full text-left"
        >
          <h3 className="font-atelier line-clamp-2 min-h-[2.2rem] text-[13px] font-normal leading-snug text-[#3A251D] transition group-hover:text-[#793C24] sm:min-h-[2.6rem] sm:text-[16px]">
            {product.name}
          </h3>
        </button>

        <p className="mt-1.5 text-[13px] font-semibold tracking-[0.01em] text-[#4A2B1D] sm:mt-3 sm:text-[15px]">
          {formatINR(product.price)}
        </p>
      </div>
    </article>
  );
}
