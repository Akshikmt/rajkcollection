"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ShoppingBag, X } from "lucide-react";
import { CollectionGarment, formatINR } from "@/data/collections";
import { useCart } from "@/context/CartContext";

interface ProductDetailsProps {
  product: CollectionGarment;
  currentIndex: number;
  totalCount: number;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function ProductDetails({
  product,
  currentIndex,
  totalCount,
  onPrevious,
  onNext,
  onClose,
}: ProductDetailsProps) {
  const { addToCart } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes[1] || product.sizes[0] || "M"
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedSize(product.sizes[1] || product.sizes[0] || "M");
    setAddedFeedback(false);
  }, [product]);

  const handleAdd = () => {
    addToCart(product, selectedSize, 1);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="flex h-full flex-col justify-between py-2 sm:py-4">
      {/* Top minimal Close / Return toolbar */}
      <div className="flex items-center justify-between border-b border-[#22211E]/10 pb-4">
        <button
          type="button"
          data-testid="back-to-collections-btn"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-[#6B665E] transition hover:text-[#22211E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Collections</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close product showcase"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#22211E]/15 text-[#22211E] transition hover:bg-[#22211E] hover:text-[#FAF7F2]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main Garment Editorial Specification */}
      <div className="my-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#9A5337]">
            {product.collectionCategory}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
              product.stockStatus === "Low Stock"
                ? "text-[#9A5337]"
                : "text-[#2D5A3C]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                product.stockStatus === "Low Stock"
                  ? "bg-[#9A5337]"
                  : "bg-[#2D5A3C]"
              }`}
            />
            {product.stockLabel}
          </span>
        </div>

        <div>
          <h3 className="font-serif-display text-3xl font-normal leading-tight text-[#22211E] sm:text-4xl">
            {product.name}
          </h3>
          <div className="mt-2.5 flex items-baseline gap-3">
            <span className="text-xl font-medium tracking-[-0.01em] text-[#22211E]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-sm text-[#8E877E] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#6B665E]">
          {product.description}
        </p>

        {/* Color & Fabric */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-[#22211E]/10 py-3.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="uppercase tracking-[0.14em] text-[#8E6D5B]">Color</span>
            <span
              className="inline-block h-3.5 w-3.5 rounded-full border border-[#22211E]/20"
              style={{ backgroundColor: product.colorHex }}
            />
            <span className="font-medium text-[#22211E]">{product.colorName}</span>
          </div>
          <div>
            <span className="uppercase tracking-[0.14em] text-[#8E6D5B]">Fabric </span>
            <span className="font-medium text-[#22211E]">{product.fabric}</span>
          </div>
        </div>

        {/* Interactive Size Selector */}
        <div>
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="font-medium uppercase tracking-[0.16em] text-[#22211E]">
              Select Size
            </span>
            <span className="text-[#8E6D5B]">{product.craft}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((size) => {
              const active = size === selectedSize;
              return (
                <button
                  key={size}
                  type="button"
                  data-testid={`showcase-size-${size}`}
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] rounded-full border px-4 py-2 text-xs font-medium transition ${
                    active
                      ? "border-[#22211E] bg-[#22211E] text-[#FAF7F2]"
                      : "border-[#22211E]/20 bg-white/70 text-[#22211E] hover:border-[#22211E]"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Add to Cart CTA */}
        <button
          type="button"
          data-testid="showcase-add-to-cart-btn"
          onClick={handleAdd}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#22211E] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF7F2] transition duration-200 hover:bg-[#9A5337]"
        >
          {addedFeedback ? (
            <>
              <Check className="h-4 w-4" />
              <span>Added to Cart</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4 text-[#e4c48a]" />
              <span>Add to Cart</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom Prev / Next Stepper */}
      <div className="flex items-center justify-between border-t border-[#22211E]/10 pt-4 text-xs">
        <button
          type="button"
          data-testid="showcase-prev-btn"
          onClick={onPrevious}
          className="inline-flex items-center gap-1.5 font-medium text-[#22211E] transition hover:text-[#9A5337]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </button>

        <span className="tracking-[0.18em] text-[#8E6D5B]">
          {String(currentIndex + 1).padStart(2, "0")} /{" "}
          {String(totalCount).padStart(2, "0")}
        </span>

        <button
          type="button"
          data-testid="showcase-next-btn"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 font-medium text-[#22211E] transition hover:text-[#9A5337]"
        >
          <span>Next</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
