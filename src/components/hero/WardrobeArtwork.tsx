"use client";

import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Wardrobe3DState } from "@/animations/wardrobeTimeline";

// Brass rail center in `walnut-almirah.glb` sits at y = 1.505, z = 0.015 (radius = 0.012).
// In `wardrobe-ensemble.glb`, the silver hook saddles cross the rod at y = -0.025m, so mounting
// the ensemble at y = 1.531 aligns all 6 hooks cleanly onto the 3D brass rod.
const ENSEMBLE_POS: [number, number, number] = [0, 1.531, 0.018];

function AfternoonFloorShadow() {
  const shadowTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 512, 256);
      const grad = ctx.createRadialGradient(256, 128, 18, 256, 128, 240);
      grad.addColorStop(0.0, "rgba(42, 27, 16, 0.38)");
      grad.addColorStop(0.45, "rgba(42, 27, 16, 0.20)");
      grad.addColorStop(0.8, "rgba(42, 27, 16, 0.05)");
      grad.addColorStop(1.0, "rgba(42, 27, 16, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  return (
    <mesh position={[0.05, 0.002, 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.75, 0.95]} />
      <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
    </mesh>
  );
}

function WardrobeEnsemble3D({
  sceneStateRef,
  reducedMotion,
  maxAnisotropy,
}: {
  sceneStateRef: React.MutableRefObject<Wardrobe3DState>;
  reducedMotion: boolean;
  maxAnisotropy: number;
}) {
  const { scene } = useGLTF("/models/wardrobe-ensemble.glb");

  const { clonedModel, fabricMesh, basePositions } = useMemo(() => {
    const clone = scene.clone(true);
    const holder: { mesh: THREE.Mesh | null; base: Float32Array | null } = {
      mesh: null,
      base: null,
    };

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.envMapIntensity = 0.2;
          if (mat.map) {
            mat.map.colorSpace = THREE.SRGBColorSpace;
            mat.map.anisotropy = maxAnisotropy;
            mat.map.minFilter = THREE.LinearMipmapLinearFilter;
            mat.map.magFilter = THREE.LinearFilter;
            mat.map.needsUpdate = true;
          }
        }
        if (!holder.mesh && mesh.geometry.attributes.position) {
          mesh.geometry = mesh.geometry.clone();
          const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
          const baseArr = new Float32Array(pos.array.length);
          baseArr.set(pos.array);
          holder.mesh = mesh;
          holder.base = baseArr;
        }
      }
    });

    return {
      clonedModel: clone,
      fabricMesh: holder.mesh,
      basePositions: holder.base,
    };
  }, [scene, maxAnisotropy]);

  useEffect(() => {
    return () => {
      if (fabricMesh) {
        fabricMesh.geometry.dispose();
      }
    };
  }, [fabricMesh]);

  useFrame(({ clock }) => {
    if (!fabricMesh || !basePositions) return;
    const breeze = reducedMotion ? 0 : sceneStateRef.current.breezeStrength;
    const posAttr = fabricMesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = posAttr.count;

    if (breeze <= 0.001) {
      arr.set(basePositions);
      posAttr.needsUpdate = true;
      return;
    }

    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const bx = basePositions[i3];
      const by = basePositions[i3 + 1];
      // Lock top rod, silver hooks, and wooden hangers completely still (`by >= -0.18`);
      // apply subtle organic breathing along lower garment hems.
      const fall = by > -0.18 ? 0 : Math.min(1, (-by - 0.18) / 1.05);
      const w = fall * fall;
      const ripple =
        Math.sin(t * 1.9 + bx * 4.2 + by * 2.8) * 0.0045 +
        Math.cos(t * 2.7 - bx * 6.5) * 0.0018;
      arr[i3 + 2] = basePositions[i3 + 2] + w * breeze * ripple;
    }
    posAttr.needsUpdate = true;
  });

  return (
    <group position={ENSEMBLE_POS}>
      <primitive object={clonedModel} />
    </group>
  );
}

