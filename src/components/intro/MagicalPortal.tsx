"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface MagicalPortalProps {
  groupRef: React.RefObject<THREE.Group | null>;
  uniforms: {
    uTime: { value: number };
    uIntensity: { value: number };
    uRayStrength: { value: number };
  };
}

const PORTAL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Outer smooth fade
    float circleMask = 1.0 - smoothstep(0.84, 1.0, r);
    // Concentric golden shimmer waves
    float wave = sin(r * 18.0 - uTime * 2.6 + sin(angle * 6.0 + uTime) * 0.45) * 0.5 + 0.5;
    float rim = exp(-pow((r - 0.80) * 11.0, 2.0));
    float innerHalo = exp(-r * 2.4);

    vec3 champagneCore = vec3(1.0, 0.96, 0.86);
    vec3 warmGold = vec3(0.88, 0.68, 0.28);
    vec3 roseBronze = vec3(0.76, 0.50, 0.24);

    vec3 color = mix(roseBronze, warmGold, wave * 0.65 + 0.35);
    color = mix(color, champagneCore, innerHalo * 0.85 + rim * 0.75);

    float alpha = (innerHalo * 0.52 + rim * 0.95 + wave * 0.16 * circleMask) * circleMask * uIntensity;
    gl_FragColor = vec4(color * (1.0 + rim * 0.6), clamp(alpha, 0.0, 1.0));
  }
`;

const RAY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uRayStrength;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    float rays = pow(0.5 + 0.5 * sin(angle * 12.0 + uTime * 0.45), 3.0)
               + 0.6 * pow(0.5 + 0.5 * cos(angle * 7.0 - uTime * 0.3), 4.0);
    float radial = smoothstep(0.25, 0.62, r) * (1.0 - smoothstep(0.65, 1.0, r));
    vec3 goldRay = vec3(0.98, 0.87, 0.56);
    float alpha = rays * radial * 0.26 * uRayStrength;
    gl_FragColor = vec4(goldRay, clamp(alpha, 0.0, 0.65));
  }
`;

export function MagicalPortal({ groupRef, uniforms }: MagicalPortalProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const dustRef = useRef<THREE.Points>(null);

  const portalMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: PORTAL_VERTEX,
        fragmentShader: PORTAL_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [uniforms]
  );

  const rayMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: PORTAL_VERTEX,
        fragmentShader: RAY_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [uniforms]
  );

  // Floating golden dust motes throughout the boutique studio
  const dustGeometry = useMemo(() => {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random golden spiral distribution
      const seed = (i * 1.6180339887) % 1;
      const seed2 = ((i * 2.718281828) % 1);
      const seed3 = ((i * 3.14159265) % 1);
      positions[i * 3] = (seed - 0.5) * 6.4;
      positions[i * 3 + 1] = 0.2 + seed2 * 3.1;
      positions[i * 3 + 2] = -2.4 + seed3 * 4.4;
      phases[i] = seed * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.14;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.22;
    }
    if (dustRef.current) {
      const posAttr = dustRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      const phaseAttr = dustRef.current.geometry.getAttribute("aPhase") as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const ph = phaseAttr.getX(i);
        const y = posAttr.getY(i) + 0.0014;
        posAttr.setY(i, y > 3.4 ? 0.15 : y);
        posAttr.setX(i, posAttr.getX(i) + Math.sin(t * 0.6 + ph) * 0.0008);
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={groupRef} position={[0, 1.48, -2.15]}>
        {/* Radiant Portal Disc */}
        <mesh material={portalMaterial}>
          <planeGeometry args={[3.1, 3.1]} />
        </mesh>

        {/* Volumetric Light Rays */}
        <mesh position={[0, 0, -0.05]} material={rayMaterial}>
          <planeGeometry args={[5.2, 5.2]} />
        </mesh>

        {/* Sculpted Brushed Gold Halo Rings */}
        <mesh ref={outerRingRef} position={[0, 0, 0.04]}>
          <torusGeometry args={[1.22, 0.018, 24, 96]} />
          <meshStandardMaterial
            color="#e7c36c"
            metalness={0.94}
            roughness={0.18}
            emissive="#c59432"
            emissiveIntensity={0.45}
          />
        </mesh>

        <mesh ref={innerRingRef} position={[0, 0, 0.06]}>
          <torusGeometry args={[1.08, 0.008, 16, 84]} />
          <meshStandardMaterial
            color="#fff0c9"
            metalness={0.85}
            roughness={0.15}
            emissive="#e3ba60"
            emissiveIntensity={0.65}
          />
        </mesh>

        {/* Portal Warm Backlight */}
        <pointLight color="#ffd88d" intensity={4.5} distance={7} decay={1.6} position={[0, 0, 0.5]} />
      </group>

      {/* Ambient Floating Golden Dust Particles */}
      <points ref={dustRef} geometry={dustGeometry}>
        <pointsMaterial
          color="#e8be67"
          size={0.032}
          transparent
          opacity={0.72}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}
