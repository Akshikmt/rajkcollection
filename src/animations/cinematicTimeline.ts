import gsap from "gsap";
import * as THREE from "three";
import { IntroPhase } from "@/types";

export const HANGER_ANCHORS: ReadonlyArray<[number, number, number]> = [
  [-0.96, 1.88, 0.0],
  [-0.48, 1.88, 0.0],
  [0.0, 1.88, 0.0],
  [0.48, 1.88, 0.0],
  [0.96, 1.88, 0.0],
];

export const GARMENT_FLOAT_POSITIONS: ReadonlyArray<[number, number, number]> = [
  [-1.22, 1.72, 0.45],
  [-0.62, 1.86, 0.85],
  [0.0, 1.96, 1.1],
  [0.62, 1.86, 0.85],
  [1.22, 1.72, 0.45],
];

export const GARMENT_FLOAT_ROTATIONS: ReadonlyArray<[number, number, number]> = [
  [0.04, 0.28, -0.02],
  [0.02, 0.14, -0.01],
  [0.0, 0.0, 0.0],
  [0.02, -0.14, 0.01],
  [0.04, -0.28, 0.02],
];

export interface ClothSimState {
  floatMix: number;
  revealAlpha: number;
}

export interface TimelineTargets {
  camera: THREE.Camera;
  portalGroup: THREE.Group | null;
  portalUniforms: {
    uIntensity: { value: number };
    uRayStrength: { value: number };
  };
  hangerStandGroup: THREE.Group | null;
  hangerStandState: { opacity: number };
  garmentGroups: Array<THREE.Group | null>;
  garmentStates: ClothSimState[];
  brandRoot: HTMLElement | null;
  brandLetters: HTMLElement[];
  brandSweep: HTMLElement | null;
  brandTagline: HTMLElement | null;
  overlayRoot: HTMLElement | null;
  onPhaseChange: (phase: IntroPhase) => void;
  onComplete: () => void;
}

/**
 * Master 10.2s 5-scene GSAP choreography:
 * Scene 1 (0.0 - 2.0s): Magical Portal & Golden Dust Opening
 * Scene 2 (1.3 - 5.0s): Staggered Realistic Garment Emergence
 * Scene 3 (4.2 - 6.6s): Raj K Collection Terracotta-Serif Brand Reveal
 * Scene 4 (6.2 - 8.9s): Boutique Hanger Stand Reveal & Garment Attachment
 * Scene 5 (8.9 - 10.2s): Smooth Cross-Fade into Arch Storefront Homepage
 */
