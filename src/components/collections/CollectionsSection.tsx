"use client";

import React, { useMemo, useRef, useState } from "react";
import { LayoutGroup, MotionConfig } from "framer-motion";
import {
  COLLECTION_CATEGORIES,
  COLLECTION_GARMENTS,
  CollectionFilterCategory,
  CollectionGarment,
} from "@/data/collections";
import { CategoryFilter } from "./CategoryFilter";
import { ClothingCarousel } from "./ClothingCarousel";
import { ProductShowcase } from "./ProductShowcase";

export function CollectionsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeCategory, setActiveCategory] =
    useState<CollectionFilterCategory>("All Collections");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [slideDirection, setSlideDirection] = useState<number>(0);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All Collections") {
      return COLLECTION_GARMENTS;
    }
    return COLLECTION_GARMENTS.filter((item) =>
      item.filterCategories.includes(activeCategory)
    );
  }, [activeCategory]);

  const selectedIndex = useMemo(
    () =>
      selectedId
        ? filteredItems.findIndex((item) => item.id === selectedId)
        : -1,
    [filteredItems, selectedId]
  );

  const selectedProduct =
    selectedIndex >= 0 ? filteredItems[selectedIndex] : null;

  const handleCategoryChange = (cat: CollectionFilterCategory) => {
    setActiveCategory(cat);
    setSelectedId(null);
    setSlideDirection(0);
  };

  const handleSelectItem = (item: CollectionGarment) => {
    setSlideDirection(0);
    setSelectedId(item.id);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handlePrevious = () => {
    if (filteredItems.length === 0) return;
    const prevIdx =
      (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
    setSlideDirection(-1);
    setSelectedId(filteredItems[prevIdx].id);
  };

  const handleNext = () => {
    if (filteredItems.length === 0) return;
    const nextIdx = (selectedIndex + 1) % filteredItems.length;
    setSlideDirection(1);
    setSelectedId(filteredItems[nextIdx].id);
  };

  const handleClose = () => {
    setSlideDirection(0);
    setSelectedId(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="collections"
        ref={sectionRef}
        className="scroll-mt-20 border-y border-[#22211E]/10 bg-[#FAF7F2] py-12 sm:py-16"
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

            <h2 className="font-serif-display mt-2.5 text-3xl font-normal tracking-[-0.015em] text-[#22211E] sm:text-5xl">
              Collections
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6B665E] sm:text-sm">
              Browse our hanging ethnic garments horizontally, then select any piece to inspect its weave, silhouette, and sizing.
            </p>
          </div>

          <div className="mt-6">
            <CategoryFilter
              categories={COLLECTION_CATEGORIES}
              activeCategory={activeCategory}
              onSelectCategory={handleCategoryChange}
            />
          </div>
        </div>

        {/* Dual Interactive State: Horizontal Rack (State A) <-> Expanded Product Showcase (State B) */}
        <LayoutGroup id="collections-showroom">
          <div className="mt-10 sm:mt-12">
            {selectedProduct ? (
              <ProductShowcase
                key="showcase-state"
                product={selectedProduct}
                direction={slideDirection}
                currentIndex={selectedIndex}
                totalCount={filteredItems.length}
                onPrevious={handlePrevious}
                onNext={handleNext}
                onClose={handleClose}
              />
            ) : (
              <ClothingCarousel
                key="carousel-state"
                items={filteredItems}
                onSelectItem={handleSelectItem}
              />
            )}
          </div>
        </LayoutGroup>
      </section>
    </MotionConfig>
  );
}
