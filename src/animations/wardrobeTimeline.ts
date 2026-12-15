import gsap from "gsap";

export interface Wardrobe3DState {
  leftDoorAngle: number;  // radians: 0 (closed) -> -1.96 (open outward left)
  rightDoorAngle: number; // radians: 0 (closed) -> +1.96 (open outward right)
  cameraPush: number;     // 0..1 camera dolly push toward brass handles
  interiorGlow: number;   // 0.15..1.0 warm interior light ramp as doors open
  breezeStrength: number; // 0.15..1.05 cloth wave amplitude
}

export interface WardrobeTimelineTargets {
  stage: HTMLElement;
  wardrobeRig: HTMLElement;
  sceneState: Wardrobe3DState;
  locationLine: HTMLElement;
  lineRajK: HTMLElement;
  lineCollection: HTMLElement;
  tagline: HTMLElement;
  ctaButton: HTMLElement;
  isDesktop: boolean;
  onPhase?: (phase: "closed" | "opening" | "sway" | "reveal" | "done") => void;
  onComplete?: () => void;
}

const OPEN_ANGLE_RAD = 1.96; // ~112 degrees open outward on outer hinges

/**
 * Finished hero state: 3D almirah doors open wide, warm interior lit, gentle cloth sway active,
 * wardrobe positioned on right on desktop / centered on mobile, and editorial hero copy visible.
 */
export function applyFinishedWardrobeState(t: WardrobeTimelineTargets): void {
  t.wardrobeRig.classList.remove("wardrobe-center-desktop");
  gsap.set(t.wardrobeRig, { x: 0, xPercent: 0 });
  t.sceneState.leftDoorAngle = -OPEN_ANGLE_RAD;
  t.sceneState.rightDoorAngle = OPEN_ANGLE_RAD;
  t.sceneState.cameraPush = 0;
  t.sceneState.interiorGlow = 1;
  t.sceneState.breezeStrength = 0.36;

  gsap.set(t.locationLine, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.lineRajK, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.lineCollection, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.tagline, { opacity: 1, x: 0, y: 0 });
  gsap.set(t.ctaButton, { opacity: 1, x: 0, y: 0, pointerEvents: "auto" });
}

/**
 * Closed-wardrobe t = 0.0s opening state.
 * On desktop, editorial text starts tucked behind the centered almirah (rightward x offset)
 * so it glides smoothly outward from behind the almirah as it shifts right.
 */
export function applyClosedWardrobeState(t: WardrobeTimelineTargets): void {
  t.wardrobeRig.classList.remove("wardrobe-center-desktop");
  gsap.set(t.wardrobeRig, { x: 0, xPercent: t.isDesktop ? -50 : 0 });
  t.sceneState.leftDoorAngle = 0;
  t.sceneState.rightDoorAngle = 0;
  t.sceneState.cameraPush = 0;
  t.sceneState.interiorGlow = 0.15;
  t.sceneState.breezeStrength = 0.15;

  if (t.isDesktop) {
    gsap.set(t.locationLine, { opacity: 0, x: 90, y: 0 });
    gsap.set(t.lineRajK, { opacity: 0, x: 115, y: 0 });
    gsap.set(t.lineCollection, { opacity: 0, x: 130, y: 0 });
    gsap.set(t.tagline, { opacity: 0, x: 105, y: 0 });
    gsap.set(t.ctaButton, { opacity: 0, x: 85, y: 0, pointerEvents: "none" });
  } else {
    gsap.set(t.locationLine, { opacity: 0, x: 0, y: -16 });
    gsap.set(t.lineRajK, { opacity: 0, x: 0, y: -18 });
    gsap.set(t.lineCollection, { opacity: 0, x: 0, y: -20 });
    gsap.set(t.tagline, { opacity: 0, x: 0, y: -14 });
    gsap.set(t.ctaButton, { opacity: 0, x: 0, y: -12, pointerEvents: "none" });
  }
}

