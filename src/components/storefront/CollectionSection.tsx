"use client";

import React from "react";
import { Product } from "@/types";
import { ProductCard } from "./ProductCard";

interface CollectionSectionProps {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  products: Product[];
  tone?: "linen" | "sand";
  headerExtra?: React.ReactNode;
}

export function CollectionSection({
  id,
  eyebrow,
  title,
  description,
  products,
  tone = "linen",
  headerExtra,
}: CollectionSectionProps) {
  const bgClass = tone === "sand" ? "bg-[#F1EFE7]" : "bg-[#FAF7F2]";

  return (
    <section id={id} className={`${bgClass} scroll-mt-20 py-16 sm:py-20`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-10">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="h-[1px] w-6 bg-[#9A5337]/60" />
              <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#8E6D5B]">
                {eyebrow}
              </p>
            </div>
            <h2 className="font-serif-display mt-2.5 text-3xl font-normal tracking-[-0.01em] text-[#22211E] sm:text-5xl">
              {title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#6B665E]">
              {description}
            </p>
          </div>
          {headerExtra && <div>{headerExtra}</div>}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
