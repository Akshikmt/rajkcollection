"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CollectionGarment } from "@/data/collections";
import { ProductDetails } from "./ProductDetails";

interface ProductShowcaseProps {
  product: CollectionGarment;
  direction: number;
  currentIndex: number;
  totalCount: number;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function ProductShowcase({
  product,
  direction,
  currentIndex,
  totalCount,
  onPrevious,
  onNext,
  onClose,
}: ProductShowcaseProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrevious();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, onPrevious, onNext]);

  return (
    <motion.div
      data-testid="collections-product-showcase"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className="mx-auto max-w-6xl px-5 sm:px-10"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: Large Shared-Layout Garment Hang Showcase retaining original hanger & hook */}
        <div className="relative flex flex-col items-center justify-center lg:col-span-7">
          {/* Subtle single ceiling rack bar aligned cleanly behind metal hook */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[12px] h-[1.5px] w-40 bg-gradient-to-r from-transparent via-[#8E6D5B]/55 to-transparent sm:top-[15px]"
          />

          <div className="relative flex h-[360px] w-full items-center justify-center sm:h-[460px] lg:h-[515px]">
            <AnimatePresence mode="popLayout" custom={direction}>
              <motion.div
                key={product.id}
                layoutId={`collection-garment-${product.id}`}
                custom={direction}
                initial={
                  direction === 0
                    ? false
                    : { opacity: 0, x: direction > 0 ? 48 : -48, scale: 0.97 }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  transition: {
                    type: "spring",
                    stiffness: 210,
                    damping: 28,
                    mass: 0.9,
                  },
                }}
                exit={{
                  opacity: 0,
                  x: direction >= 0 ? -40 : 40,
                  scale: 0.98,
                  transition: { duration: 0.22, ease: "easeOut" },
                }}
                className="flex h-full w-full items-start justify-center"
              >
                <img
                  src={product.image}
                  alt={`${product.name} full view on wooden hanger`}
                  className="h-full w-full select-none object-contain object-top drop-shadow-[0_24px_38px_rgba(34,33,30,0.09)]"
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Clean Minimal Product Specification Panel */}
        <motion.div
          key={`details-${product.id}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <ProductDetails
            product={product}
            currentIndex={currentIndex}
            totalCount={totalCount}
            onPrevious={onPrevious}
            onNext={onNext}
            onClose={onClose}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}
