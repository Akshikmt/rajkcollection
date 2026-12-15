"use client";

import React from "react";
import { motion } from "framer-motion";
import { CollectionFilterCategory } from "@/data/collections";

interface CategoryFilterProps {
  categories: CollectionFilterCategory[];
  activeCategory: CollectionFilterCategory;
  onSelectCategory: (category: CollectionFilterCategory) => void;
}

export function CategoryFilter({
  categories,
  activeCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter clothing collections by category"
      className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:gap-x-3"
    >
      {categories.map((category) => {
        const isActive = category === activeCategory;
        return (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-testid={`category-tab-${category.toLowerCase().replace(/\s+/g, "-")}`}
            onClick={() => onSelectCategory(category)}
            className={`relative px-4 py-2 text-xs font-medium tracking-[0.06em] transition-colors duration-200 sm:text-[13px] ${
              isActive
                ? "text-[#FAF7F2]"
                : "text-[#6B665E] hover:text-[#22211E]"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="collections-active-category-pill"
                transition={{ type: "spring", stiffness: 320, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#22211E]"
              />
            )}
            <span className="relative z-10">{category}</span>
          </button>
        );
      })}
    </div>
  );
}
