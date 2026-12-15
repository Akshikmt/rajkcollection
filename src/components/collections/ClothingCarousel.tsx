"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CollectionGarment, formatINR } from "@/data/collections";
import { ClothingItem } from "./ClothingItem";

interface ClothingCarouselProps {
  items: CollectionGarment[];
  onSelectItem: (item: CollectionGarment) => void;
}

export function ClothingCarousel({ items, onSelectItem }: ClothingCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [hoveredItem, setHoveredItem] = useState<CollectionGarment | null>(null);
  const [centeredItem, setCenteredItem] = useState<CollectionGarment | null>(
    items[0] ?? null
  );
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollMetrics = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);

    // Find garment visually closest to horizontal track center for clean bottom caption sync
    const trackRect = el.getBoundingClientRect();
    const midX = trackRect.left + trackRect.width / 2;
    const buttons = el.querySelectorAll<HTMLElement>("[data-testid^='clothing-item-']");
    let bestIdx = 0;
    let bestDist = Infinity;
    buttons.forEach((btn, idx) => {
      const r = btn.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - midX);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    if (items[bestIdx]) {
      setCenteredItem(items[bestIdx]);
    }
  }, [items]);

  useEffect(() => {
    setCenteredItem(items[0] ?? null);
    const el = trackRef.current;
    if (el) {
      el.scrollLeft = 0;
    }
    const raf = window.requestAnimationFrame(updateScrollMetrics);
    return () => window.cancelAnimationFrame(raf);
  }, [items, updateScrollMetrics]);

  useEffect(() => {
    window.addEventListener("resize", updateScrollMetrics);
    return () => window.removeEventListener("resize", updateScrollMetrics);
  }, [updateScrollMetrics]);

  const scrollByStep = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.45));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    const st = dragStateRef.current;
    if (!el || !st.isDown) return;
    const x = e.pageX - el.offsetLeft;
    const walk = x - st.startX;
    if (Math.abs(walk) > 6) {
      st.moved = true;
    }
    if (st.moved) {
      e.preventDefault();
      el.scrollLeft = st.scrollLeft - walk * 1.15;
    }
  };

  const stopDrag = () => {
    dragStateRef.current.isDown = false;
  };

  const handleSelectWithDragGuard = (item: CollectionGarment) => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    onSelectItem(item);
  };

  const activeCaptionItem = hoveredItem ?? centeredItem ?? items[0] ?? null;

  return (
    <div className="relative w-full">
      {/* Sleek showroom rail bar behind the curved metal hanger hooks */}
      <div className="relative pt-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-[13px] z-0 h-[1.5px] bg-gradient-to-r from-[#22211E]/10 via-[#8E6D5B]/55 to-[#22211E]/10 sm:inset-x-10 sm:top-[15px] lg:top-[16px]"
        />

        {/* Minimal showroom left arrow */}
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          disabled={!canScrollLeft}
          aria-label="Scroll left through collection"
          className={`absolute left-1 top-[42%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#22211E]/12 bg-[#FAF7F2]/90 text-[#22211E] backdrop-blur-sm transition duration-200 hover:border-[#9A5337] hover:bg-white sm:left-3 ${
            canScrollLeft ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Minimal showroom right arrow */}
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          disabled={!canScrollRight}
          aria-label="Scroll right through collection"
          className={`absolute right-1 top-[42%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#22211E]/12 bg-[#FAF7F2]/90 text-[#22211E] backdrop-blur-sm transition duration-200 hover:border-[#9A5337] hover:bg-white sm:right-3 ${
            canScrollRight ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        {/* Horizontally scrollable showroom garment rail track */}
        <div
          ref={trackRef}
          onScroll={updateScrollMetrics}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDrag}
          onMouseLeave={stopDrag}
          data-testid="collections-carousel-track"
          className="relative z-10 flex cursor-grab snap-x snap-mandatory items-start gap-2 overflow-x-auto px-6 pb-4 pt-1 active:cursor-grabbing sm:gap-4 sm:px-14 lg:justify-start lg:gap-5 [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <AnimatePresence mode="popLayout">
            {items.map((item) => (
              <ClothingItem
                key={item.id}
                item={item}
                isHighlighted={activeCaptionItem?.id === item.id}
                onSelect={handleSelectWithDragGuard}
                onHoverStart={(it) => setHoveredItem(it)}
                onHoverEnd={() => setHoveredItem(null)}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Reference-video inspired minimalist showroom bottom strip */}
      {activeCaptionItem && (
        <div className="mx-auto mt-4 flex max-w-6xl flex-col items-start justify-between gap-3 border-t border-[#22211E]/10 px-5 pt-4 sm:flex-row sm:items-center sm:px-10">
          <div>
            <p className="font-serif-display text-lg font-normal text-[#22211E] sm:text-xl">
              {activeCaptionItem.name}
            </p>
            <p className="mt-0.5 text-xs text-[#6B665E]">
              {formatINR(activeCaptionItem.price)} · {activeCaptionItem.colorName}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden text-xs text-[#8E6D5B] md:inline">
              {activeCaptionItem.subtitle}
            </span>
            <button
              type="button"
              onClick={() => onSelectItem(activeCaptionItem)}
              className="rounded-full border border-[#22211E]/25 bg-transparent px-5 py-2 text-xs font-medium tracking-[0.04em] text-[#22211E] transition hover:border-[#22211E] hover:bg-[#22211E] hover:text-[#FAF7F2]"
            >
              Inspect Piece
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
