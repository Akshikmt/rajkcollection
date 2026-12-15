"use client";

import React, { useEffect, useMemo } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ClothSimState } from "@/animations/cinematicTimeline";

interface GarmentSpec {
  id: string;
  modelUrl: string;
  albedoUrl: string;
  baseColor: string;
  sheenColor: string;
  accentColor: string;
  isSheer?: boolean;
  useEmbroidery?: boolean;
  phaseOffset: number;
}

const GARMENT_SPECS: GarmentSpec[] = [
  {
    id: "embroidered-kurti",
    modelUrl: "/models/embroidered-kurti.glb",
    albedoUrl: "/textures/fabric-kurti-olive.jpg",
    baseColor: "#ffffff",
    sheenColor: "#e6dbc0",
    accentColor: "#d9ac84",
    useEmbroidery: true,
    phaseOffset: 0.0,
  },
  {
    id: "silk-saree",
    modelUrl: "/models/silk-saree.glb",
    albedoUrl: "/textures/fabric-saree-ivory.jpg",
    baseColor: "#ffffff",
    sheenColor: "#fff4d9",
    accentColor: "#d9b460",
    phaseOffset: 1.1,
  },
  {
    id: "designer-saree",
    modelUrl: "/models/designer-saree.glb",
    albedoUrl: "/textures/fabric-saree-rose.jpg",
    baseColor: "#ffffff",
    sheenColor: "#f3cfc7",
    accentColor: "#cfa468",
    isSheer: true,
    phaseOffset: 2.2,
  },
  {
    id: "anarkali-suit",
    modelUrl: "/models/anarkali-suit.glb",
    albedoUrl: "/textures/fabric-saree-crimson.jpg",
    baseColor: "#ffffff",
    sheenColor: "#ffe4b5",
    accentColor: "#d4af37",
    useEmbroidery: true,
    phaseOffset: 3.3,
  },
  {
    id: "bridal-ethnic",
    modelUrl: "/models/bridal-ethnic.glb",
    albedoUrl: "/textures/fabric-saree-bandhani.jpg",
    baseColor: "#ffffff",
    sheenColor: "#e8c474",
    accentColor: "#d4af37",
    phaseOffset: 4.4,
  },
];

interface AnimatedClothEntry {
  mesh: THREE.Mesh;
  basePos: Float32Array;
  pinWeights: Float32Array;
}

interface SingleGarmentProps {
  spec: GarmentSpec;
  groupRef: (el: THREE.Group | null) => void;
  simState: ClothSimState;
}

