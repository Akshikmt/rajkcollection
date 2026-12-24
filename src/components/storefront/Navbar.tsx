"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { HeaderSearch } from "./HeaderSearch";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-[#302D29]/10 bg-[#F8F4EB] transition-shadow duration-200 ${
        scrolled ? "shadow-[0_6px_24px_rgba(34,33,30,0.06)]" : ""
      }`}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-5 py-4 sm:px-10">
        {/* Left spacer to keep shop name centered */}
        <div aria-hidden="true" />

        {/* Center: Raj K Collection (without flower logo) */}
        <Link href="/#home" className="justify-self-center">
          <span className="font-atelier whitespace-nowrap text-xl font-normal tracking-[-0.015em] text-[#22211E] sm:text-2xl">
            Raj K <span className="italic text-[#9A5337]">Collection</span>
          </span>
        </Link>

        {/* Right Actions: Search Bar + Visit the store */}
        <div className="flex items-center justify-end gap-2 sm:gap-2.5">
          <HeaderSearch variant="desktop" />

          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={mobileSearchOpen ? "Close search" : "Open search"}
            aria-expanded={mobileSearchOpen}
            data-testid="mobile-search-toggle"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#22211E]/20 text-[#22211E] transition hover:border-[#9A5337] lg:hidden"
          >
            {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <Link
            href="/#contact"
            className="hidden whitespace-nowrap rounded-[3px] border border-[#22211E]/25 bg-transparent px-3.5 py-2 text-xs font-medium text-[#22211E] transition hover:border-[#22211E] hover:bg-[#22211E] hover:text-[#FAF7F2] sm:inline-flex"
          >
            Visit the store
          </Link>
        </div>
      </div>

      {/* Expandable Mobile Header Search Bar */}
      <HeaderSearch
        variant="mobile"
        isOpen={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
      />
    </header>
  );
}
