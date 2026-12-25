"use client";

import React, { useEffect, useRef, useState } from "react";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";

export interface PromoBannerSlide {
  id: string;
  image: string;
  alt: string;
  linkHref?: string | null;
}

const DEFAULT_PROMO_BANNERS: PromoBannerSlide[] = [
  {
    id: "banner-1",
    image: resolveMediaUrl("/images/banners/raj-k-collection-prices.avif"),
    alt: "Raj K Collection — Premium Style. Prices You'll Love",
  },
  {
    id: "banner-2",
    image: resolveMediaUrl("/images/banners/everyday-elegance-in-bloom.avif"),
    alt: "Everyday Elegance in Bloom — Comfort You'll Love Every Day",
  },
  {
    id: "banner-3",
    image: resolveMediaUrl("/images/banners/fashion-banner.avif"),
    alt: "Every Look Has Its Own Story — Explore Collection at Raj K Collection",
  },
  {
    id: "banner-4",
    image: resolveMediaUrl("/images/banners/Winter Looks, Warmer Vibes (1).avif"),
    alt: "Winter Looks, Warmer Vibes — Cardigans & Woolen Blouses",
  },
  {
    id: "banner-5",
    image: resolveMediaUrl("/images/banners/free-gift-offer.avif"),
    alt: "A Little Gift, Just For You — Free Gift On Your First Purchase Above ₹2,000",
  },
];

const AUTO_SLIDE_INTERVAL_MS = 5000;
const SWIPE_THRESHOLD_PX = 40;

export function PromoBannerCarousel({
  banners,
}: {
  banners?: PromoBannerSlide[];
}) {
  const activeSlides =
    banners && banners.length > 0 ? banners : DEFAULT_PROMO_BANNERS;
  const totalSlides = activeSlides.length;
  // Clone first slide at the end so last slide -> slide 1 continuously slides left
  const renderedSlides =
    totalSlides > 1 ? [...activeSlides, activeSlides[0]] : activeSlides;

  const [trackIndex, setTrackIndex] = useState(0);
  const [disableTransition, setDisableTransition] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const rafRef = useRef<number>(0);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    currentX: number;
  }>({
    active: false,
    startX: 0,
    currentX: 0,
  });

  useEffect(() => {
    if (totalSlides <= 1) return;

    const interval = window.setInterval(() => {
      if (document.hidden || dragStateRef.current.active) return;
      setDisableTransition(false);
      setTrackIndex((prev) => (prev >= totalSlides ? totalSlides : prev + 1));
    }, AUTO_SLIDE_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [totalSlides, timerResetKey]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleTransitionEnd = () => {
    if (trackIndex === totalSlides) {
      setDisableTransition(true);
      setTrackIndex(0);
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setDisableTransition(false);
        });
      });
    }
  };

  const handleSelectSlide = (index: number) => {
    setDisableTransition(false);
    setDragOffsetPx(0);
    setTrackIndex(index);
    setTimerResetKey((k) => k + 1);
  };

  const slideNext = () => {
    if (totalSlides <= 1) return;
    setDisableTransition(false);
    setTrackIndex((prev) => (prev >= totalSlides ? totalSlides : prev + 1));
    setTimerResetKey((k) => k + 1);
  };

  const slidePrev = () => {
    if (totalSlides <= 1) return;
    if (trackIndex === 0) {
      // Jump seamlessly to trailing clone at totalSlides, then animate to totalSlides - 1
      setDisableTransition(true);
      setTrackIndex(totalSlides);
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setDisableTransition(false);
          setTrackIndex(totalSlides - 1);
        });
      });
    } else {
      setDisableTransition(false);
      setTrackIndex((prev) => Math.max(0, prev - 1));
    }
    setTimerResetKey((k) => k + 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (totalSlides <= 1) return;
    // Ignore drags starting on pagination dots
    if ((e.target as HTMLElement).closest("[role='tablist']")) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      currentX: e.clientX,
    };
    setDisableTransition(true);
    viewportRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.currentX = e.clientX;
    setDragOffsetPx(e.clientX - dragStateRef.current.startX);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = dragStateRef.current.currentX - dragStateRef.current.startX;
    dragStateRef.current.active = false;

    if (viewportRef.current?.hasPointerCapture(e.pointerId)) {
      viewportRef.current.releasePointerCapture(e.pointerId);
    }

    setDragOffsetPx(0);
    setDisableTransition(false);

    if (dx <= -SWIPE_THRESHOLD_PX) {
      slideNext();
    } else if (dx >= SWIPE_THRESHOLD_PX) {
      slidePrev();
    }
  };

  const activeDotIndex = trackIndex % totalSlides;

  return (
    <section
      id="ad-space"
      aria-label="Promotional banner carousel"
      className="w-full bg-[#FAF7F2] px-2 py-3 sm:px-3 sm:py-5 lg:px-4 lg:py-6"
    >
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        style={{ touchAction: "pan-y" }}
        className="relative mx-auto aspect-[7/3] w-full cursor-default select-none overflow-hidden rounded-[8px] bg-[#FAF7F2] lg:aspect-auto lg:h-[450px]"
      >
        {/* Sliding horizontal track */}
        <div
          onTransitionEnd={handleTransitionEnd}
          className={`flex h-full w-full ${
            disableTransition
              ? ""
              : "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          }`}
          style={{
            transform: `translate3d(calc(-${trackIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
          }}
        >
          {renderedSlides.map((slide, idx) => {
            const logicalIdx = idx % totalSlides;
            const isWideBanner = logicalIdx >= 2;
            return (
              <div
                key={`${slide.id}-${idx}`}
                aria-hidden={idx !== activeDotIndex}
                className="flex h-full w-full shrink-0 cursor-default items-center justify-center select-none"
              >
                <img
                  src={slide.image}
                  alt={slide.alt}
                  decoding="async"
                  draggable={false}
                  className={`h-full w-full object-center ${
                    isWideBanner ? "object-contain lg:object-cover" : "object-cover"
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Pagination dots indicating active slide and total slide count */}
        <div
          role="tablist"
          aria-label="Banner slides"
          className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-4 sm:gap-2.5 lg:bottom-5 lg:gap-3"
        >
          {activeSlides.map((slide, idx) => {
            const isActive = idx === activeDotIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show banner ${idx + 1} of ${totalSlides}`}
                onClick={() => handleSelectSlide(idx)}
                className={`h-2 w-2 cursor-pointer rounded-full transition-all duration-300 sm:h-2.5 sm:w-2.5 lg:h-3 lg:w-3 ${
                  isActive
                    ? "scale-105 bg-white shadow-[0_1px_5px_rgba(0,0,0,0.28)]"
                    : "bg-white/55 shadow-[0_1px_3px_rgba(0,0,0,0.18)] hover:bg-white/85"
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
