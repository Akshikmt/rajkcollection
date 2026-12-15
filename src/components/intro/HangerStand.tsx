"use client";

import React, { useEffect, useMemo } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface HangerStandProps {
  groupRef: React.RefObject<THREE.Group | null>;
  standState: { opacity: number };
}

export function HangerStand({ groupRef, standState }: HangerStandProps) {
  const { scene } = useGLTF("/models/hanger-stand.glb");
  const [woodAlbedo, woodNormal] = useTexture([
    "/textures/rosewood-albedo.png",
    "/textures/rosewood-normal.png",
  ]);

  const clonedStand = useMemo(() => {
    const clone = scene.clone(true);
    woodAlbedo.wrapS = woodAlbedo.wrapT = THREE.RepeatWrapping;
    woodAlbedo.colorSpace = THREE.SRGBColorSpace;
    woodNormal.wrapS = woodNormal.wrapT = THREE.RepeatWrapping;

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const origMat = mesh.material as THREE.MeshStandardMaterial;
        const isGold = origMat?.name?.includes("Gold") || (origMat?.metalness ?? 0) > 0.5;

        if (isGold) {
          mesh.material = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color("#d9b45e"),
            metalness: 0.94,
            roughness: 0.18,
            clearcoat: 0.35,
            clearcoatRoughness: 0.15,
            transparent: true,
            opacity: 0,
            envMapIntensity: 1.4,
          });
        } else {
          mesh.material = new THREE.MeshStandardMaterial({
            map: woodAlbedo,
            normalMap: woodNormal,
            normalScale: new THREE.Vector2(0.45, 0.45),
            roughness: 0.28,
            metalness: 0.06,
            transparent: true,
            opacity: 0,
            envMapIntensity: 0.95,
          });
        }
      }
    });
    return clone;
  }, [scene, woodAlbedo, woodNormal]);

  useEffect(() => {
    return () => {
      clonedStand.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    };
  }, [clonedStand]);

  useFrame(() => {
    const op = standState.opacity;
    clonedStand.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat && Math.abs(mat.opacity - op) > 0.005) {
          mat.opacity = op;
          mat.transparent = op < 0.99;
        }
      }
    });
  });

  return (
    <group ref={groupRef} visible={false}>
      <primitive object={clonedStand} />
    </group>
  );
}

useGLTF.preload("/models/hanger-stand.glb");
