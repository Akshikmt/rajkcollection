"use client";

import React, { useEffect, useRef } from "react";

interface ClothGarmentCanvasProps {
  src: string;
  alt: string;
  breezeRef: React.MutableRefObject<{ strength: number }>;
  phaseOffset: number;
  amplitudeScale?: number;
  onLoad?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

const STRIPS = 48;

/**
 * Renders a photorealistic RGBA garment PNG onto a 2D canvas using 48 pin-weighted
 * horizontal cloth strips so the brass hook and wooden hanger remain locked to the
 * rail while the full garment (bodice, sleeves, pleats, dupatta, hem) ripples and
 * sways continuously like real suspended fabric.
 */
export function ClothGarmentCanvas({
  src,
  alt,
  breezeRef,
  phaseOffset,
  amplitudeScale = 1.0,
  onLoad,
  className,
  style,
}: ClothGarmentCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let alive = true;
    const img = new window.Image();
    img.src = src;

    const renderFrame = (timeMs: number, reducedMotion: boolean) => {
      if (!alive || !img.complete || img.naturalWidth === 0) return;

      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      const padX = 12; // subtle horizontal headroom for billowing edges without shrinking garment scale
      const drawW = cw - padX * 2;
      const aspect = img.naturalHeight / img.naturalWidth;
      const fitW = Math.min(drawW, ch / aspect);
      const fitH = fitW * aspect;
      const baseX = (cw - fitW) * 0.5;
      const baseY = 0;

      const t = timeMs * 0.001;
      const breeze = reducedMotion ? 0 : breezeRef.current.strength * amplitudeScale;

      const srcStripH = img.naturalHeight / STRIPS;
      const dstStripH = fitH / STRIPS;

      for (let i = 0; i < STRIPS; i++) {
        const v = i / (STRIPS - 1);
        // Pin zone: top 14% (brass hook + wooden hanger shoulders) stays locked at 0
        const w = v <= 0.14 ? 0 : Math.pow((v - 0.14) / 0.86, 1.35);

        let dx = 0;
        let widthFactor = 1;
        if (w > 0 && breeze > 0.001) {
          const pendulum = Math.sin(t * 1.45 + phaseOffset) * 5.2;
          const ripple = Math.sin(t * 2.7 - v * 5.0 + phaseOffset * 1.3) * 3.6;
          const micro = Math.cos(t * 3.85 - v * 8.2 + phaseOffset) * 1.0;
          dx = w * breeze * (pendulum + ripple + micro);
          widthFactor = 1 + w * breeze * 0.016 * Math.cos(t * 2.7 - v * 5.0 + phaseOffset);
        }

        const sw = fitW * widthFactor;
        const sx = baseX + (fitW - sw) * 0.5 + dx;
        // +0.6px overlap eliminates subpixel hairline seams between adjacent strips
        ctx.drawImage(
          img,
          0,
          i * srcStripH,
          img.naturalWidth,
          srcStripH + 0.5,
          sx,
          baseY + i * dstStripH,
          sw,
          dstStripH + 0.65
        );
      }
    };

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const startLoop = () => {
      onLoadRef.current?.();
      if (reducedMotion) {
        renderFrame(0, true);
        return;
      }
      const tick = (now: number) => {
        if (!alive) return;
        renderFrame(now, false);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    img.onload = startLoop;
    img.onerror = () => onLoadRef.current?.();
    if (img.complete && img.naturalWidth > 0) {
      startLoop();
    }

    return () => {
      alive = false;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [src, breezeRef, phaseOffset, amplitudeScale]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={760}
      role="img"
      aria-label={alt}
      className={className}
      style={style}
    />
  );
}
