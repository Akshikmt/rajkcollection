"use client";

import React, { useEffect, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { HeaderSearch } from "./HeaderSearch";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Collections", href: "#collections" },
  { label: "New Arrivals", href: "#new-arrivals" },
  { label: "About Us", href: "#about" },
  { label: "Contact", href: "#contact" },
];

function SunburstLogoMark() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="text-[#9A5337]"
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <ellipse
          key={i}
          cx="12"
          cy="5.2"
          rx="1.35"
          ry="4.2"
          fill="currentColor"
          transform={`rotate(${i * 45} 12 12)`}
        />
      ))}
    </svg>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-[#302D29]/10 transition-all duration-300 ${scrolled
        ? "bg-[#F8F4EB]/95 shadow-[0_6px_28px_rgba(34,33,30,0.05)] backdrop-blur-md"
        : "bg-[#F8F4EB]/92 backdrop-blur-sm"
        }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-10">
        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#22211E]/20 text-[#22211E] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Left: Sunburst Mark + Raj K Collection */}
        <a href="#home" className="group flex shrink-0 items-center gap-2.5">
          <SunburstLogoMark />
          <span className="font-serif-display whitespace-nowrap text-lg font-normal tracking-[-0.015em] text-[#22211E] sm:text-xl">
            Raj K <span className="italic text-[#9A5337]">Collection</span>
          </span>
        </a>

        {/* Center Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-3.5 lg:flex xl:gap-6">
          {NAV_LINKS.map((item, idx) => (
            <a
              key={item.href}
              href={item.href}
              className={`relative whitespace-nowrap py-1 text-xs font-medium tracking-[0.04em] transition ${idx === 0
                ? "text-[#22211E] after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-full after:bg-[#9A5337]"
                : "text-[#6B665E] hover:text-[#22211E]"
                }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Actions: Search Console + Visit the store + Cart */}
        <div className="flex items-center gap-2 sm:gap-2.5">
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

          <a
            href="#contact"
            className="hidden whitespace-nowrap rounded-[3px] border border-[#22211E]/25 bg-transparent px-3.5 py-2 text-xs font-medium text-[#22211E] transition hover:border-[#22211E] hover:bg-[#22211E] hover:text-[#FAF7F2] sm:inline-flex"
          >
            Visit the store
          </a>
        </div>
      </div>

      {/* Expandable Mobile Header Search Bar */}
      <HeaderSearch
        variant="mobile"
        isOpen={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
      />

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#22211E]/45 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 flex-col bg-[#FAF7F2] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#22211E]/10 pb-4">
              <a
                href="#home"
                onClick={() => setMobileOpen(false)}
                className="group flex items-center gap-2.5"
              >
                <SunburstLogoMark />
                <span className="font-serif-display text-lg font-normal tracking-[-0.015em] text-[#22211E] sm:text-xl">
                  Raj K <span className="italic text-[#9A5337]">Collection</span>
                </span>
              </a>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-[#22211E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-4">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="border-b border-[#22211E]/10 pb-3 text-sm font-medium text-[#22211E]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
