"use client";

import React, { useEffect, useState } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatINR, isTransparentCutout } from "@/data/products";

export function ProductDetails() {
  const { selectedProduct, closeProductDetails } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);

  useEffect(() => {
    if (selectedProduct) {
      setSelectedSize(selectedProduct.sizes[0] || "Free Size");
      setActiveImageIdx(0);
    }
  }, [selectedProduct]);

  if (!selectedProduct) return null;

  const galleryImages =
    selectedProduct.images && selectedProduct.images.length > 0
      ? selectedProduct.images
      : [selectedProduct.image];
  const activeImage = galleryImages[activeImageIdx] || selectedProduct.image;
  const isTransparent = isTransparentCutout(activeImage, selectedProduct.isTransparent);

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

        <div
          className={`relative aspect-[3/4] w-full md:aspect-auto md:min-h-[480px] ${
            isTransparent ? "bg-[#F4EFE6] p-6" : "bg-[#efe8dc]"
          }`}
        >
          <img
            src={activeImage}
            alt={selectedProduct.name}
            className={`h-full w-full ${
              isTransparent ? "object-contain" : "object-cover object-top"
            }`}
          />
          {galleryImages.length > 1 && (
            <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap gap-2">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`h-12 w-10 overflow-hidden rounded-[4px] border bg-white/95 p-0.5 transition ${
                    idx === activeImageIdx
                      ? "border-[#9A5337] ring-1 ring-[#9A5337]"
                      : "border-[#22211E]/20 opacity-80 hover:opacity-100"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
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
            <h2 className="font-atelier mt-2 text-3xl font-normal text-[#22211E]">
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
                <dd className="flex flex-wrap items-center justify-end gap-2 font-semibold text-[#22211E]">
                  {selectedProduct.colors && selectedProduct.colors.length > 1 ? (
                    selectedProduct.colors.map((c) => (
                      <span key={c.name} className="inline-flex items-center gap-1">
                        <span
                          className="inline-block h-3 w-3 rounded-full border border-[#22211E]/20"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name}</span>
                      </span>
                    ))
                  ) : (
                    <>
                      <span
                        className="inline-block h-3 w-3 rounded-full border border-[#22211E]/20"
                        style={{ backgroundColor: selectedProduct.colorHex }}
                      />
                      {selectedProduct.colorName}
                    </>
                  )}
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
                      aria-pressed={active}
                      className={`rounded-[3px] border px-4 py-2 text-xs font-medium transition ${active
                        ? "!border-[#2D332B] !bg-[#2D332B] !text-white"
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

          <div className="mt-6 border-t border-[#22211E]/10 pt-4">
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#6B665E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#9A5337]" />
              <span>Silk Mark Certified · Complimentary Muslin Garment Wrap</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
