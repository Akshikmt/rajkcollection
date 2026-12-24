"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  applyFinishedWardrobeState,
  applyInitialWardrobeState,
  buildWardrobeTimeline,
  WardrobeTimelineTargets,
} from "@/animations/wardrobeTimeline";
import { WardrobeArtwork } from "./WardrobeArtwork";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";

// Adjust hero background image visibility here (0 = hidden, 1 = fully opaque)
const HERO_BG_OPACITY = 1;

interface WardrobeHeroProps {
  backgroundImageUrl?: string;
  wardrobeImageUrl?: string;
}

export function WardrobeHero({
  backgroundImageUrl,
  wardrobeImageUrl,
}: WardrobeHeroProps = {}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const wardrobeRigRef = useRef<HTMLDivElement | null>(null);
  const cabinetRef = useRef<HTMLDivElement | null>(null);

  const locationLineRef = useRef<HTMLDivElement | null>(null);
  const lineRajKRef = useRef<HTMLSpanElement | null>(null);
  const lineCollectionRef = useRef<HTMLSpanElement | null>(null);
  const taglineRef = useRef<HTMLParagraphElement | null>(null);
  const ctaButtonRef = useRef<HTMLAnchorElement | null>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const hasStartedAutoRef = useRef(false);

  const [artworkReady, setArtworkReady] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  // Safety fallback in case image onLoad is delayed
  useEffect(() => {
    const safety = window.setTimeout(() => {
      setArtworkReady(true);
    }, 1500);
    return () => {
      window.clearTimeout(safety);
    };
  }, []);

  const getTargets = useCallback((): WardrobeTimelineTargets | null => {
    const stage = gridContainerRef.current;
    const wardrobeRig = wardrobeRigRef.current;
    const cabinet = cabinetRef.current;
    const locationLine = locationLineRef.current;
    const lineRajK = lineRajKRef.current;
    const lineCollection = lineCollectionRef.current;
    const tagline = taglineRef.current;
    const ctaButton = ctaButtonRef.current;

    if (
      !stage ||
      !wardrobeRig ||
      !cabinet ||
      !locationLine ||
      !lineRajK ||
      !lineCollection ||
      !tagline ||
      !ctaButton
    ) {
      return null;
    }

    const isDesktop = window.innerWidth >= 1024;

    return {
      stage,
      wardrobeRig,
      cabinet,
      locationLine,
      lineRajK,
      lineCollection,
      tagline,
      ctaButton,
      isDesktop,
      onComplete: () => {
        setIsFinished(true);
      },
    };
  }, []);

  // Synchronously initialize centered almirah state before first paint
  useLayoutEffect(() => {
    const targets = getTargets();
    if (!targets) return;

    applyInitialWardrobeState(targets);

    return () => {
      timelineRef.current?.kill();
      hasStartedAutoRef.current = false;
    };
  }, [getTargets]);

  // Start the glide-right + text-reveal animation once the wardrobe image is ready
  useEffect(() => {
    if (hasStartedAutoRef.current || !artworkReady) return;
    const targets = getTargets();
    if (!targets) return;

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (hasStartedAutoRef.current) return;
        hasStartedAutoRef.current = true;
        timelineRef.current?.kill();
        timelineRef.current = buildWardrobeTimeline(targets);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [artworkReady, getTargets]);

  // Keep layout responsive if resized after animation completes
  useEffect(() => {
    const onResize = () => {
      if (!isFinished) return;
      const targets = getTargets();
      if (targets) applyFinishedWardrobeState(targets);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [isFinished, getTargets]);

  const handleArtworkReady = useCallback(() => {
    setArtworkReady(true);
  }, []);

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-label="Raj K Collection Hero"
      className="font-hero-sans relative overflow-x-clip pb-9 pt-3 sm:pb-12 sm:pt-5 lg:pb-10 lg:pt-4"
      style={{
        backgroundColor: "#FBF4EF",
      }}
    >
      {/* Textured hero background image layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div
          className="h-full w-full bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url('${backgroundImageUrl || resolveMediaUrl("/images/golden-pink-palace-foyer.avif")}')`,
            opacity: HERO_BG_OPACITY,
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-[#FAF7F2]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-10">
        {/* Continuous Single-Scene Responsive Grid:
            Mobile: Wardrobe centered on top, editorial typography below
            Desktop: Wardrobe starts centered, glides smoothly right; editorial heading reveals from behind */}
        <div
          ref={gridContainerRef}
          className="relative grid grid-cols-1 items-center gap-6 sm:gap-8 lg:min-h-[510px] lg:grid-cols-12 lg:gap-8"
        >
          {/* EDITORIAL LOCATION, RAJ K / COLLECTION OVERLAPPING SERIF, SUBTITLE & CTA */}
          <div className="relative z-10 order-1 flex flex-col items-center pt-3 text-center lg:col-span-6 lg:-mt-6 lg:items-start lg:pt-0 lg:pl-40 lg:text-left xl:pl-[272px]">
            <div
              ref={locationLineRef}
              className="mb-3 flex items-center gap-3 opacity-0 sm:mb-5"
            >
              <span className="h-[1px] w-7 bg-[#9A5337]/75" />
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#7A6154]">
                AJMER, RAJASTHAN
              </span>
            </div>

            <h1
              aria-label="Raj K Collection"
              className="font-serif-display font-normal tracking-[-0.02em]"
            >
              <span
                ref={lineRajKRef}
                className="block text-[3.1rem] leading-[0.90] text-[#2B2925] opacity-0 sm:text-[4.5rem] lg:text-[4.65rem] xl:text-[5rem]"
              >
                Raj K
              </span>
              <span
                ref={lineCollectionRef}
                className="relative z-10 -mt-1 block text-[3.1rem] italic leading-[0.95] text-[#793C24] opacity-0 sm:-mt-1.5 sm:text-[4.5rem] lg:-mt-2 lg:text-[4.65rem] xl:text-[5rem]"
              >
                Collection
              </span>
            </h1>

            <p
              ref={taglineRef}
              className="mt-4 max-w-md text-[14px] font-normal leading-[1.6] text-[#4C4740] opacity-0 sm:mt-7 sm:text-[17px] lg:max-w-none lg:whitespace-nowrap"
            >
              Sarees, kurtis and suits for everyday rituals
              <br className="hidden sm:block" /> and days worth dressing up for.
            </p>

            <a
              ref={ctaButtonRef}
              href="#collections"
              data-testid="explore-collection-btn"
              className="pointer-events-none mt-5 inline-flex items-center justify-center rounded-[4px] bg-[#2F352C] px-7 py-3.5 text-[13px] font-medium tracking-[0.01em] text-[#FAF7F2] opacity-0 transition-colors hover:bg-[#21261f] sm:mt-7"
            >
              Explore the collection
            </a>
          </div>

          {/* FREESTANDING OPEN TEAK ALMIRAH (on mobile sits below text; on desktop z-20 sits in front of emerging text) */}
          <div className="relative z-20 order-2 flex w-full justify-center lg:col-span-6 lg:translate-y-10">
            <div
              ref={wardrobeRigRef}
              className="wardrobe-center-desktop flex w-full justify-center will-change-transform"
            >
              <WardrobeArtwork
                cabinetRef={cabinetRef}
                onArtworkReady={handleArtworkReady}
                imageUrl={wardrobeImageUrl}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
