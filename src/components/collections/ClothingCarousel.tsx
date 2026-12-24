"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CollectionGarment } from "@/data/collections";
import { ClothingItem } from "./ClothingItem";

interface ClothingCarouselProps {
  items: CollectionGarment[];
  onSelectItem: (item: CollectionGarment) => void;
}

export function ClothingCarousel({ items, onSelectItem }: ClothingCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef<number>(0);
  const animRafRef = useRef<number>(0);
  const singleSetWidthRef = useRef<number>(0);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    scrollLeft: 0,
    moved: false,
  });

  // Triple the items array so left & right scrolling wraps seamlessly without ever ending
  const renderedItems = useMemo(() => {
    if (items.length <= 1) return items.map((item, idx) => ({ item, copyIdx: 1, baseIdx: idx }));
    return [0, 1, 2].flatMap((copyIdx) =>
      items.map((item, baseIdx) => ({ item, copyIdx, baseIdx }))
    );
  }, [items]);

  const measureSingleSetWidth = useCallback(() => {
    const el = trackRef.current;
    if (!el || items.length <= 1) {
      singleSetWidthRef.current = 0;
      return 0;
    }
    const buttons = el.querySelectorAll<HTMLElement>("button[data-testid^='clothing-item-']");
    if (buttons.length >= items.length * 2) {
      const w = buttons[items.length].offsetLeft - buttons[0].offsetLeft;
      singleSetWidthRef.current = w;
      return w;
    }
    return singleSetWidthRef.current;
  }, [items.length]);

  const wrapPosition = useCallback(
    (el: HTMLDivElement, rawScrollLeft: number) => {
      const setWidth = singleSetWidthRef.current || measureSingleSetWidth();
      if (setWidth <= 0 || items.length <= 1) return rawScrollLeft;
      let next = rawScrollLeft;
      while (next < setWidth * 0.4) {
        next += setWidth;
      }
      while (next > setWidth * 1.6) {
        next -= setWidth;
      }
      return next;
    },
    [items.length, measureSingleSetWidth]
  );

  const stopAnimations = useCallback(() => {
    if (animRafRef.current) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = 0;
    }
  }, []);

  const updateScrollMetrics = useCallback(() => {
    const el = trackRef.current;
    if (!el || items.length === 0 || animRafRef.current) return;

    const setWidth = singleSetWidthRef.current || measureSingleSetWidth();
    if (setWidth > 0 && items.length > 1) {
      if (el.scrollLeft < setWidth * 0.4) {
        el.scrollLeft += setWidth;
        if (dragStateRef.current.isDown) {
          dragStateRef.current.scrollLeft += setWidth;
        }
      } else if (el.scrollLeft > setWidth * 1.6) {
        el.scrollLeft -= setWidth;
        if (dragStateRef.current.isDown) {
          dragStateRef.current.scrollLeft -= setWidth;
        }
      }
    }
  }, [items.length, measureSingleSetWidth]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || items.length <= 1) return;

    let hasCentered = false;
    const centerIfReady = () => {
      const setWidth = measureSingleSetWidth();
      if (!hasCentered && setWidth > 0) {
        el.scrollLeft = setWidth;
        hasCentered = true;
      }
    };

    centerIfReady();
    const raf = window.requestAnimationFrame(centerIfReady);

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            measureSingleSetWidth();
            centerIfReady();
            updateScrollMetrics();
          })
        : null;

    observer?.observe(el);

    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [items, measureSingleSetWidth, updateScrollMetrics]);

  useEffect(() => {
    const onResize = () => {
      measureSingleSetWidth();
      updateScrollMetrics();
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (scrollRafRef.current) window.cancelAnimationFrame(scrollRafRef.current);
      if (animRafRef.current) window.cancelAnimationFrame(animRafRef.current);
    };
  }, [measureSingleSetWidth, updateScrollMetrics]);

  const handleTrackScroll = useCallback(() => {
    if (animRafRef.current || scrollRafRef.current) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      updateScrollMetrics();
    });
  }, [updateScrollMetrics]);

  // Smooth cubic ease-out RAF glide so arrows never clash with infinite-wrap scroll resets
  const scrollByStep = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    stopAnimations();

    const step = Math.max(240, Math.round(el.clientWidth * 0.4));
    const totalDelta = dir * step;
    const duration = 420;
    const startTime = performance.now();
    let applied = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const targetApplied = totalDelta * eased;
      const stepDelta = targetApplied - applied;
      applied = targetApplied;

      el.scrollLeft = wrapPosition(el, el.scrollLeft + stepDelta);

      if (t < 1) {
        animRafRef.current = window.requestAnimationFrame(tick);
      } else {
        animRafRef.current = 0;
      }
    };

    animRafRef.current = window.requestAnimationFrame(tick);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el) return;
    stopAnimations();
    const now = performance.now();
    const x = e.pageX - el.offsetLeft;
    dragStateRef.current = {
      isDown: true,
      startX: x,
      lastX: x,
      lastTime: now,
      velocity: 0,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    const st = dragStateRef.current;
    if (!el || !st.isDown) return;
    const now = performance.now();
    const x = e.pageX - el.offsetLeft;
    const walk = x - st.startX;
    if (Math.abs(walk) > 5) {
      st.moved = true;
    }
    if (st.moved) {
      e.preventDefault();
      const dt = Math.max(1, now - st.lastTime);
      const dx = x - st.lastX;
      // Exponentially smoothed velocity (px/ms) for coasting release
      st.velocity = st.velocity * 0.65 + (dx / dt) * 0.35;
      st.lastX = x;
      st.lastTime = now;
      const next = wrapPosition(el, st.scrollLeft - walk);
      if (next !== st.scrollLeft - walk) {
        st.scrollLeft += next - (st.scrollLeft - walk);
      }
      el.scrollLeft = next;
    }
  };

  const stopDrag = () => {
    const el = trackRef.current;
    const st = dragStateRef.current;
    if (!st.isDown) return;
    st.isDown = false;

    if (!el || !st.moved) return;
    let v = -st.velocity * 16; // initial px per 16ms frame
    if (Math.abs(v) < 0.8) return;

    let last = performance.now();
    const coast = (now: number) => {
      const dtRatio = Math.min(2, (now - last) / 16);
      last = now;
      v *= Math.pow(0.92, dtRatio);
      if (Math.abs(v) < 0.25) {
        animRafRef.current = 0;
        return;
      }
      el.scrollLeft = wrapPosition(el, el.scrollLeft + v * dtRatio);
      animRafRef.current = window.requestAnimationFrame(coast);
    };
    animRafRef.current = window.requestAnimationFrame(coast);
  };

  const handleSelectWithDragGuard = (item: CollectionGarment) => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    onSelectItem(item);
  };

  const hasLoop = items.length > 1;

  return (
    <div className="relative w-full overflow-x-hidden">
      {/* Endless full-bleed brushed antique-gold / copper cylindrical showroom hanging pipe */}
      <div className="relative pt-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[10px] z-0 sm:top-[12px] lg:top-[13px]"
        >
          <div
            className="h-[6px] w-full shadow-[0_3px_6px_rgba(46,28,12,0.24)] sm:h-[7px] lg:h-[8px]"
            style={{
              background:
                "linear-gradient(180deg, #8F642B 0%, #DFBD77 28%, #FFF0C4 48%, #C3934B 74%, #6D491B 100%)",
            }}
          />
        </div>

        {/* Continuous showroom left arrow */}
        {hasLoop && (
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            aria-label="Scroll left through collection"
            data-testid="collections-carousel-prev"
            className="absolute left-2 top-[42%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#22211E]/15 bg-[#FAF7F2]/95 text-[#22211E] shadow-sm transition hover:border-[#9A5337] hover:bg-white sm:left-4"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        {/* Continuous showroom right arrow */}
        {hasLoop && (
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            aria-label="Scroll right through collection"
            data-testid="collections-carousel-next"
            className="absolute right-2 top-[42%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#22211E]/15 bg-[#FAF7F2]/95 text-[#22211E] shadow-sm transition hover:border-[#9A5337] hover:bg-white sm:right-4"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {/* Endless horizontally scrollable showroom garment rail track */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDrag}
          onMouseLeave={stopDrag}
          data-testid="collections-carousel-track"
          className="relative z-10 flex cursor-grab items-start gap-2 overflow-x-auto pb-6 pt-1 will-change-scroll active:cursor-grabbing sm:gap-4 lg:gap-5 [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {renderedItems.map(({ item, copyIdx, baseIdx }) => (
            <ClothingItem
              key={`${item.id}-copy-${copyIdx}-${baseIdx}`}
              item={item}
              onSelect={handleSelectWithDragGuard}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
