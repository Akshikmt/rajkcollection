"use client";

import React from "react";
import { motion } from "framer-motion";
import { CollectionGarment, formatINR } from "@/data/collections";

interface ClothingItemProps {
  item: CollectionGarment;
  isHighlighted: boolean;
  onSelect: (item: CollectionGarment) => void;
  onHoverStart: (item: CollectionGarment) => void;
  onHoverEnd: () => void;
}

export function ClothingItem({
  item,
  isHighlighted,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: ClothingItemProps) {
  return (
    <motion.button
      type="button"
      data-testid={`clothing-item-${item.id}`}
      onClick={() => onSelect(item)}
      onMouseEnter={() => onHoverStart(item)}
      onMouseLeave={onHoverEnd}
      onFocus={() => onHoverStart(item)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex shrink-0 snap-center flex-col items-center focus:outline-none"
      aria-label={`Inspect ${item.name}`}
    >
      {/* Pure transparent garment image hung directly on the rail line (zero box/border) */}
      <motion.div
        layoutId={`collection-garment-${item.id}`}
        transition={{ type: "spring", stiffness: 220, damping: 28, mass: 0.9 }}
        className={`relative flex h-[320px] w-[195px] origin-top items-start justify-center transition-transform duration-500 ease-out sm:h-[395px] sm:w-[235px] lg:h-[445px] lg:w-[260px] ${
          isHighlighted ? "scale-[1.035]" : "group-hover:scale-[1.03]"
        }`}
      >
        <img
          src={item.image}
          alt={`${item.name} hanging on wooden hanger`}
          draggable={false}
          className="h-full w-full select-none object-contain object-top drop-shadow-[0_12px_20px_rgba(34,33,30,0.06)] transition-all duration-500 group-hover:drop-shadow-[0_18px_28px_rgba(34,33,30,0.11)]"
        />
      </motion.div>

      {/* Subtle showroom caption strictly underneath on hover / focus / active highlight */}
      <div
        className={`mt-2 flex flex-col items-center text-center transition-opacity duration-300 ${
          isHighlighted
            ? "opacity-100"
            : "opacity-75 group-hover:opacity-100"
        }`}
      >
        <span className="max-w-[180px] truncate text-xs font-medium tracking-[0.01em] text-[#22211E] sm:max-w-[215px]">
          {item.name}
        </span>
        <span className="mt-0.5 text-[11px] font-normal text-[#8E6D5B]">
          {formatINR(item.price)}
        </span>
      </div>
    </motion.button>
  );
}
