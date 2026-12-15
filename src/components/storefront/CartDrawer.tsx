"use client";

import React, { useState } from "react";
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/data/products";

export function CartDrawer() {
  const {
    items,
    isCartOpen,
    subtotal,
    closeCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const [checkedOut, setCheckedOut] = useState(false);

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    setCheckedOut(true);
    clearCart();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      className="fixed inset-0 z-[60] flex justify-end"
    >
      <div
        className="fixed inset-0 bg-[#22211E]/50 backdrop-blur-sm"
        onClick={() => {
          setCheckedOut(false);
          closeCart();
        }}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FAF7F2] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#22211E]/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#9A5337]" />
            <h2 className="font-serif-display text-2xl font-normal text-[#22211E]">
              Your Couture Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCheckedOut(false);
              closeCart();
            }}
            aria-label="Close shopping bag"
            className="rounded-full p-2 text-[#22211E] transition hover:bg-[#F1EFE7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {checkedOut ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <CheckCircle2 className="h-14 w-14 text-[#2D332B]" />
              <h3 className="font-serif-display mt-4 text-3xl font-normal text-[#22211E]">
                Order Request Received
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#6B665E]">
                Thank you for choosing Raj K Collection, Ajmer. Our atelier concierge will confirm your sizing and complimentary insured dispatch shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCheckedOut(false);
                  closeCart();
                }}
                className="mt-6 rounded-[3px] bg-[#2D332B] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF7F2]"
              >
                Continue Exploring
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#22211E]/15 bg-[#F1EFE7]">
                <ShoppingBag className="h-7 w-7 text-[#9A5337]" />
              </div>
              <p className="font-serif-display mt-4 text-2xl font-normal text-[#22211E]">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#6B665E]">
                Discover handwoven Banarasi silks, soft festive drapes, and tailored kurtis from our Ajmer atelier.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={`${item.product.id}-${item.size}`}
                  className="flex gap-4 rounded-[4px] border border-[#22211E]/10 bg-white/80 p-3.5"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="h-24 w-20 shrink-0 rounded-[3px] object-cover object-top"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif-display text-base font-normal leading-snug text-[#22211E]">
                          {item.product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id, item.size)}
                          aria-label={`Remove ${item.product.name}`}
                          className="text-[#8f897e] transition hover:text-[#9A5337]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#6B665E]">
                        Size: {item.size}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-[3px] border border-[#22211E]/15 bg-[#FAF7F2]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.size, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#22211E]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-[#22211E]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.size, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#22211E]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#22211E]">
                        {formatINR(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && !checkedOut && (
          <div className="border-t border-[#22211E]/10 bg-[#F1EFE7] px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6B665E]">Complimentary Heritage Packaging</span>
              <span className="font-medium text-[#2D332B]">Included</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="font-serif-display text-lg font-normal text-[#22211E]">
                Subtotal
              </span>
              <span className="text-xl font-semibold text-[#22211E]">
                {formatINR(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="mt-4 w-full rounded-[3px] bg-[#2D332B] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:bg-[#1f241d]"
            >
              Proceed to Atelier Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
