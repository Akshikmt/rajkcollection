"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";

const ORDER_PHONE_DISPLAY = "8955328340";
const ORDER_PHONE_E164 = "918955328340";
const INSTAGRAM_URL =
  "https://www.instagram.com/raj_k_collection?cnvx=dTllOWkwNTlucGM5";
const FACEBOOK_URL = "https://www.facebook.com/share/1JAiBtKg26/";

const STORE_ADDRESS =
  "538/1, LIC Colony, Vaishali Nagar, near Hotel Aaram, Ajmer, Rajasthan 305001";

const STORE_MAPS_URL =
  "https://maps.google.com/maps?rlz=1C1GCEB_enIN1117IN1117&sca_esv=28d45b7d740d736e&udm&fvr=1&pvq=Cg0vZy8xMWc2YmpfMnlwIgYKABACGAOJAY1ydpLVYITX&lqi=ChByYWogayBjb2xsZWN0aW9ukgEOY2xvdGhpbmdfc3RvcmWqAQDqASIKIAgKEhxDSUFCSWhEbjk4ZjN1dEQyM0JFcTdMOGlmbVNi&vet=10CAAQoqAOahcKEwigrYjdhOyYAxUAAAAAHQAAAAAQDQ..i&cs=0&um=1&ie=UTF-8&fb=1&gl=in&sa=X&ftid=0x396be7b1c19c0401:0xd78460d59276728d";
import { PRODUCTS, TESTIMONIALS } from "@/data/products";
import { resolveMediaUrl } from "@/lib/storage/mediaUrls";
import { StorefrontHomepagePayload } from "@/lib/storefront/queries";
import { useCart } from "@/context/CartContext";
import { WardrobeHero } from "@/components/hero/WardrobeHero";
import { CollectionsSection } from "@/components/collections/CollectionsSection";
import { Navbar } from "./Navbar";
import { FloatingWhatsApp } from "./FloatingWhatsApp";
import { NewArrivalsSection } from "./NewArrivalsSection";
import { PromoBannerCarousel } from "./PromoBannerCarousel";

const ProductDetails = dynamic(
  () => import("./ProductDetails").then((mod) => mod.ProductDetails),
  { ssr: false }
);