function SingleGarment({ spec, groupRef, simState }: SingleGarmentProps) {
  const { scene } = useGLTF(spec.modelUrl);
  const [albedoMap, silkNormal, silkRoughness, zariMask, zariNormal, embMask, embNormal] =
    useTexture([
      spec.albedoUrl,
      "/textures/silk-normal.png",
      "/textures/silk-roughness.png",
      "/textures/zari-mask.png",
      "/textures/zari-normal.png",
      "/textures/embroidery-mask.png",
      "/textures/embroidery-normal.png",
    ]);

  const { clonedScene, clothEntries, materials } = useMemo(() => {
    const clone = scene.clone(true);
    const entries: AnimatedClothEntry[] = [];
    const createdMats: THREE.Material[] = [];

    albedoMap.colorSpace = THREE.SRGBColorSpace;
    albedoMap.wrapS = albedoMap.wrapT = THREE.RepeatWrapping;
    albedoMap.repeat.set(1.2, 1.2);

    [silkNormal, silkRoughness, zariMask, zariNormal, embMask, embNormal].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    });

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const geo = mesh.geometry.clone();
        mesh.geometry = geo;

        const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
        const colAttr = geo.getAttribute("color") as THREE.BufferAttribute | undefined;
        const basePos = new Float32Array(posAttr.array as Float32Array);
        const pinWeights = new Float32Array(posAttr.count);

        for (let i = 0; i < posAttr.count; i++) {
          if (colAttr) {
            pinWeights[i] = colAttr.getX(i);
          } else {
            const y = basePos[i * 3 + 1];
            pinWeights[i] = THREE.MathUtils.clamp(-y / 1.35, 0, 1);
          }
        }
        entries.push({ mesh, basePos, pinWeights });

        const origMat = mesh.material as THREE.MeshStandardMaterial;
        const isZariAccent =
          origMat?.name?.includes("Zari") ||
          origMat?.name?.includes("Gold") ||
          origMat?.name?.includes("Brocade") ||
          (origMat?.metalness ?? 0) > 0.35;

        const mat = new THREE.MeshPhysicalMaterial({
          map: albedoMap,
          color: new THREE.Color(isZariAccent ? spec.accentColor : spec.baseColor),
          normalMap: spec.useEmbroidery ? embNormal : isZariAccent ? zariNormal : silkNormal,
          normalScale: new THREE.Vector2(isZariAccent ? 0.65 : 0.42, isZariAccent ? 0.65 : 0.42),
          roughnessMap: silkRoughness,
          roughness: isZariAccent ? 0.28 : spec.isSheer ? 0.32 : 0.42,
          metalness: isZariAccent ? 0.55 : 0.06,
          metalnessMap: spec.useEmbroidery ? embMask : zariMask,
          sheen: 0.9,
          sheenRoughness: 0.36,
          sheenColor: new THREE.Color(spec.sheenColor),
          clearcoat: spec.isSheer ? 0.14 : 0.05,
          clearcoatRoughness: 0.4,
          transparent: Boolean(spec.isSheer),
          opacity: spec.isSheer ? 0.95 : 1.0,
          side: THREE.DoubleSide,
          envMapIntensity: 1.15,
        });

        mesh.material = mat;
        createdMats.push(mat);
      }
    });

    return { clonedScene: clone, clothEntries: entries, materials: createdMats };
  }, [scene, spec, albedoMap, silkNormal, silkRoughness, zariMask, zariNormal, embMask, embNormal]);

  useEffect(() => {
    return () => {
      clothEntries.forEach((entry) => entry.mesh.geometry.dispose());
      materials.forEach((m) => m.dispose());
    };
  }, [clothEntries, materials]);

  useFrame(({ clock }) => {
    if (simState.revealAlpha <= 0.01) return;
    const t = clock.getElapsedTime() + spec.phaseOffset;
    const floatMix = simState.floatMix;

    const swayAmp = THREE.MathUtils.lerp(0.014, 0.042, floatMix);
    const waveFreq = THREE.MathUtils.lerp(1.5, 2.35, floatMix);

    for (const entry of clothEntries) {
      const posAttr = entry.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = entry.basePos;
      const pins = entry.pinWeights;

      for (let i = 0; i < posAttr.count; i++) {
        const w = pins[i];
        const i3 = i * 3;
        const bx = base[i3];
        const by = base[i3 + 1];
        const bz = base[i3 + 2];

        if (w < 0.005) {
          arr[i3] = bx;
          arr[i3 + 1] = by;
          arr[i3 + 2] = bz;
          continue;
        }

        const ripple = Math.sin(t * waveFreq + by * 3.4 + bx * 4.2);
        const crossDrift = Math.cos(t * 1.15 + by * 2.2) * 0.45;
        arr[i3] = bx + w * swayAmp * 0.45 * crossDrift;
        arr[i3 + 1] = by;
        arr[i3 + 2] = bz + w * swayAmp * ripple;
      }
      posAttr.needsUpdate = true;
      entry.mesh.geometry.computeVertexNormals();
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <primitive object={clonedScene} />
    </group>
  );
}

interface FloatingGarmentsProps {
  garmentRefs: React.MutableRefObject<Array<THREE.Group | null>>;
  garmentStates: ClothSimState[];
}

export function FloatingGarments({ garmentRefs, garmentStates }: FloatingGarmentsProps) {
  return (
    <>
      {GARMENT_SPECS.map((spec, idx) => (
        <SingleGarment
          key={spec.id}
          spec={spec}
          simState={garmentStates[idx]}
          groupRef={(el) => {
            garmentRefs.current[idx] = el;
          }}
        />
      ))}
    </>
  );
}

GARMENT_SPECS.forEach((spec) => useGLTF.preload(spec.modelUrl));
