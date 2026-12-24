"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
 * View All toggle, minimal flush-framed portrait cards, and external side arrows.
 */
export function NewArrivalsSection({ products }: NewArrivalsSectionProps) {
  const { openProductDetails } = useCart();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    if (showAll) return;
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [showAll, products.length, updateScrollState]);

  const scrollByCard = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.offsetWidth + 20 : Math.max(260, Math.round(el.clientWidth / 3));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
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

        {/* Right Portrait Carousel with External Side Navigation Controls */}
        <div className="lg:col-span-9">
          {showAll ? (
            <div
              data-testid="new-arrivals-grid"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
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
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                disabled={!canScrollLeft}
                aria-label="Previous new arrivals"
                data-testid="new-arrivals-prev"
                className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D8C5B8] bg-[#FCF8F4] text-[#793C24] shadow-sm transition hover:border-[#793C24] hover:bg-white sm:inline-flex ${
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
                    className="w-[248px] shrink-0 snap-start sm:w-[270px] lg:w-[calc((100%-40px)/3)]"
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
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D8C5B8] bg-[#FCF8F4] text-[#793C24] shadow-sm transition hover:border-[#793C24] hover:bg-white disabled:cursor-default disabled:opacity-35 sm:inline-flex"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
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
    <article className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-[#E5D3C8] bg-[#FCF9F5] shadow-[0_6px_22px_rgba(92,50,32,0.05)] transition duration-300 hover:-translate-y-1 hover:border-[#C99B84] hover:shadow-[0_14px_30px_rgba(92,50,32,0.09)]">
      <button
        type="button"
        onClick={onView}
        aria-label={`View ${product.name}`}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#EFE6DF] text-left"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-[#FCF8F4] px-3.5 py-1 text-[11px] font-medium text-[#793C24] shadow-sm">
          New
        </span>
      </button>

      <div className="flex flex-1 flex-col justify-between px-4 pb-4 pt-3.5">
        <button
          type="button"
          onClick={onView}
          className="block w-full text-left"
        >
          <h3 className="font-atelier line-clamp-2 min-h-[2.6rem] text-[16px] font-normal leading-snug text-[#3A251D] transition group-hover:text-[#793C24]">
            {product.name}
          </h3>
        </button>

        <p className="mt-3 text-[15px] font-semibold tracking-[0.01em] text-[#4A2B1D]">
          {formatINR(product.price)}
        </p>
      </div>
    </article>
  );
}