export function Homepage({
  initialData,
}: {
  initialData?: StorefrontHomepagePayload;
} = {}) {
  const { setSearchableProducts } = useCart();
  const reviewsTrackRef = useRef<HTMLDivElement | null>(null);
  const [activeReview, setActiveReview] = useState(0);

  const handleReviewsScroll = useCallback(() => {
    const el = reviewsTrackRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setActiveReview(Math.min(Math.max(0, idx), TESTIMONIALS.length - 1));
  }, []);

  const scrollToReview = (index: number) => {
    const el = reviewsTrackRef.current;
    if (!el) return;
    const clamped = Math.min(Math.max(0, index), TESTIMONIALS.length - 1);
    setActiveReview(clamped);
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    if (initialData?.searchableProducts?.length) {
      setSearchableProducts(initialData.searchableProducts);
    }
  }, [initialData?.searchableProducts, setSearchableProducts]);

  const fallbackNewArrivals = useMemo(() => {
    const preferredOrder = [
      "rk-organza-02",
      "rk-kurti-03",
      "rk-festive-06",
      "rk-banarasi-01",
      "rk-anarkali-04",
      "rk-kanjeevaram-05",
      "rk-saree-07",
    ];
    return preferredOrder
      .map((id) => PRODUCTS.find((p) => p.id === id))
      .filter((p): p is (typeof PRODUCTS)[number] => Boolean(p))
      .map((p) => ({ ...p, image: resolveMediaUrl(p.image) }));
  }, []);

  const newArrivals =
    initialData?.newArrivals && initialData.newArrivals.length > 0
      ? initialData.newArrivals
      : fallbackNewArrivals;

  const aboutImageUrl =
    initialData?.siteAssets?.aboutImageUrl ||
    resolveMediaUrl("/images/about-atelier.avif");

  return (
    <div className="min-h-screen bg-[#F8F4EB] text-[#302D29]">
      <Navbar />

      <main>
        {/* 1. CINEMATIC WALNUT WARDROBE HERO REVEAL */}
        <WardrobeHero
          backgroundImageUrl={initialData?.siteAssets?.heroBackgroundUrl}
          wardrobeImageUrl={initialData?.siteAssets?.heroWardrobeUrl}
        />

        {/* PROMOTIONAL BANNER CAROUSEL */}
        <PromoBannerCarousel banners={initialData?.banners} />

        {/* INTERACTIVE SHOWROOM RACK — COLLECTIONS */}
        <CollectionsSection
          rackGarments={initialData?.rackGarments}
          lifestyleCards={initialData?.lifestyleCards}
        />

        {/* 2. NEW ARRIVALS EDITORIAL SHOWCASE */}
        <NewArrivalsSection products={newArrivals} />

        {/* 3. ABOUT RAJ K COLLECTION */}
        <section
          id="about"
          className="scroll-mt-20 bg-[#FAF7F2] pb-14 pt-16 sm:pb-20 sm:pt-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-10">
            <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
              <div className="inline-flex items-center gap-3.5">
                <span className="h-[1px] w-8 bg-[#9A5337]/60 sm:w-10" />
                <p className="font-atelier text-sm uppercase tracking-[0.26em] text-[#9A5337] sm:text-base">
                  Our Story
                </p>
                <span className="h-[1px] w-8 bg-[#9A5337]/60 sm:w-10" />
              </div>
              <h2 className="font-atelier mt-2.5 text-3xl font-normal text-[#22211E] sm:text-5xl">
                About Raj K Collection
              </h2>
            </div>

            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-[6px] border border-[#22211E]/10 shadow-lg">
                  <img
                    src={aboutImageUrl}
                    alt="Master weaver crafting crimson and gold silk for Raj K Collection in Ajmer"
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6">
                <p className="text-base leading-relaxed text-[#4C4740] sm:text-[17px]">
                  Based in Ajmer, Rajasthan and founded by Karma Kumawat, Raj K Collection is built on a heartfelt commitment to quality, craftsmanship, and honest pricing. Every fabric and stitch is chosen with care so that every customer leaves with pieces crafted to last.
                </p>
                <p className="mt-4 text-base leading-relaxed text-[#4C4740] sm:text-[17px]">
                  From everyday kurtis, straight and frock suits, Anarkalis, and sarees—both light drapes and heavy festive weaves—to blouses, corsets, night gowns, cardigans, innerwear essentials, socks, and beauty accessories, our curated collection brings together comfort, tradition, and effortless grace under one roof.
                </p>

                <div className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4">
                  <div className="flex flex-col justify-start rounded-xl border border-[#9A5337]/22 bg-[#F9EFE9] p-3.5 shadow-[0_4px_14px_rgba(34,24,14,0.04)] sm:rounded-2xl sm:p-5">
                    <div className="flex h-6 items-center gap-1.5 sm:h-8 sm:gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9A5337]/12 text-[#9A5337] sm:h-8 sm:w-8">
                        <User className="h-3 w-3 sm:h-4 sm:w-4" />
                      </span>
                      <p className="text-[9px] font-medium uppercase tracking-[0.14em] text-[#9A5337] sm:text-[11px] sm:tracking-[0.2em]">
                        Owned By
                      </p>
                    </div>
                    <h3 className="font-atelier mt-2.5 text-[15px] font-normal tracking-[0.015em] text-[#22211E] sm:mt-3.5 sm:text-xl">
                      Karma Kumawat
                    </h3>
                  </div>

                  <a
                    href={STORE_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-start rounded-xl border border-[#881824]/22 bg-[#F7ECEE] p-3.5 shadow-[0_4px_14px_rgba(34,24,14,0.04)] transition-all duration-200 hover:border-[#881824]/45 hover:bg-[#F3E4E7] sm:rounded-2xl sm:p-5"
                  >
                    <div className="flex h-6 items-center justify-between gap-1 sm:h-8 sm:gap-2">
                      <div className="flex items-center gap-1.5 sm:gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#881824]/12 text-[#881824] sm:h-8 sm:w-8">
                          <MapPin className="h-3 w-3 sm:h-4 sm:w-4" />
                        </span>
                        <p className="text-[9px] font-medium uppercase tracking-[0.14em] text-[#881824] sm:text-[11px] sm:tracking-[0.2em]">
                          Location
                        </p>
                      </div>
                      <ExternalLink className="h-3 w-3 shrink-0 text-[#881824]/70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#881824] sm:h-3.5 sm:w-3.5" />
                    </div>
                    <p className="mt-2.5 text-[11px] leading-snug text-[#22211E] sm:mt-3.5 sm:text-sm sm:leading-relaxed">
                      {STORE_ADDRESS}
                    </p>
                  </a>
                </div>
              </div>
            </div>

            {/* Order Contact & Social Channels Bar */}
            <div className="mt-10 flex flex-col justify-between gap-6 rounded-2xl border border-[#22211E]/10 bg-white/85 px-6 py-5 shadow-[0_6px_22px_rgba(34,24,14,0.04)] sm:mt-12 sm:flex-row sm:items-center sm:px-8 sm:py-6">
              <div className="flex items-center gap-4">
                <a
                  href={`tel:+${ORDER_PHONE_E164}`}
                  aria-label={`Call ${ORDER_PHONE_DISPLAY}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#9A5337]/12 text-[#9A5337] transition-colors hover:bg-[#9A5337] hover:text-white"
                >
                  <Phone className="h-5 w-5" />
                </a>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8E6D5B]">
                    To Order, Contact
                  </p>
                  <a
                    href={`tel:+${ORDER_PHONE_E164}`}
                    className="font-atelier mt-0.5 inline-block text-xl font-normal tracking-[0.03em] text-[#22211E] transition-colors hover:text-[#9A5337] sm:text-2xl"
                  >
                    +91 {ORDER_PHONE_DISPLAY}
                  </a>
                </div>
              </div>

              <div className="flex flex-col items-start gap-2.5 sm:items-end">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8E6D5B]">
                  Join Us on Socials
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#9A5337]/25 bg-[#F9EFE9] px-4 py-2 text-xs font-medium text-[#7A3B23] transition-colors hover:border-[#9A5337] hover:bg-[#9A5337] hover:text-white"
                  >
                    <Instagram className="h-4 w-4" />
                    <span>Instagram</span>
                  </a>

                  <a
                    href={FACEBOOK_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#2D4A7C]/25 bg-[#EEF2F8] px-4 py-2 text-xs font-medium text-[#2D4A7C] transition-colors hover:border-[#2D4A7C] hover:bg-[#2D4A7C] hover:text-white"
                  >
                    <Facebook className="h-4 w-4" />
                    <span>Facebook</span>
                  </a>

                  <a
                    href={`https://wa.me/${ORDER_PHONE_E164}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#1F6E43]/25 bg-[#EBF5EE] px-4 py-2 text-xs font-medium text-[#1F6E43] transition-colors hover:border-[#1F6E43] hover:bg-[#1F6E43] hover:text-white"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. CUSTOMER TESTIMONIALS */}
        <section id="testimonials" className="relative bg-[#F1EFE7] py-16 sm:py-24">
          {/* Gradual top color blend from #FAF7F2 About section */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-0 h-20 bg-gradient-to-b from-[#FAF7F2] via-[#FAF7F2]/60 to-transparent sm:h-28"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-atelier text-3xl font-normal text-[#22211E] sm:text-5xl">
                Worn &amp; Cherished
              </h2>
            </div>

            <div
              ref={reviewsTrackRef}
              onScroll={handleReviewsScroll}
              data-testid="testimonials-track"
              className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mt-12 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:pb-0"
            >
              {TESTIMONIALS.map((item, idx) => {
                const accents = [
                  "bg-[#9A5337]",
                  "bg-[#881824]",
                  "bg-[#255444]",
                ];
                const borders = [
                  "border-[#9A5337]/20 hover:border-[#9A5337]/45",
                  "border-[#881824]/20 hover:border-[#881824]/45",
                  "border-[#255444]/20 hover:border-[#255444]/45",
                ];
                return (
                  <blockquote
                    key={item.id}
                    className={`reveal-card flex w-full shrink-0 snap-center flex-col items-center justify-between rounded-2xl border bg-[#FAF7F2] px-7 py-8 text-center shadow-[0_8px_24px_rgba(34,24,14,0.05)] transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(34,24,14,0.1)] md:w-auto md:shrink ${borders[idx % borders.length]}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1 w-10 rounded-full ${accents[idx % accents.length]}`}
                    />
                    <p className="mt-6 text-[15px] leading-relaxed text-[#302D29] sm:text-base">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <footer className="mt-7 flex w-full flex-col items-center pt-2">
                      <span
                        aria-hidden="true"
                        className="mb-3.5 h-[1px] w-8 bg-[#22211E]/15"
                      />
                      <p className="font-atelier text-lg font-normal tracking-[0.02em] text-[#22211E]">
                        {item.name}
                      </p>
                    </footer>
                  </blockquote>
                );
              })}
            </div>

            {TESTIMONIALS.length > 1 && (
              <div className="mt-5 flex items-center justify-center gap-4 md:hidden">
                <button
                  type="button"
                  onClick={() => scrollToReview(activeReview - 1)}
                  disabled={activeReview === 0}
                  aria-label="Previous review"
                  data-testid="testimonials-prev"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#22211E]/15 bg-[#FAF7F2] text-[#22211E] shadow-sm transition hover:border-[#9A5337] hover:text-[#9A5337] disabled:cursor-default disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-1.5">
                  {TESTIMONIALS.map((item, idx) => (
                    <button
                      key={`review-dot-${item.id}`}
                      type="button"
                      onClick={() => scrollToReview(idx)}
                      aria-label={`Show review ${idx + 1} of ${TESTIMONIALS.length}`}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === activeReview
                          ? "w-5 bg-[#9A5337]"
                          : "w-2 bg-[#22211E]/25"
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => scrollToReview(activeReview + 1)}
                  disabled={activeReview >= TESTIMONIALS.length - 1}
                  aria-label="Next review"
                  data-testid="testimonials-next"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#22211E]/15 bg-[#FAF7F2] text-[#22211E] shadow-sm transition hover:border-[#9A5337] hover:text-[#9A5337] disabled:cursor-default disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* 9. FOOTER */}
      <footer
        id="contact"
        className="scroll-mt-20 bg-[#22211E] text-[#FAF7F2]"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-16 sm:px-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="font-atelier text-2xl font-normal tracking-[-0.015em] text-[#FAF7F2]">
              Raj K <span className="italic text-[#d89c80]">Collection</span>
            </p>
            <p className="mt-1.5 text-sm font-normal text-[#d89c80]">
              Where tradition meets elegance.
            </p>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-[#c6bfb5]">
              Women&apos;s wear store in Ajmer, Rajasthan—celebrating quality kurtis, suits, sarees, and everyday styles.
            </p>
          </div>

          <div className="md:col-span-5">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#d89c80]">
              Visit the Store
            </h3>
            <ul className="mt-4 space-y-3 text-xs text-[#e5dfd7]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#d89c80]" />
                <a
                  href={STORE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white hover:underline"
                >
                  {STORE_ADDRESS}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#d89c80]" />
                <a
                  href={`tel:+${ORDER_PHONE_E164}`}
                  className="hover:text-white hover:underline"
                >
                  +91 {ORDER_PHONE_DISPLAY}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#d89c80]" />
                <a
                  href="mailto:karmakumawat8955@gmail.com"
                  className="hover:text-white hover:underline"
                >
                  karmakumawat8955@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram className="h-4 w-4 shrink-0 text-[#d89c80]" />
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white hover:underline"
                >
                  @raj_k_collection
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#FAF7F2]/10 py-5 text-center text-[11px] tracking-[0.12em] text-[#a79f95]">
          © {new Date().getFullYear()} RAJ K COLLECTION · AJMER, RAJASTHAN.
        </div>
      </footer>

      <ProductDetails />
      <FloatingWhatsApp />
    </div>
  );
}
