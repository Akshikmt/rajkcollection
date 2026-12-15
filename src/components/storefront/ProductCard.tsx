"use client";

import React from "react";
import { Eye, ShoppingBag } from "lucide-react";
import { Product } from "@/types";
import { formatINR } from "@/data/products";
import { useCart } from "@/context/CartContext";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { openProductDetails, addToCart } = useCart();

  return (
    <article className="reveal-card group flex flex-col overflow-hidden rounded-[6px] border border-[#22211E]/10 bg-white/75 transition duration-500 hover:-translate-y-1 hover:border-[#9A5337]/40 hover:shadow-[0_18px_40px_rgba(34,33,30,0.07)]">
      {/* Studio Portrait Image */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#efe8dc]">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover object-top transition duration-700 ease-out group-hover:scale-105"
        />

        {product.badge && (
          <span className="absolute left-3 top-3 rounded-[3px] bg-[#FAF7F2]/92 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#9A5337] backdrop-blur-sm">
            {product.badge}
          </span>
        )}

        {/* Quick Actions on Hover */}
        <div className="absolute inset-x-3 bottom-3 flex translate-y-2 gap-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => openProductDetails(product)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-[#FAF7F2]/95 px-3 py-2 text-[11px] font-medium text-[#22211E] shadow-md backdrop-blur-sm transition hover:bg-white"
          >
            <Eye className="h-3.5 w-3.5 text-[#9A5337]" />
            <span>View</span>
          </button>
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-[#2D332B] px-3 py-2 text-[11px] font-medium text-[#FAF7F2] shadow-md transition hover:bg-[#1f241d]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#e4c48a]" />
            <span>Add to Bag</span>
          </button>
        </div>
      </div>

      {/* Product Copy */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#9A5337]">
              {product.category}
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-[#6B665E]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-[#22211E]/20"
                style={{ backgroundColor: product.colorHex }}
              />
              <span className="max-w-[110px] truncate">{product.fabric.split(" ")[0]}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => openProductDetails(product)}
            className="text-left"
          >
            <h3 className="font-serif-display text-xl font-normal leading-snug text-[#22211E] transition group-hover:text-[#9A5337]">
              {product.name}
            </h3>
          </button>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B665E]">
            {product.subtitle}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#22211E]/10 pt-3.5">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-[#22211E]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-[#8f897e] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#9A5337] transition hover:text-[#22211E]"
          >
            + Bag
          </button>
        </div>
      </div>
    </article>
  );
}
