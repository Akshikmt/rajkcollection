"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  COLLECTION_GARMENTS,
  CollectionGarment,
} from "@/data/collections";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";
import { ClothingCarousel } from "./ClothingCarousel";

export interface LifestyleCardItem {
  title: string;
  href: string;
  image: string;
  alt: string;
}

const DEFAULT_LIFESTYLE_CARDS: LifestyleCardItem[] = [
  {
    title: "Beauty & Accessories",
    href: "/collections/beauty-accessories",
    image: resolveMediaUrl("/images/collections/lifestyle-beauty-accessories.avif"),
    alt: "Satin scrunchies, pearl hair clips, gold necklace, jhumkas, lipsticks, and nail polishes",
  },
  {
    title: "Innerwear & Essentials",
    href: "/collections/innerwear-essentials",
    image: resolveMediaUrl("/images/collections/lifestyle-innerwear-essentials.avif"),
    alt: "Lace innerwear and everyday essentials displayed on marble podiums",
  },
  {
    title: "Socks",
    href: "/collections/socks",
    image: resolveMediaUrl("/images/collections/lifestyle-socks.avif"),
    alt: "Cable-knit, ribbed, ankle, and patterned woollen socks on wooden trays",
  },
];

const BUDGET_PRICE_SHAPES = [
  {
    id: "under-500",
    href: "/collections/under-500",
    label: "Under ₹500",
    eyebrow: "Everyday Finds",
    gradientFrom: "#A65A3C",
    gradientTo: "#7E3E26",
    testId: "budget-shape-under-500",
  },
  {
    id: "under-1000",
    href: "/collections/under-1000",
    label: "Under ₹1,000",
    eyebrow: "Curated Steals",
    gradientFrom: "#881824",
    gradientTo: "#5A0A13",
    testId: "budget-shape-under-1000",
  },
  {
    id: "under-1500",
    href: "/collections/under-1500",
    label: "Under ₹1,500",
    eyebrow: "Signature Value",
    gradientFrom: "#255444",
    gradientTo: "#16382C",
    testId: "budget-shape-under-1500",
  },
];

function BudgetTicketPlaque({
  id,
  href,
  label,
  eyebrow,
  gradientFrom,
  gradientTo,
  testId,
  className = "",
}: {
  id: string;
  href: string;
  label: string;
  eyebrow: string;
  gradientFrom: string;
  gradientTo: string;
  testId: string;
  className?: string;
}) {
  const gradId = `budget-ticket-grad-${id}`;

  return (
    <Link
      href={href}
      data-testid={testId}
      className={`group relative flex h-[78px] w-full items-center justify-center px-3 py-2 text-center transition-transform duration-300 ease-out hover:-translate-y-1 sm:h-[112px] sm:px-6 sm:py-4 ${className}`}
    >
      {/* Unique concave-cornered boutique ticket silhouette */}
      <svg
        viewBox="0 0 260 112"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_8px_18px_rgba(34,24,14,0.12)] transition-all duration-300 group-hover:drop-shadow-[0_14px_24px_rgba(34,24,14,0.2)]"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradientFrom} />
            <stop offset="100%" stopColor={gradientTo} />
          </linearGradient>
        </defs>
        <path
          d="M 22 2 L 238 2 A 20 20 0 0 0 258 22 L 258 90 A 20 20 0 0 0 238 110 L 22 110 A 20 20 0 0 0 2 90 L 2 22 A 20 20 0 0 0 22 2 Z"
          fill={`url(#${gradId})`}
          className="stroke-[#EBD2A4]/40 transition-colors duration-300 group-hover:stroke-[#F7E5C0]/80"
          strokeWidth="1.25"
        />
        <path
          d="M 27 8 L 233 8 A 19 19 0 0 0 252 27 L 252 85 A 19 19 0 0 0 233 104 L 27 104 A 19 19 0 0 0 8 85 L 8 27 A 19 19 0 0 0 27 8 Z"
          fill="none"
          className="stroke-[#F5DDB1]/35 transition-colors duration-300 group-hover:stroke-[#F9E7C7]/75"
          strokeWidth="0.9"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center">
        <span className="text-[7.5px] font-medium uppercase tracking-[0.18em] text-[#F5DEC0]/85 transition-colors duration-200 group-hover:text-[#FFF4E0] sm:text-[9px] sm:tracking-[0.26em]">
          {eyebrow}
        </span>
        <span className="font-atelier mt-0.5 text-base font-normal tracking-[0.03em] text-[#FAF7F2] sm:mt-1.5 sm:text-2xl sm:tracking-[0.04em]">
          {label}
        </span>
      </div>
    </Link>
  );
}