/**
 * Master 6.0-second 3D Walnut Almirah Reveal Choreography:
 * - 0.0 - 0.8s: Hold closed 3D almirah centered; subtle 3D camera push toward brass handles
 * - 0.8 - 2.8s: Swing 3D LeftDoorPivot outward first (-112 deg), RightDoorPivot 150ms later;
 *               warm light fills interior cavity and gentle breeze waves all hanging garments
 * - 2.8 - 3.6s: Hold on open collection while garments sway naturally from hangers to hems
 * - 3.6 - 5.1s: Ease open 3D almirah right on desktop; text emerges smoothly from behind the almirah
 * - 5.1 - 6.0s: Bring in "Explore the collection" button while garments settle into idle sway
 */
export function buildWardrobeTimeline(t: WardrobeTimelineTargets): gsap.core.Timeline {
  gsap.ticker.lagSmoothing(1000, 150);
  applyClosedWardrobeState(t);

  const tl = gsap.timeline({
    onComplete: () => {
      t.onPhase?.("done");
      t.onComplete?.();
    },
  });

  // 0.0 - 0.8s: Closed 3D wardrobe recognition hold + subtle push toward brass handles
  tl.call(() => t.onPhase?.("closed"), undefined, 0);
  tl.to(t.sceneState, { cameraPush: 1.0, duration: 0.85, ease: "sine.inOut" }, 0.0);

  // 0.8 - 2.8s: Hinged 3D doors swing outward; left door first, right door 150ms later
  tl.call(() => t.onPhase?.("opening"), undefined, 0.8);
  tl.to(t.sceneState, { leftDoorAngle: -OPEN_ANGLE_RAD, duration: 1.85, ease: "power3.out" }, 0.8);
  tl.to(t.sceneState, { rightDoorAngle: OPEN_ANGLE_RAD, duration: 1.85, ease: "power3.out" }, 0.95);
  tl.to(t.sceneState, { interiorGlow: 1.0, duration: 1.4, ease: "power2.out" }, 0.9);
  tl.to(t.sceneState, { cameraPush: 0.0, duration: 1.7, ease: "power2.out" }, 1.1);

  // Opening draft swells natural cloth wave across suspended garments
  tl.to(t.sceneState, { breezeStrength: 1.05, duration: 1.4, ease: "sine.inOut" }, 1.45);

  // 2.8 - 3.6s: Hold on waving garments, then ease gently down to boutique idle sway
  tl.call(() => t.onPhase?.("sway"), undefined, 2.8);
  tl.to(t.sceneState, { breezeStrength: 0.36, duration: 1.8, ease: "sine.out" }, 3.45);

  // 3.6 - 5.1s: Ease open 3D almirah right on desktop; text glides cleanly out from behind the almirah
  tl.call(() => t.onPhase?.("reveal"), undefined, 3.6);
  if (t.isDesktop) {
    tl.to(t.wardrobeRig, { xPercent: 0, duration: 1.45, ease: "power3.inOut" }, 3.6);
  }

  const startBase = t.isDesktop ? 3.9 : 3.62;
  tl.to(t.locationLine, { opacity: 1, x: 0, y: 0, duration: 0.72, ease: "power3.out" }, startBase);
  tl.to(t.lineRajK, { opacity: 1, x: 0, y: 0, duration: 0.82, ease: "power3.out" }, startBase + 0.16);
  tl.to(t.lineCollection, { opacity: 1, x: 0, y: 0, duration: 0.86, ease: "power3.out" }, startBase + 0.36);
  tl.to(t.tagline, { opacity: 1, x: 0, y: 0, duration: 0.76, ease: "power3.out" }, startBase + 0.66);

  // Bring in "Explore the collection" CTA button cleanly as reveal completes
  tl.to(
    t.ctaButton,
    { opacity: 1, x: 0, y: 0, pointerEvents: "auto", duration: 0.72, ease: "power3.out" },
    startBase + 0.98
  );

  tl.to({}, { duration: 0.25 }, 5.75);

  return tl;
}
