"use client";

import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ArrowRight, ShoppingBag, Sparkles } from "lucide-react";
import { IntroPhase } from "@/types";
import { BrandReveal } from "./BrandReveal";
import { useCart } from "@/context/CartContext";

const FashionScene = dynamic(
  () => import("./FashionScene").then((m) => m.FashionScene),
  { ssr: false }
);

const PHASE_LABELS: Record<IntroPhase, string> = {
  loading: "Opening Atelier",
  portal: "Scene I · Golden Portal",
  emergence: "Scene II · Garment Emergence",
  brand: "Scene III · Raj K Collection",
  hanger: "Scene IV · The Clothing Rail",
  transition: "Entering Flagship",
  complete: "Flagship Ready",
};

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function CinematicIntro({ forcePlay = false }: { forcePlay?: boolean }) {
  const { totalItems, openCart } = useCart();

  const [dismissed, setDismissed] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>("portal");
  const [useWebGL, setUseWebGL] = useState<boolean>(true);

  const overlayRootRef = useRef<HTMLDivElement | null>(null);
  const brandRootRef = useRef<HTMLDivElement | null>(null);
  const brandLettersRef = useRef<HTMLElement[]>([]);
  const brandSweepRef = useRef<HTMLDivElement | null>(null);
  const brandTaglineRef = useRef<HTMLParagraphElement | null>(null);

  // Refs for GSAP 2.5D Fallback Stage (if WebGL is unavailable or errors)
  const fallbackPortalRef = useRef<HTMLDivElement | null>(null);
  const fallbackRailRef = useRef<HTMLDivElement | null>(null);
  const fallbackCardsRef = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (!detectWebGLSupport()) {
      setUseWebGL(false);
    }
  }, []);

  const handleReady = useCallback(() => {
    setPhase("portal");
  }, []);

  const handleComplete = useCallback(() => {
    setPhase("complete");
    setDismissed(true);
  }, []);

  const handleSkip = useCallback(() => {
    setPhase("complete");
    setDismissed(true);
  }, []);

  // Full multi-scene GSAP 2.5D fallback animation when WebGL is unavailable
  useEffect(() => {
    if (useWebGL) return;

    const tl = gsap.timeline({
      onComplete: handleComplete,
    });

    const portal = fallbackPortalRef.current;
    const rail = fallbackRailRef.current;
    const cards = fallbackCardsRef.current.filter(Boolean);
    const brandRoot = brandRootRef.current;
    const letters = brandLettersRef.current;
    const sweep = brandSweepRef.current;
    const tagline = brandTaglineRef.current;
    const overlay = overlayRootRef.current;

    if (portal) gsap.set(portal, { scale: 0.25, opacity: 0 });
    if (rail) gsap.set(rail, { opacity: 0, y: 40, scale: 0.92 });
    if (cards.length) gsap.set(cards, { opacity: 0, scale: 0.3, y: 60 });
    if (brandRoot) gsap.set(brandRoot, { opacity: 0, y: 0, scale: 1 });
    if (letters.length) gsap.set(letters, { opacity: 0, y: 22 });
    if (sweep) gsap.set(sweep, { xPercent: -120, opacity: 0 });
    if (tagline) gsap.set(tagline, { opacity: 0, y: 12 });

    tl.call(() => setPhase("portal"), undefined, 0);
    if (portal) {
      tl.to(portal, { scale: 1.05, opacity: 1, duration: 1.6, ease: "power3.out" }, 0.1);
    }

    tl.call(() => setPhase("emergence"), undefined, 1.3);
    if (cards.length) {
      tl.to(
        cards,
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 1.3,
          stagger: 0.35,
          ease: "power3.out",
        },
        1.35
      );
    }

    tl.call(() => setPhase("brand"), undefined, 3.6);
    if (brandRoot) tl.to(brandRoot, { opacity: 1, duration: 0.4 }, 3.6);
    if (letters.length) {
      tl.to(letters, { opacity: 1, y: 0, duration: 0.7, stagger: 0.035 }, 3.7);
    }
    if (sweep) {
      tl.to(sweep, { opacity: 0.9, duration: 0.2 }, 4.2);
      tl.to(sweep, { xPercent: 140, duration: 1.2, ease: "power2.inOut" }, 4.2);
    }
    if (tagline) tl.to(tagline, { opacity: 1, y: 0, duration: 0.7 }, 4.4);

    tl.call(() => setPhase("hanger"), undefined, 5.6);
    if (brandRoot) tl.to(brandRoot, { y: -155, scale: 0.74, duration: 1.1 }, 5.7);
    if (cards.length) tl.to(cards, { opacity: 0, scale: 0.85, duration: 0.8 }, 5.7);
    if (portal) tl.to(portal, { opacity: 0.25, scale: 1.25, duration: 1.1 }, 5.7);
    if (rail) tl.to(rail, { opacity: 1, y: 0, scale: 1, duration: 1.3, ease: "power3.out" }, 5.9);

    tl.call(() => setPhase("transition"), undefined, 7.8);
    if (overlay) tl.to(overlay, { opacity: 0, duration: 1.0, ease: "power2.inOut" }, 7.9);

    return () => {
      tl.kill();
    };
  }, [useWebGL, handleComplete, forcePlay]);

  const phaseOrder = useMemo<IntroPhase[]>(
    () => ["portal", "emergence", "brand", "hanger", "transition"],
    []
  );
  const activeStepIndex = Math.max(0, phaseOrder.indexOf(phase));

  if (dismissed) {
    return null;
  }

  return (
    <section
      ref={overlayRootRef}
      aria-label="Raj K Collection Cinematic Opening"
      className="fixed inset-0 z-50 overflow-hidden bg-[#FAF5EC]"
    >
      {/* WebGL 3D Atelier Stage */}
      {useWebGL ? (
        <div className="absolute inset-0">
          <SceneErrorBoundary onError={() => setUseWebGL(false)}>
            <FashionScene
              brandRootRef={brandRootRef}
              brandLettersRef={brandLettersRef}
              brandSweepRef={brandSweepRef}
              brandTaglineRef={brandTaglineRef}
              overlayRootRef={overlayRootRef}
              onReady={handleReady}
              onPhaseChange={setPhase}
              onComplete={handleComplete}
            />
          </SceneErrorBoundary>
        </div>
      ) : (
        /* Guaranteed GSAP 2.5D Fallback Stage */
        <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_center,#FFF9EE_0%,#F4ECE0_60%,#EAE0D0_100%)]">
          <div
            ref={fallbackPortalRef}
            className="h-80 w-80 rounded-full border-2 border-[#c8a253]/70 bg-[radial-gradient(circle,rgba(255,244,214,0.95)_0%,rgba(216,174,98,0.35)_55%,transparent_75%)] shadow-[0_0_90px_25px_rgba(212,175,55,0.28)] sm:h-[28rem] sm:w-[28rem]"
          />

          <div className="pointer-events-none absolute inset-x-0 flex items-center justify-center gap-4 px-6 sm:gap-8">
            {[
              "/images/wardrobe-kurtis.jpg",
              "/images/wardrobe-sarees.jpg",
              "/images/wardrobe-festive.jpg",
              "/images/saree-banarasi-crimson.jpg",
            ].map((src, i) => (
              <div
                key={src}
                ref={(el) => {
                  fallbackCardsRef.current[i] = el;
                }}
                className="w-24 overflow-hidden rounded-t-full border border-[#c8a253]/40 bg-[#faf7f2] shadow-xl sm:w-36"
              >
                <img src={src} alt="" className="aspect-[3/4] w-full object-cover" />
              </div>
            ))}
          </div>

          <div
            ref={fallbackRailRef}
            className="pointer-events-none absolute bottom-16 w-[86%] max-w-xl overflow-hidden rounded-t-[200px] border border-[#c8a253]/35 shadow-2xl"
          >
            <img
              src="/images/clothing-rail-hero.jpg"
              alt="The Clothing Rail"
              className="aspect-[16/11] w-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Brand Reveal Typography Layer */}
      <BrandReveal
        rootRef={brandRootRef}
        lettersRef={brandLettersRef}
        sweepRef={brandSweepRef}
        taglineRef={brandTaglineRef}
      />

      {/* Top Non-Blocking Controls: Cart Access + Skip Intro */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-5 sm:px-10">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#9A5337]/30 bg-[#FAF7F2]/85 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#6d4838] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-[#9A5337]" />
          <span>{PHASE_LABELS[phase]}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={openCart}
            aria-label="Open shopping bag"
            className="inline-flex items-center gap-2 rounded-full border border-[#22211E]/20 bg-[#FAF7F2]/85 px-3.5 py-2 text-xs font-medium text-[#22211E] shadow-sm backdrop-blur-md transition hover:bg-white"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#9A5337]" />
            <span>Bag ({totalItems})</span>
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex items-center gap-2 rounded-[4px] bg-[#2D332B] px-4 py-2 text-xs font-medium tracking-[0.14em] text-[#FAF7F2] uppercase shadow-md transition hover:bg-[#1f241d]"
          >
            <span>Skip Intro</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#e4c48a]" />
          </button>
        </div>
      </div>

      {/* Bottom Cinematic Progress Bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-30 flex flex-col items-center gap-2 px-6">
        <div className="flex items-center gap-2">
          {phaseOrder.map((p, idx) => (
            <span
              key={p}
              className={`h-1 rounded-full transition-all duration-500 ${
                idx <= activeStepIndex ? "w-8 bg-[#9A5337]" : "w-3 bg-[#9A5337]/25"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
