"use client";

import React, { useEffect, useState } from "react";
import { Check, ShieldCheck, Sparkles, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/data/products";

export function ProductDetails() {
  const { selectedProduct, closeProductDetails, addToCart } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>("");

  useEffect(() => {
    if (selectedProduct) {
      setSelectedSize(selectedProduct.sizes[0] || "Free Size");
    }
  }, [selectedProduct]);

  if (!selectedProduct) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={selectedProduct.name}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        className="fixed inset-0 bg-[#22211E]/55 backdrop-blur-sm"
        onClick={closeProductDetails}
      />

      <div className="relative z-10 grid max-h-[92vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-[8px] border border-[#22211E]/15 bg-[#FAF7F2] shadow-2xl md:grid-cols-2">
        <button
          type="button"
          onClick={closeProductDetails}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#22211E] shadow-md transition hover:bg-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative aspect-[3/4] w-full bg-[#efe8dc] md:aspect-auto md:min-h-[540px]">
          <img
            src={selectedProduct.image}
            alt={selectedProduct.name}
            className="h-full w-full object-cover object-top"
          />
          {selectedProduct.badge && (
            <span className="absolute left-5 top-5 rounded-[3px] bg-[#FAF7F2]/92 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-[#9A5337]">
              {selectedProduct.badge}
            </span>
          )}
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#9A5337]">
              {selectedProduct.category} · {selectedProduct.collectionTag}
            </p>
            <h2 className="font-serif-display mt-2 text-3xl font-normal text-[#22211E]">
              {selectedProduct.name}
            </h2>
            <p className="mt-1 text-sm text-[#6B665E]">{selectedProduct.subtitle}</p>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-[#22211E]">
                {formatINR(selectedProduct.price)}
              </span>
              {selectedProduct.originalPrice && (
                <span className="text-sm text-[#8f897e] line-through">
                  {formatINR(selectedProduct.originalPrice)}
                </span>
              )}
              <span className="text-xs text-[#6B665E]">(Inclusive of taxes)</span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#4b463e]">
              {selectedProduct.description}
            </p>

            <dl className="mt-5 grid grid-cols-1 gap-2.5 rounded-[4px] border border-[#22211E]/10 bg-[#F1EFE7] p-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="font-medium text-[#6B665E]">Fabric</dt>
                <dd className="text-right font-semibold text-[#22211E]">{selectedProduct.fabric}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-medium text-[#6B665E]">Artisanal Craft</dt>
                <dd className="text-right font-semibold text-[#22211E]">{selectedProduct.craft}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-medium text-[#6B665E]">Palette</dt>
                <dd className="flex items-center gap-1.5 font-semibold text-[#22211E]">
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-[#22211E]/20"
                    style={{ backgroundColor: selectedProduct.colorHex }}
                  />
                  {selectedProduct.colorName}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-[#6B665E]">
                Select Size
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`rounded-[3px] border px-4 py-2 text-xs font-medium transition ${
                        active
                          ? "border-[#2D332B] bg-[#2D332B] text-[#FAF7F2]"
                          : "border-[#22211E]/20 bg-white text-[#22211E] hover:border-[#9A5337]"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <ul className="mt-5 space-y-1.5">
              {selectedProduct.careInstructions.map((line) => (
                <li key={line} className="flex items-start gap-2 text-xs text-[#6B665E]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A5337]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 border-t border-[#22211E]/10 pt-5">
            <button
              type="button"
              onClick={() => {
                addToCart(selectedProduct, selectedSize);
                closeProductDetails();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-[3px] bg-[#2D332B] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:bg-[#1f241d]"
            >
              <Sparkles className="h-4 w-4 text-[#e4c48a]" />
              <span>Add to Shopping Bag</span>
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#6B665E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#9A5337]" />
              <span>Silk Mark Certified · Complimentary Muslin Garment Wrap</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
