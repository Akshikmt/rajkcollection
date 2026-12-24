import gsap from "gsap";

export interface WardrobeTimelineTargets {
  stage: HTMLElement;
  wardrobeRig: HTMLElement;
  cabinet: HTMLElement;
  locationLine: HTMLElement;
  lineRajK: HTMLElement;
  lineCollection: HTMLElement;
  tagline: HTMLElement;
  ctaButton: HTMLElement;
  isDesktop: boolean;
  onComplete?: () => void;
}

/**
 * Finished hero state: open almirah settled on right on desktop / centered on mobile,
 * and editorial hero copy visible.
 */
export function applyFinishedWardrobeState(t: WardrobeTimelineTargets): void {
  t.wardrobeRig.classList.remove("wardrobe-center-desktop");
  gsap.set(t.wardrobeRig, { x: 0, xPercent: 0 });
  gsap.set(t.cabinet, { scale: 1, opacity: 1 });

  gsap.set(t.locationLine, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.lineRajK, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.lineCollection, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.tagline, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.ctaButton, { opacity: 1, x: 0, y: 0, pointerEvents: "auto" });
}

/**
 * Initial t = 0.0s state: almirah starts recessed in the back (smaller & faded) centered on desktop,
 * while editorial text starts hidden behind the almirah so it glides left out from behind it.
 */
export function applyInitialWardrobeState(t: WardrobeTimelineTargets): void {
  t.wardrobeRig.classList.remove("wardrobe-center-desktop");
  gsap.set(t.wardrobeRig, { x: 0, xPercent: t.isDesktop ? -50 : 0 });
  gsap.set(t.cabinet, { scale: 0.68, opacity: 0 });

  if (t.isDesktop) {
    gsap.set(t.locationLine, { opacity: 0, x: 110, y: 0 });
    gsap.set(t.lineRajK, { opacity: 0, x: 135, y: 0 });
    gsap.set(t.lineCollection, { opacity: 0, x: 150, y: 0 });
    gsap.set(t.tagline, { opacity: 0, x: 120, y: 0 });
    gsap.set(t.ctaButton, { opacity: 0, x: 95, y: 0, pointerEvents: "none" });
  } else {
    gsap.set(t.locationLine, { opacity: 0, x: 0, y: 12 });
    gsap.set(t.lineRajK, { opacity: 0, x: 0, y: 14 });
    gsap.set(t.lineCollection, { opacity: 0, x: 0, y: 16 });
    gsap.set(t.tagline, { opacity: 0, x: 0, y: 12 });
    gsap.set(t.ctaButton, { opacity: 0, x: 0, y: 10, pointerEvents: "none" });
  }
}

/**
 * ~4.0-second Open-Almirah Reveal Choreography:
 * - Desktop: Almirah emerges from back to front, glides right, and copy reveals from behind it
 * - Mobile: Shop name & CTA reveal cleanly on top while open almirah emerges smoothly below
 */
export function buildWardrobeTimeline(t: WardrobeTimelineTargets): gsap.core.Timeline {
  gsap.ticker.lagSmoothing(500, 33);
  applyInitialWardrobeState(t);

  const tl = gsap.timeline({
    defaults: { force3D: true },
    onComplete: () => {
      t.onComplete?.();
    },
  });

  if (t.isDesktop) {
    // 0.0 - 1.35s: Come smoothly from back to front
    tl.to(
      t.cabinet,
      { scale: 1.0, opacity: 1, duration: 1.35, ease: "power3.out" },
      0.0
    );

    // 1.45 - 3.05s: Slide to right side on desktop while text emerges from behind it
    tl.to(t.wardrobeRig, { xPercent: 0, duration: 1.6, ease: "power3.inOut" }, 1.45);

    const startBase = 1.65;
    tl.to(t.locationLine, { opacity: 1, x: 0, y: 0, duration: 0.75, ease: "power3.out" }, startBase);
    tl.to(t.lineRajK, { opacity: 1, x: 0, y: 0, duration: 0.85, ease: "power3.out" }, startBase + 0.18);
    tl.to(t.lineCollection, { opacity: 1, x: 0, y: 0, duration: 0.88, ease: "power3.out" }, startBase + 0.38);
    tl.to(t.tagline, { opacity: 1, x: 0, y: 0, duration: 0.8, ease: "power3.out" }, startBase + 0.75);
    tl.to(
      t.ctaButton,
      { opacity: 1, x: 0, y: 0, pointerEvents: "auto", duration: 0.85, ease: "power3.out" },
      startBase + 1.45
    );
  } else {
    // Mobile: Shop name reveals smoothly on top, then almirah emerges below
    tl.to(t.locationLine, { opacity: 1, x: 0, y: 0, duration: 0.55, ease: "power3.out" }, 0.0);
    tl.to(t.lineRajK, { opacity: 1, x: 0, y: 0, duration: 0.65, ease: "power3.out" }, 0.12);
    tl.to(t.lineCollection, { opacity: 1, x: 0, y: 0, duration: 0.68, ease: "power3.out" }, 0.25);
    tl.to(t.tagline, { opacity: 1, x: 0, y: 0, duration: 0.6, ease: "power3.out" }, 0.45);
    tl.to(
      t.ctaButton,
      { opacity: 1, x: 0, y: 0, pointerEvents: "auto", duration: 0.6, ease: "power3.out" },
      0.65
    );
    tl.to(
      t.cabinet,
      { scale: 1.0, opacity: 1, duration: 1.25, ease: "power3.out" },
      0.55
    );
  }

  return tl;
}
