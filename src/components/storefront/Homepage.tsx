"use client";

import React, { useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Quote,
  User,
} from "lucide-react";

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
          className="scroll-mt-20 bg-[#FAF7F2] py-16 sm:py-24"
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

                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col justify-start rounded-2xl border border-[#9A5337]/22 bg-[#F9EFE9] p-5 shadow-[0_4px_14px_rgba(34,24,14,0.04)]">
                    <div className="flex h-8 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#9A5337]/12 text-[#9A5337]">
                        <User className="h-4 w-4" />
                      </span>
                      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#9A5337]">
                        Owned By
                      </p>
                    </div>
                    <h3 className="font-atelier mt-3.5 text-xl font-normal tracking-[0.015em] text-[#22211E]">
                      Karma Kumawat
                    </h3>
                  </div>

                  <a
                    href={STORE_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-start rounded-2xl border border-[#881824]/22 bg-[#F7ECEE] p-5 shadow-[0_4px_14px_rgba(34,24,14,0.04)] transition-all duration-200 hover:border-[#881824]/45 hover:bg-[#F3E4E7]"
                  >
                    <div className="flex h-8 items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#881824]/12 text-[#881824]">
                          <MapPin className="h-4 w-4" />
                        </span>
                        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#881824]">
                          Location
                        </p>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#881824]/70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#881824]" />
                    </div>
                    <p className="mt-3.5 text-sm leading-relaxed text-[#22211E]">
                      {STORE_ADDRESS}
                    </p>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. CUSTOMER TESTIMONIALS */}
        <section id="testimonials" className="bg-[#F1EFE7] py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#8E6D5B]">
                Patron Reflections
              </p>
              <h2 className="font-atelier mt-2 text-3xl font-normal text-[#22211E] sm:text-5xl">
                Worn &amp; Cherished
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <blockquote
                  key={item.id}
                  className="reveal-card flex flex-col justify-between rounded-[4px] border border-[#22211E]/10 bg-[#FAF7F2] p-7"
                >
                  <div>
                    <Quote className="h-5 w-5 text-[#9A5337]" />
                    <p className="mt-4 text-sm leading-relaxed text-[#302D29] sm:text-base">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                  <footer className="mt-6 border-t border-[#22211E]/10 pt-4">
                    <p className="text-sm font-medium text-[#22211E]">
                      {item.name} · <span className="font-normal text-[#6B665E]">{item.city}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#9A5337]">
                      {item.occasion} — {item.purchasedItem}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 9. FOOTER */}
      <footer
        id="contact"
        className="scroll-mt-20 bg-[#22211E] text-[#FAF7F2]"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-16 sm:px-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-atelier text-2xl font-normal tracking-[-0.015em] text-[#FAF7F2]">
              Raj K <span className="italic text-[#d89c80]">Collection</span>
            </p>
            <p className="mt-1.5 text-sm font-normal text-[#d89c80]">
              Where tradition meets elegance.
            </p>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-[#c6bfb5]">
              Flagship atelier in Ajmer, Rajasthan—celebrating pure Indian handlooms, bridal zari sarees, and everyday artisanal silhouettes.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#d89c80]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#e5dfd7]">
              <li><a href="#collections" className="hover:text-white">Collections</a></li>
              <li><a href="#new-arrivals" className="hover:text-white">New Arrivals</a></li>
              <li><a href="#about" className="hover:text-white">Our Ajmer Atelier</a></li>
              <li><a href="#testimonials" className="hover:text-white">Patron Reflections</a></li>
            </ul>
          </div>

          <div className="md:col-span-4">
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
                <span>+91 98290 44112 (By Appointment)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#d89c80]" />
                <span>concierge@rajkcollection.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram className="h-4 w-4 shrink-0 text-[#d89c80]" />
                <span>@rajkcollection.ajmer</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#FAF7F2]/10 py-5 text-center text-[11px] tracking-[0.12em] text-[#a79f95]">
          © {new Date().getFullYear()} RAJ K COLLECTION · AJMER, RAJASTHAN.
        </div>
      </footer>

      <ProductDetails />
    </div>
  );
}
