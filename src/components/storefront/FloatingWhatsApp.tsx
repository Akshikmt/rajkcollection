"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";

const WHATSAPP_NUMBER_E164 = "918955328340";
const WHATSAPP_DISPLAY_NUMBER = "+91 89553 28340";
const DEFAULT_ORDER_MESSAGE =
  "Hello Raj K Collection! I would like to place an order.";
const DRAG_THRESHOLD_PX = 10;

function WhatsAppBrandIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.004 3.2C8.947 3.2 3.2 8.947 3.2 16.004c0 2.256.589 4.46 1.707 6.404L3.092 29l6.752-1.771a12.744 12.744 0 0 0 6.16 1.579h.005c7.056 0 12.791-5.747 12.791-12.804C28.8 8.947 23.061 3.2 16.004 3.2zm7.448 18.215c-.315.887-1.839 1.695-2.55 1.801-.648.097-1.469.138-2.371-.149-.547-.174-1.249-.406-2.148-.795-3.78-1.633-6.248-5.436-6.437-5.688-.188-.252-1.537-2.046-1.537-3.903 0-1.857.971-2.769 1.316-3.147.345-.377.752-.472 1.003-.472.25 0 .501.003.72.013.231.011.541-.088.846.647.314.756 1.066 2.603 1.16 2.792.094.188.157.409.031.661-.126.252-.188.409-.376.629-.188.22-.396.491-.565.66-.188.188-.384.392-.165.769.22.377.976 1.61 2.096 2.608 1.44 1.284 2.654 1.682 3.03 1.87.377.189.596.157.816-.094.22-.252.941-1.098 1.192-1.475.25-.377.501-.315.846-.189.345.126 2.196 1.036 2.573 1.224.376.189.627.283.721.44.094.157.094.912-.221 1.799z" />
    </svg>
  );
}

export function FloatingWhatsApp() {
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const justDraggedRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startPointerX: number;
    startPointerY: number;
    originLeft: number;
    originTop: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startPointerX: 0,
    startPointerY: 0,
    originLeft: 0,
    originTop: 0,
    moved: false,
  });

  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showOrderHint, setShowOrderHint] = useState(true);
  const [popupOpen, setPopupOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState(DEFAULT_ORDER_MESSAGE);

  const clampToViewport = (left: number, top: number) => {
    const el = widgetRef.current;
    const width = el?.offsetWidth ?? 64;
    const height = el?.offsetHeight ?? 64;
    const margin = 12;
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const maxTop = Math.max(margin, window.innerHeight - height - margin);
    return {
      left: Math.min(Math.max(margin, left), maxLeft),
      top: Math.min(Math.max(margin, top), maxTop),
    };
  };

  useEffect(() => {
    const onResize = () => {
      setPosition((prev) => (prev ? clampToViewport(prev.left, prev.top) : prev));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!popupOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopupOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [popupOpen]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      if (ds.pointerId !== null && e.pointerId !== ds.pointerId) return;

      const dx = e.clientX - ds.startPointerX;
      const dy = e.clientY - ds.startPointerY;

      if (!ds.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        ds.moved = true;
        setIsDragging(true);
      }

      if (ds.moved) {
        setPosition(clampToViewport(ds.originLeft + dx, ds.originTop + dy));
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      if (ds.pointerId !== null && e.pointerId !== ds.pointerId) return;

      const wasMoved = ds.moved;
      ds.active = false;
      ds.pointerId = null;
      ds.moved = false;
      setIsDragging(false);

      if (wasMoved) {
        justDraggedRef.current = true;
        window.setTimeout(() => {
          justDraggedRef.current = false;
        }, 120);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-dismiss-hint]")) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    const el = widgetRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      moved: false,
    };
  };

  const handleActivate = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-dismiss-hint]")) return;
    if (justDraggedRef.current) return;
    setPopupOpen(true);
  };

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER_E164}?text=${encodeURIComponent(
    customMessage.trim() || DEFAULT_ORDER_MESSAGE
  )}`;

  return (
    <>
      {/* Draggable Floating WhatsApp Launcher (starts bottom-right) */}
      <div
        ref={widgetRef}
        onPointerDown={handlePointerDown}
        onClick={handleActivate}
        role="button"
        tabIndex={0}
        aria-label="Order through WhatsApp"
        data-testid="floating-whatsapp-button"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPopupOpen(true);
          }
        }}
        style={
          position
            ? { left: `${position.left}px`, top: `${position.top}px`, touchAction: "none" }
            : { right: "20px", bottom: "20px", touchAction: "none" }
        }
        className={`fixed z-40 flex select-none flex-col items-end gap-2 cursor-default transition-transform duration-150 ${
          isDragging ? "scale-[1.03]" : ""
        }`}
      >
        {showOrderHint && (
          <div className="flex items-center gap-1.5 rounded-full border border-[#22211E]/12 bg-[#FAF7F2] py-1.5 pl-3 pr-2 text-xs font-medium text-[#22211E] shadow-[0_8px_22px_rgba(34,24,14,0.14)]">
            <span className="whitespace-nowrap">Message to order</span>
            <button
              type="button"
              data-dismiss-hint
              onClick={(e) => {
                e.stopPropagation();
                setShowOrderHint(false);
              }}
              aria-label="Hide order hint"
              className="flex h-4 w-4 items-center justify-center rounded-full text-[#8E6D5B] hover:bg-[#22211E]/10 hover:text-[#22211E]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_28px_rgba(37,211,102,0.42)] ring-2 ring-white transition-transform duration-200 hover:scale-105">
          <WhatsAppBrandIcon className="h-8 w-8" />
        </div>
      </div>

      {/* Order Through WhatsApp Confirmation Popup */}
      {popupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="whatsapp-order-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => setPopupOpen(false)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#22211E]/12 bg-[#FAF7F2] shadow-[0_24px_60px_rgba(20,16,12,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#128C7E] px-6 py-4 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm">
                  <WhatsAppBrandIcon className="h-6 w-6" />
                </span>
                <div>
                  <h2
                    id="whatsapp-order-dialog-title"
                    className="font-atelier text-xl font-normal tracking-[0.01em]"
                  >
                    Order Through WhatsApp
                  </h2>
                  <p className="text-[11px] text-white/85">
                    Raj K Collection · {WHATSAPP_DISPLAY_NUMBER}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPopupOpen(false)}
                aria-label="Close WhatsApp order popup"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm leading-relaxed text-[#4C4740]">
                Continue to WhatsApp to chat directly with our store and place your order. Just tap <strong className="font-medium text-[#22211E]">Continue</strong> and send your message.
              </p>

              <label
                htmlFor="whatsapp-order-message"
                className="mt-4 block text-[11px] font-medium uppercase tracking-[0.18em] text-[#8E6D5B]"
              >
                Your Message
              </label>
              <textarea
                id="whatsapp-order-message"
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="mt-1.5 w-full resize-none rounded-xl border border-[#22211E]/15 bg-white px-3.5 py-2.5 text-sm text-[#22211E] focus:border-[#128C7E] focus:outline-none"
              />

              <div className="mt-5 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPopupOpen(false)}
                  className="rounded-full border border-[#22211E]/15 bg-white px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#4C4740] transition hover:border-[#22211E]/35 hover:text-[#22211E]"
                >
                  Cancel
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setPopupOpen(false)}
                  data-testid="whatsapp-continue-button"
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white shadow-sm transition hover:bg-[#1EB858]"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