function WalnutAlmirahScene({
  sceneStateRef,
  isFinished,
  reducedMotion,
  onReady,
}: {
  sceneStateRef: React.MutableRefObject<Wardrobe3DState>;
  isFinished: boolean;
  reducedMotion: boolean;
  onReady: () => void;
}) {
  const { camera, gl } = useThree();
  const { scene } = useGLTF("/models/walnut-almirah.glb");
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const interiorLightRef = useRef<THREE.PointLight | null>(null);
  const [isDesktopInteractive, setIsDesktopInteractive] = useState(false);

  const maxAnisotropy = useMemo(
    () => Math.min(16, gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  useEffect(() => {
    const update = () => setIsDesktopInteractive(window.innerWidth >= 1024);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const { clonedAlmirah, leftDoorPivot, rightDoorPivot } = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat?.name === "AntiqueBrassHardware" || mat?.name === "brass") {
          mat.color = new THREE.Color("#D4AC57");
          mat.metalness = 0.88;
          mat.roughness = 0.24;
          mat.envMapIntensity = 1.65;
        } else if (mat?.name === "wood_interior") {
          // Harmonize recessed cavity wood cleanly with warm amber-walnut behind hangers
          mat.color = new THREE.Color("#A87C5E");
          mat.envMapIntensity = 0.18;
        } else if (mat) {
          // Unified warm golden-teak tint matching doors, jambs, sill, and open interior
          mat.color = new THREE.Color("#FFF2DF");
          mat.envMapIntensity = 0.78;
        }
      }
    });

    const left = clone.getObjectByName("LeftDoorPivot") ?? null;
    const right = clone.getObjectByName("RightDoorPivot") ?? null;
    return { clonedAlmirah: clone, leftDoorPivot: left, rightDoorPivot: right };
  }, [scene]);

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const readySentRef = useRef(false);

  useEffect(() => {
    if (!readySentRef.current) {
      readySentRef.current = true;
      onReadyRef.current();
    }
  }, [clonedAlmirah]);

  useLayoutEffect(() => {
    camera.position.set(0, 0.93, 3.92);
    camera.lookAt(0, 0.85, 0.06);
  }, [camera]);

  useFrame(() => {
    const st = sceneStateRef.current;
    if (leftDoorPivot) leftDoorPivot.rotation.y = st.leftDoorAngle;
    if (rightDoorPivot) rightDoorPivot.rotation.y = st.rightDoorAngle;
    if (interiorLightRef.current) {
      interiorLightRef.current.intensity = 0.05 + st.interiorGlow * 0.34;
    }

    if (!isFinished || !isDesktopInteractive) {
      const aspect = "aspect" in camera ? (camera as THREE.PerspectiveCamera).aspect : 0.96;
      const narrowBoost = aspect < 0.95 ? 0.95 / Math.max(0.75, aspect) : 1;
      const targetZ = (3.92 - st.cameraPush * 0.34) * narrowBoost;
      const targetY = 0.93 - st.cameraPush * 0.05;
      camera.position.set(0, targetY, targetZ);
      camera.lookAt(0, 0.85, 0.06);
    }
  });

  return (
    <>
      <hemisphereLight args={["#FFF9F0", "#C8B197", 0.52]} />
      <ambientLight intensity={0.62} color="#FFF8EE" />
      <directionalLight
        position={[-2.6, 3.8, 4.2]}
        intensity={1.9}
        color="#FFF3DF"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
        shadow-camera-left={-1.8}
        shadow-camera-right={1.8}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-0.4}
      />
      <directionalLight position={[1.8, 1.8, 4.0]} intensity={0.82} color="#FFF4E4" />

      <pointLight
        ref={interiorLightRef}
        position={[0, 1.38, 0.42]}
        intensity={0.05}
        distance={3.6}
        decay={1.2}
        color="#FFEAD0"
      />

      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#FFF5E0"
          position={[-3, 3.5, 3]}
          scale={[5, 4, 1]}
          rotation={[Math.PI / 5, Math.PI / 4, 0]}
        />
        <Lightformer
          form="circle"
          intensity={1.35}
          color="#F7DFB2"
          position={[3, 2, 2.5]}
          scale={[3, 3, 1]}
          rotation={[0, -Math.PI / 3, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.22}
          color="#5C3A24"
          position={[0, -1, 0]}
          scale={[8, 8, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      <group ref={rootGroupRef}>
        <primitive object={clonedAlmirah} />

        <WardrobeEnsemble3D
          sceneStateRef={sceneStateRef}
          reducedMotion={reducedMotion}
          maxAnisotropy={maxAnisotropy}
        />
      </group>

      <AfternoonFloorShadow />

      <OrbitControls
        enabled={isFinished && isDesktopInteractive}
        enableZoom={false}
        enablePan={false}
        target={[0, 0.85, 0.06]}
        minAzimuthAngle={-0.75}
        maxAzimuthAngle={0.75}
        minPolarAngle={1.22}
        maxPolarAngle={1.65}
        enableDamping
        dampingFactor={0.07}
      />
    </>
  );
}

export interface WardrobeArtworkProps {
  sceneStateRef: React.MutableRefObject<Wardrobe3DState>;
  isFinished: boolean;
  onArtworkReady: () => void;
}

/**
 * Real-time 3D Freestanding Rajasthani Walnut Almirah rendered directly from
 * `/models/walnut-almirah.glb` with hinged 3D Rajasthani-arch doors, antique brass
 * handles, and the seamless 3D hanging outfit ensemble mounted on the brass rod.
 */
export function WardrobeArtwork({
  sceneStateRef,
  isFinished,
  onArtworkReady,
}: WardrobeArtworkProps) {
  const [hasMounted, setHasMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  return (
    <div
      className="relative mx-auto h-[332px] w-full max-w-[320px] select-none sm:h-[470px] sm:max-w-[450px] lg:h-[550px] lg:max-w-[530px]"
      style={{ touchAction: "pan-y" }}
      title={isFinished ? "Drag horizontally to inspect the 3D walnut almirah" : undefined}
    >
      {hasMounted && (
        <Canvas
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={[1, 2]}
          camera={{ position: [0, 0.93, 3.92], fov: 33, near: 0.1, far: 30 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
          className={`h-full w-full ${isFinished ? "lg:cursor-grab lg:active:cursor-grabbing" : ""}`}
        >
          <Suspense fallback={null}>
            <WalnutAlmirahScene
              sceneStateRef={sceneStateRef}
              isFinished={isFinished}
              reducedMotion={reducedMotion}
              onReady={onArtworkReady}
            />
          </Suspense>
        </Canvas>
      )}
    </div>
  );
}

useGLTF.preload("/models/walnut-almirah.glb");
useGLTF.preload("/models/wardrobe-ensemble.glb");
