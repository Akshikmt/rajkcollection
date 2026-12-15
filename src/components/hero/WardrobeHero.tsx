"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  applyClosedWardrobeState,
  applyFinishedWardrobeState,
  buildWardrobeTimeline,
  Wardrobe3DState,
  WardrobeTimelineTargets,
} from "@/animations/wardrobeTimeline";
import { WardrobeArtwork } from "./WardrobeArtwork";

// Adjust hero background image visibility here (0 = hidden, 1 = fully opaque)
const HERO_BG_OPACITY = 0.85;

export function WardrobeHero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const wardrobeRigRef = useRef<HTMLDivElement | null>(null);

  const sceneStateRef = useRef<Wardrobe3DState>({
    leftDoorAngle: 0,
    rightDoorAngle: 0,
    cameraPush: 0,
    interiorGlow: 0.15,
    breezeStrength: 0.15,
  });

  const locationLineRef = useRef<HTMLDivElement | null>(null);
  const lineRajKRef = useRef<HTMLSpanElement | null>(null);
  const lineCollectionRef = useRef<HTMLSpanElement | null>(null);
  const taglineRef = useRef<HTMLParagraphElement | null>(null);
  const ctaButtonRef = useRef<HTMLAnchorElement | null>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const hasStartedAutoRef = useRef(false);

  const [artworkReady, setArtworkReady] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  // Safety timeout in case WebGL shader compile delays initial onArtworkReady callback
  useEffect(() => {
    const safety = window.setTimeout(() => {
      setArtworkReady(true);
    }, 3500);
    return () => {
      window.clearTimeout(safety);
    };
  }, []);

  const getTargets = useCallback((): WardrobeTimelineTargets | null => {
    const stage = gridContainerRef.current;
    const wardrobeRig = wardrobeRigRef.current;
    const locationLine = locationLineRef.current;
    const lineRajK = lineRajKRef.current;
    const lineCollection = lineCollectionRef.current;
    const tagline = taglineRef.current;
    const ctaButton = ctaButtonRef.current;

    if (
      !stage ||
      !wardrobeRig ||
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
      sceneState: sceneStateRef.current,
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

  // Synchronously initialize closed state before first paint (plays once automatically per page load)
  useLayoutEffect(() => {
    const targets = getTargets();
    if (!targets) return;

    applyClosedWardrobeState(targets);

    return () => {
      timelineRef.current?.kill();
    };
  }, [getTargets]);

  // Automatically start the complete almirah animation once per page load when ready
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

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-label="Raj K Collection Hero"
      className="relative overflow-x-clip pb-9 pt-3 sm:pb-12 sm:pt-5 lg:pb-10 lg:pt-4"
      style={{
        backgroundColor: "#FBF4EF",
      }}
    >
      {/* Textured hero background image layer with user-adjustable opacity */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div
          className="h-full w-full bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: "url('/images/hero-bg.avif')",
            opacity: HERO_BG_OPACITY,
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-10">
        {/* Continuous Single-Scene Responsive Grid:
            Mobile: Wardrobe centered on top, editorial typography below
            Desktop: Wardrobe starts centered, opens and glides smoothly right; editorial heading reveals on left */}
        <div
          ref={gridContainerRef}
          className="relative grid grid-cols-1 items-center gap-4 sm:gap-6 lg:min-h-[510px] lg:grid-cols-12 lg:gap-8"
        >
          {/* EDITORIAL LOCATION, RAJ K / COLLECTION OVERLAPPING SERIF, SUBTITLE & CTA */}
          <div className="relative z-10 order-2 flex flex-col items-center text-center lg:order-1 lg:col-span-6 lg:-mt-6 lg:items-start lg:pl-40 lg:text-left xl:pl-[272px]">
            <div
              ref={locationLineRef}
              className="mb-5 flex items-center gap-3 opacity-0"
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
                className="block text-[3.35rem] leading-[0.90] text-[#2B2925] opacity-0 sm:text-[4.5rem] lg:text-[4.65rem] xl:text-[5rem]"
              >
                Raj K
              </span>
              <span
                ref={lineCollectionRef}
                className="relative z-10 -mt-1 block text-[3.35rem] italic leading-[0.95] text-[#793C24] opacity-0 sm:-mt-1.5 sm:text-[4.5rem] lg:-mt-2 lg:text-[4.65rem] xl:text-[5rem]"
              >
                Collection
              </span>
            </h1>

            <p
              ref={taglineRef}
              className="mt-7 max-w-md text-[15px] font-normal leading-[1.6] text-[#4C4740] opacity-0 sm:text-[17px] lg:max-w-none lg:whitespace-nowrap"
            >
              Sarees, kurtis and suits for everyday rituals
              <br className="hidden sm:block" /> and days worth dressing up for.
            </p>

            <a
              ref={ctaButtonRef}
              href="#collections"
              data-testid="explore-collection-btn"
              className="pointer-events-none mt-7 inline-flex items-center justify-center rounded-[4px] bg-[#2F352C] px-7 py-3.5 text-[13px] font-medium tracking-[0.01em] text-[#FAF7F2] opacity-0 transition-colors hover:bg-[#21261f]"
            >
              Explore the collection
            </a>
          </div>

          {/* FREESTANDING 3D WALNUT ALMIRAH (z-20 sits strictly in front of emerging text) */}
          <div className="relative z-20 order-1 flex w-full justify-center lg:order-2 lg:col-span-6 lg:translate-y-14">
            <div
              ref={wardrobeRigRef}
              className="wardrobe-center-desktop flex w-full justify-center will-change-transform"
            >
              <WardrobeArtwork
                sceneStateRef={sceneStateRef}
                isFinished={isFinished}
                onArtworkReady={() => setArtworkReady(true)}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
