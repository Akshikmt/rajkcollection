"use client";

import React from "react";
import Link from "next/link";
import { CollectionGarment } from "@/data/collections";

interface ClothingItemProps {
  item: CollectionGarment;
  onSelect: (item: CollectionGarment) => void;
}

const RACK_SIZE_CLASSES: Record<
  NonNullable<CollectionGarment["rackSize"]>,
  string
> = {
  short: "h-[148px] sm:h-[180px] lg:h-[200px]",
  medium: "h-[218px] sm:h-[265px] lg:h-[295px]",
  full: "h-[310px] sm:h-[375px] lg:h-[420px]",
};

const RACK_DIMENSIONS: Record<
  NonNullable<CollectionGarment["rackSize"]>,
  { width: number; height: number }
> = {
  short: { width: 860, height: 572 },
  medium: { width: 640, height: 593 },
  full: { width: 576, height: 860 },
};

export function ClothingItem({
  item,
  onSelect,
}: ClothingItemProps) {
  const sizeKey = item.rackSize ?? "full";
  const dims = RACK_DIMENSIONS[sizeKey];

  return (
    <Link
      href={item.collectionHref}
      prefetch
      draggable={false}
      data-testid={`clothing-item-${item.id}`}
      onClick={(e) => {
        e.preventDefault();
        onSelect(item);
      }}
      className="group relative flex shrink-0 cursor-pointer flex-col items-center focus:outline-none"
      aria-label={`View ${item.rackLabel ?? item.name} collection`}
    >
      {/* Pure transparent garment image hung directly on the rail line with soft showroom wall shadow */}
      <div className="relative flex origin-top items-start justify-center">
        <img
          src={item.image}
          alt={`${item.name} hanging on wooden hanger`}
          width={dims.width}
          height={dims.height}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          draggable={false}
          className={`w-auto max-w-none origin-top select-none object-contain object-top drop-shadow-[8px_16px_14px_rgba(40,24,14,0.19)] transition-[transform,filter] duration-300 ease-out group-hover:scale-[1.045] group-hover:drop-shadow-[10px_22px_18px_rgba(40,24,14,0.26)] ${RACK_SIZE_CLASSES[sizeKey]}`}
        />
      </div>
      {item.rackLabel && (
        <span className="font-atelier mt-7 inline-flex items-center justify-center rounded-full border border-[#C3934B]/45 bg-white px-5 py-1.5 text-sm tracking-[0.07em] text-[#22211E] shadow-[0_6px_18px_rgba(34,33,30,0.08)] transition-colors duration-200 group-hover:border-[#9A5337] group-hover:bg-[#9A5337] group-hover:text-white sm:mt-8 sm:text-[15px]">
          {item.rackLabel}
        </span>
      )}
    </Link>
  );
}
