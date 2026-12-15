"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import {
  buildCinematicTimeline,
  ClothSimState,
} from "@/animations/cinematicTimeline";
import { IntroPhase } from "@/types";
import { MagicalPortal } from "./MagicalPortal";
import { FloatingGarments } from "./FloatingGarments";
import { HangerStand } from "./HangerStand";

interface SceneRigProps {
  brandRootRef: React.RefObject<HTMLDivElement | null>;
  brandLettersRef: React.MutableRefObject<HTMLElement[]>;
  brandSweepRef: React.RefObject<HTMLDivElement | null>;
  brandTaglineRef: React.RefObject<HTMLParagraphElement | null>;
  overlayRootRef: React.RefObject<HTMLDivElement | null>;
  onReady: () => void;
  onPhaseChange: (phase: IntroPhase) => void;
  onComplete: () => void;
}

function BoutiqueStage({
  brandRootRef,
  brandLettersRef,
  brandSweepRef,
  brandTaglineRef,
  overlayRootRef,
  onReady,
  onPhaseChange,
  onComplete,
}: SceneRigProps) {
  const { camera } = useThree();
  const portalGroupRef = useRef<THREE.Group | null>(null);
  const hangerStandGroupRef = useRef<THREE.Group | null>(null);
  const garmentRefs = useRef<Array<THREE.Group | null>>([
    null,
    null,
    null,
    null,
    null,
  ]);

  const portalUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0.25 },
      uRayStrength: { value: 0.15 },
    }),
    []
  );

  const hangerStandState = useMemo(() => ({ opacity: 0 }), []);
  const garmentStates = useMemo<ClothSimState[]>(
    () =>
      Array.from({ length: 5 }, () => ({
        floatMix: 1,
        revealAlpha: 0,
      })),
    []
  );

  useFrame(() => {
    camera.lookAt(0, 1.18, 0);
  });

  useEffect(() => {
    onReady();
    const tl = buildCinematicTimeline({
      camera,
      portalGroup: portalGroupRef.current,
      portalUniforms,
      hangerStandGroup: hangerStandGroupRef.current,
      hangerStandState,
      garmentGroups: garmentRefs.current,
      garmentStates,
      brandRoot: brandRootRef.current,
      brandLetters: brandLettersRef.current,
      brandSweep: brandSweepRef.current,
      brandTagline: brandTaglineRef.current,
      overlayRoot: overlayRootRef.current,
      onPhaseChange,
      onComplete,
    });

    return () => {
      tl.kill();
    };
  }, [
    camera,
    portalUniforms,
    hangerStandState,
    garmentStates,
    brandRootRef,
    brandLettersRef,
    brandSweepRef,
    brandTaglineRef,
    overlayRootRef,
    onReady,
    onPhaseChange,
    onComplete,
  ]);

  return (
    <>
      <color attach="background" args={["#FAF5EC"]} />
      <fog attach="fog" args={["#FAF5EC", 7.2, 16.5]} />

      <ambientLight intensity={0.82} color="#fff7ea" />
      <directionalLight
        position={[3.6, 5.4, 4.2]}
        intensity={2.1}
        color="#fff2d9"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[-3.5, 3.2, -2.5]} intensity={1.15} color="#f3c984" />
      <spotLight
        position={[0, 4.6, 2.5]}
        angle={0.58}
        penumbra={0.85}
        intensity={2.2}
        color="#ffe8bc"
        castShadow
      />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#fff4de"
          position={[0, 4, 3]}
          scale={[8, 4, 1]}
          rotation={[Math.PI / 3, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={1.9}
          color="#f7cf84"
          position={[-4, 2.2, 2]}
          scale={[3, 3, 1]}
          rotation={[0, Math.PI / 2.5, 0]}
        />
        <Lightformer
          form="circle"
          intensity={1.5}
          color="#ffe3c2"
          position={[4, 2.5, 1.5]}
          scale={[3, 3, 1]}
          rotation={[0, -Math.PI / 2.5, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#f2e2cb"
          position={[0, -1, 0]}
          scale={[10, 10, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#F2E9DA" roughness={0.68} metalness={0.04} />
      </mesh>

      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={0.35}
        scale={7.2}
        blur={2.4}
        far={3.2}
        frames={2}
        resolution={256}
        color="#4a3319"
      />

      <MagicalPortal groupRef={portalGroupRef} uniforms={portalUniforms} />
      <FloatingGarments garmentRefs={garmentRefs} garmentStates={garmentStates} />
      <HangerStand groupRef={hangerStandGroupRef} standState={hangerStandState} />
    </>
  );
}

export interface FashionSceneProps {
  brandRootRef: React.RefObject<HTMLDivElement | null>;
  brandLettersRef: React.MutableRefObject<HTMLElement[]>;
  brandSweepRef: React.RefObject<HTMLDivElement | null>;
  brandTaglineRef: React.RefObject<HTMLParagraphElement | null>;
  overlayRootRef: React.RefObject<HTMLDivElement | null>;
  onReady: () => void;
  onPhaseChange: (phase: IntroPhase) => void;
  onComplete: () => void;
}

export function FashionScene(props: FashionSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 1.48, 5.65], fov: 42, near: 0.1, far: 30 }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      className="h-full w-full"
    >
      <Suspense fallback={null}>
        <BoutiqueStage {...props} />
      </Suspense>
    </Canvas>
  );
}
