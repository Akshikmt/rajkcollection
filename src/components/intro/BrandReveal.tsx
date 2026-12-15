"use client";

import React from "react";

interface BrandRevealProps {
  rootRef: React.RefObject<HTMLDivElement | null>;
  lettersRef: React.MutableRefObject<HTMLElement[]>;
  sweepRef: React.RefObject<HTMLDivElement | null>;
  taglineRef: React.RefObject<HTMLParagraphElement | null>;
}

const LINE_ONE = "Raj K";
const LINE_TWO = "Collection";

export function BrandReveal({
  rootRef,
  lettersRef,
  sweepRef,
  taglineRef,
}: BrandRevealProps) {
  lettersRef.current = [];

  const registerLetter = (el: HTMLSpanElement | null) => {
    if (el && !lettersRef.current.includes(el)) {
      lettersRef.current.push(el);
    }
  };

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center opacity-0"
    >
      <div className="relative flex flex-col items-center">
        {/* Soft Sunlit Cream Aura */}
        <div
          aria-hidden="true"
          className="absolute -inset-x-20 -inset-y-10 rounded-full bg-[radial-gradient(circle,rgba(250,247,242,0.88)_0%,rgba(250,247,242,0.45)_48%,transparent_75%)] blur-xl"
        />

        {/* Subtle Sparkles */}
        <span
          aria-hidden="true"
          className="absolute -left-8 -top-3 h-2 w-2 animate-pulse rounded-full bg-[#d9a85b] shadow-[0_0_14px_4px_rgba(217,168,91,0.85)]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-8 top-4 h-1.5 w-1.5 animate-pulse rounded-full bg-[#9A5337] shadow-[0_0_12px_3px_rgba(154,83,55,0.65)]"
        />

        {/* Eyebrow */}
        <div className="relative mb-3 flex items-center gap-3">
          <span className="h-[1px] w-7 bg-[#9A5337]/70" />
          <p className="text-[10px] font-medium uppercase tracking-[0.38em] text-[#7c5c48] sm:text-xs">
            Ajmer, Rajasthan
          </p>
          <span className="h-[1px] w-7 bg-[#9A5337]/70" />
        </div>

        {/* Brand Name matching reference screenshot typography */}
        <div className="relative overflow-hidden py-1">
          <h1
            aria-label="Raj K Collection"
            className="font-serif-display relative flex flex-col items-center leading-[0.95] tracking-[-0.02em]"
          >
            <span className="flex text-5xl font-medium text-[#22211E] sm:text-7xl md:text-[5.25rem]">
              {LINE_ONE.split("").map((char, idx) => (
                <span
                  key={`l1-${idx}`}
                  ref={registerLetter}
                  className="inline-block will-change-transform"
                >
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
            </span>
            <span className="flex text-5xl font-normal italic text-[#9A5337] sm:text-7xl md:text-[5.25rem]">
              {LINE_TWO.split("").map((char, idx) => (
                <span
                  key={`l2-${idx}`}
                  ref={registerLetter}
                  className="inline-block will-change-transform"
                >
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
            </span>
          </h1>

          {/* Diagonal Warm Golden Light Sweep */}
          <div
            ref={sweepRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#fff8e6]/90 to-transparent mix-blend-screen"
          />
        </div>

        {/* Tagline */}
        <p
          ref={taglineRef}
          className="font-serif-display relative mt-4 text-base italic tracking-[0.08em] text-[#5e544a] sm:text-xl"
        >
          &ldquo;Where Tradition Meets Elegance&rdquo;
        </p>
      </div>
    </div>
  );
}