export function CollectionsSection({
  rackGarments,
  lifestyleCards,
}: {
  rackGarments?: CollectionGarment[];
  lifestyleCards?: LifestyleCardItem[];
} = {}) {
  const router = useRouter();
  const activeRackGarments =
    rackGarments && rackGarments.length > 0
      ? rackGarments
      : COLLECTION_GARMENTS.map((g) => ({ ...g, image: resolveMediaUrl(g.image) }));
  const activeLifestyleCards =
    lifestyleCards && lifestyleCards.length > 0
      ? lifestyleCards
      : DEFAULT_LIFESTYLE_CARDS;

  // Warm Next.js router cache for rack, lifestyle & budget collection routes so clicks open instantly
  useEffect(() => {
    const routes = Array.from(
      new Set([
        ...activeRackGarments.map((g) => g.collectionHref),
        ...activeLifestyleCards.map((c) => c.href),
        "/collections/all",
        ...BUDGET_PRICE_SHAPES.map((b) => b.href),
      ])
    );

    const prefetchAll = () => {
      for (const href of routes) {
        router.prefetch(href);
      }
    };

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(prefetchAll, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }

    const timer = globalThis.setTimeout(prefetchAll, 300);
    return () => globalThis.clearTimeout(timer);
  }, [activeRackGarments, activeLifestyleCards, router]);

  const handleSelectItem = (item: CollectionGarment) => {
    router.push(item.collectionHref);
  };

  return (
    <section
      id="collections"
      className="scroll-mt-20 bg-[#FAF7F2] py-12 sm:py-16"
    >
      {/* Minimal Luxury Header */}
      <div className="mx-auto max-w-7xl px-5 sm:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-3">
            <span className="h-[1px] w-6 bg-[#9A5337]/60" />
            <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#8E6D5B]">
              Showroom Rack · Raj K Atelier
            </p>
            <span className="h-[1px] w-6 bg-[#9A5337]/60" />
          </div>

          <h2 className="font-atelier mt-2.5 text-3xl font-normal tracking-[-0.015em] text-[#22211E] sm:text-5xl">
            Collections
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#6B665E] sm:text-sm">
            Explore our curated collections
          </p>
        </div>
      </div>

      {/* Horizontal Showroom Hanging Clothes Rail (redirects to respective collection) */}
      <div className="mt-10 sm:mt-12">
        <ClothingCarousel
          items={activeRackGarments}
          onSelectItem={handleSelectItem}
        />
      </div>

      {/* Lifestyle Categories (2+1 centered on mobile, 3-col row on sm+) + Centered Show All Collections Button */}
      <div className="mx-auto mt-10 max-w-6xl px-4 sm:mt-14 sm:px-10">
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-3 sm:gap-6 lg:gap-7">
          {activeLifestyleCards.map((card, idx) => {
            const mobilePlacement =
              activeLifestyleCards.length === 3 && idx === 2
                ? "col-span-2 col-start-2 sm:col-span-1 sm:col-start-auto"
                : "col-span-2 sm:col-span-1";
            return (
              <Link
                key={card.title}
                href={card.href}
                className={`group flex flex-col overflow-hidden rounded-xl border border-[#22211E]/10 bg-white shadow-[0_8px_24px_rgba(34,24,14,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9A5337]/40 hover:shadow-[0_12px_28px_rgba(34,24,14,0.1)] sm:rounded-2xl ${mobilePlacement}`}
              >
                <div className="aspect-video w-full overflow-hidden bg-[#F2ECE1]">
                  <img
                    src={card.image}
                    alt={card.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 items-center justify-center px-2 py-2.5 text-center sm:px-5 sm:py-4">
                  <h3 className="font-atelier text-xs leading-tight tracking-[0.03em] text-[#22211E] transition-colors duration-200 group-hover:text-[#9A5337] sm:text-lg sm:tracking-[0.05em]">
                    {card.title}
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center sm:mt-10">
          <Link
            href="/collections/all"
            data-testid="show-all-collections-button"
            className="inline-flex items-center gap-2.5 rounded-full bg-[#22211E] px-8 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF7F2] shadow-sm transition-colors duration-200 hover:bg-[#9A5337]"
          >
            Show All Collections
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Shop by Price: Unique Repeated Boutique Ticket Shapes */}
        <div className="mx-auto mt-16 max-w-4xl sm:mt-24">
          <div className="mb-7 flex items-center justify-center gap-4 text-center sm:mb-9">
            <span className="h-[1px] w-8 bg-[#9A5337]/50 sm:w-12" />
            <h3 className="font-atelier text-2xl font-normal tracking-[0.02em] text-[#22211E] sm:text-3xl">
              Shop by Price
            </h3>
            <span className="h-[1px] w-8 bg-[#9A5337]/50 sm:w-12" />
          </div>

          <div className="grid grid-cols-4 gap-3 sm:grid-cols-3 sm:gap-6">
            {BUDGET_PRICE_SHAPES.map((tier, idx) => (
              <BudgetTicketPlaque
                key={tier.href}
                id={tier.id}
                href={tier.href}
                label={tier.label}
                eyebrow={tier.eyebrow}
                gradientFrom={tier.gradientFrom}
                gradientTo={tier.gradientTo}
                testId={tier.testId}
                className={
                  idx === 2
                    ? "col-span-2 col-start-2 sm:col-span-1 sm:col-start-auto"
                    : "col-span-2 sm:col-span-1"
                }
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