export function buildCinematicTimeline(targets: TimelineTargets): gsap.core.Timeline {
  const {
    camera,
    portalGroup,
    portalUniforms,
    hangerStandGroup,
    hangerStandState,
    garmentGroups,
    garmentStates,
    brandRoot,
    brandLetters,
    brandSweep,
    brandTagline,
    overlayRoot,
    onPhaseChange,
    onComplete,
  } = targets;

  camera.position.set(0, 1.48, 5.65);
  if (portalGroup) {
    portalGroup.position.set(0, 1.46, -2.05);
    portalGroup.scale.setScalar(0.18);
  }
  portalUniforms.uIntensity.value = 0.25;
  portalUniforms.uRayStrength.value = 0.15;

  if (hangerStandGroup) {
    hangerStandGroup.position.set(0, -0.35, 0);
    hangerStandGroup.scale.setScalar(0.92);
    hangerStandGroup.visible = false;
  }
  hangerStandState.opacity = 0;

  garmentGroups.forEach((group, idx) => {
    if (group) {
      group.position.set(0, 1.46, -2.05);
      group.rotation.set(0.08, idx % 2 === 0 ? -0.35 : 0.35, 0);
      group.scale.setScalar(0.08);
      group.visible = false;
    }
    if (garmentStates[idx]) {
      garmentStates[idx].floatMix = 1;
      garmentStates[idx].revealAlpha = 0;
    }
  });

  if (brandRoot) gsap.set(brandRoot, { opacity: 0, y: 0, scale: 1 });
  if (brandLetters.length > 0) gsap.set(brandLetters, { opacity: 0, y: 24 });
  if (brandSweep) gsap.set(brandSweep, { xPercent: -120, opacity: 0 });
  if (brandTagline) gsap.set(brandTagline, { opacity: 0, y: 12 });

  const tl = gsap.timeline({
    defaults: { ease: "power3.out" },
    onComplete,
  });

  // SCENE 1: MAGICAL PORTAL OPENING (0.0s -> 2.0s)
  tl.call(() => onPhaseChange("portal"), undefined, 0);
  if (portalGroup) {
    tl.to(portalGroup.scale, { x: 1.05, y: 1.05, z: 1.05, duration: 1.75 }, 0.05);
  }
  tl.to(portalUniforms.uIntensity, { value: 1.35, duration: 1.5, ease: "power2.out" }, 0.05);
  tl.to(portalUniforms.uRayStrength, { value: 1.15, duration: 1.6, ease: "power2.out" }, 0.15);
  tl.to(camera.position, { x: 0, y: 1.4, z: 4.85, duration: 2.2, ease: "power2.inOut" }, 0);

  // SCENE 2: REALISTIC CLOTHING EMERGENCE (1.3s -> 5.0s)
  tl.call(() => onPhaseChange("emergence"), undefined, 1.3);
  garmentGroups.forEach((group, i) => {
    const startAt = 1.3 + i * 0.5;
    const targetPos = GARMENT_FLOAT_POSITIONS[i];
    const targetRot = GARMENT_FLOAT_ROTATIONS[i];
    const state = garmentStates[i];
    if (!group || !state) return;

    tl.set(group, { visible: true }, startAt);
    tl.to(state, { revealAlpha: 1, duration: 0.8 }, startAt);
    tl.to(group.scale, { x: 1, y: 1, z: 1, duration: 1.45, ease: "power3.out" }, startAt);
    tl.to(
      group.position,
      { x: targetPos[0], y: targetPos[1], z: targetPos[2], duration: 1.75, ease: "power3.out" },
      startAt
    );
    tl.to(
      group.rotation,
      { x: targetRot[0], y: targetRot[1], z: targetRot[2], duration: 1.75, ease: "power2.out" },
      startAt
    );
  });

  // SCENE 3: BRAND NAME REVEAL (4.2s -> 6.6s)
  tl.call(() => onPhaseChange("brand"), undefined, 4.2);
  tl.to(portalUniforms.uIntensity, { value: 0.6, duration: 1.2 }, 4.2);

  if (brandRoot) tl.to(brandRoot, { opacity: 1, duration: 0.45 }, 4.25);
  if (brandLetters.length > 0) {
    tl.to(
      brandLetters,
      { opacity: 1, y: 0, duration: 0.75, stagger: 0.035, ease: "power3.out" },
      4.35
    );
  }
  if (brandSweep) {
    tl.to(brandSweep, { opacity: 0.9, duration: 0.2 }, 4.9);
    tl.to(brandSweep, { xPercent: 140, duration: 1.25, ease: "power2.inOut" }, 4.9);
    tl.to(brandSweep, { opacity: 0, duration: 0.25 }, 6.0);
  }
  if (brandTagline) {
    tl.to(brandTagline, { opacity: 1, y: 0, duration: 0.8 }, 5.15);
  }

  // SCENE 4: HANGER STAND REVEAL & ATTACHMENT (6.2s -> 8.9s)
  tl.call(() => onPhaseChange("hanger"), undefined, 6.2);
  if (hangerStandGroup) {
    tl.set(hangerStandGroup, { visible: true }, 6.2);
    tl.to(hangerStandGroup.position, { y: 0, duration: 1.35, ease: "power3.out" }, 6.2);
    tl.to(hangerStandGroup.scale, { x: 1, y: 1, z: 1, duration: 1.35, ease: "power3.out" }, 6.2);
  }
  tl.to(hangerStandState, { opacity: 1, duration: 1.2 }, 6.2);

  if (brandRoot) {
    tl.to(brandRoot, { y: -155, scale: 0.72, duration: 1.2, ease: "power3.inOut" }, 6.3);
  }

  tl.to(portalUniforms.uIntensity, { value: 0.0, duration: 1.3 }, 6.4);
  tl.to(portalUniforms.uRayStrength, { value: 0.0, duration: 1.1 }, 6.4);

  garmentGroups.forEach((group, i) => {
    const attachAt = 6.55 + i * 0.11;
    const anchor = HANGER_ANCHORS[i];
    const state = garmentStates[i];
    if (!group || !state) return;

    tl.to(
      group.position,
      { x: anchor[0], y: anchor[1], z: anchor[2], duration: 1.5, ease: "power3.inOut" },
      attachAt
    );
    tl.to(group.rotation, { x: 0, y: 0, z: 0, duration: 1.35, ease: "power2.inOut" }, attachAt);
    tl.to(state, { floatMix: 0, duration: 1.3 }, attachAt + 0.12);
  });

  tl.to(camera.position, { x: 0, y: 1.22, z: 4.35, duration: 1.8, ease: "power2.inOut" }, 6.5);

  // SCENE 5: TRANSITION TO HOMEPAGE (8.9s -> 10.2s)
  tl.call(() => onPhaseChange("transition"), undefined, 8.9);
  tl.to(camera.position, { x: 0, y: 1.2, z: 3.8, duration: 1.2, ease: "power2.inOut" }, 8.9);
  if (overlayRoot) {
    tl.to(overlayRoot, { opacity: 0, duration: 1.05, ease: "power2.inOut" }, 9.1);
  }

  return tl;
}
