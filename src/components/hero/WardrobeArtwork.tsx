"use client";

import React, { useEffect, useRef } from "react";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";

export interface WardrobeArtworkProps {
  cabinetRef: React.RefObject<HTMLDivElement | null>;
  onArtworkReady: () => void;
  imageUrl?: string;
}

/**
 * Renders the user's pre-cropped open teak almirah image
 * directly as-is, pre-decoding the bitmap before signaling readiness so GSAP's
 * back-to-front entrance starts on frame 1 with zero SSR flash or decode stutter.
 */
export function WardrobeArtwork({
  cabinetRef,
  onArtworkReady,
  imageUrl,
}: WardrobeArtworkProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const readySentRef = useRef(false);
  const onArtworkReadyRef = useRef(onArtworkReady);
  onArtworkReadyRef.current = onArtworkReady;

  const notifyWhenDecoded = () => {
    if (readySentRef.current) return;
    const img = imgRef.current;
    if (img && typeof img.decode === "function") {
      img
        .decode()
        .catch(() => {})
        .finally(() => {
          if (readySentRef.current) return;
          readySentRef.current = true;
          onArtworkReadyRef.current();
        });
    } else {
      readySentRef.current = true;
      onArtworkReadyRef.current();
    }
  };

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      notifyWhenDecoded();
    }
  }, []);

  return (
    <div className="relative mx-auto aspect-[1412/1114] h-[270px] max-w-full select-none sm:h-[380px] lg:h-[470px]">
      {/* Soft grounded shadow beneath the almirah legs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[3%] left-1/2 h-5 w-[64%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(42,27,16,0.32)_0%,rgba(42,27,16,0.12)_52%,transparent_78%)] blur-[2px]"
      />

      <div ref={cabinetRef} className="relative h-full w-full opacity-0">
        <img
          ref={imgRef}
          src={imageUrl || resolveMediaUrl("/images/wardrobe-almirah.avif")}
          alt="Handcrafted teak almirah displaying Raj K Collection sarees, kurtis, and Anarkalis"
          fetchPriority="high"
          decoding="sync"
          draggable={false}
          onLoad={notifyWhenDecoded}
          onError={() => {
            if (readySentRef.current) return;
            readySentRef.current = true;
            onArtworkReadyRef.current();
          }}
          className="h-full w-full object-contain"
        />
      </div>
    </div>
  );
}
