"use client";

import React, { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Award,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Quote,
  Sparkles,
} from "lucide-react";
import { PRODUCTS, TESTIMONIALS } from "@/data/products";
import { WardrobeHero } from "@/components/hero/WardrobeHero";
import { CollectionsSection } from "@/components/collections/CollectionsSection";
import { Navbar } from "./Navbar";
import { CollectionSection } from "./CollectionSection";
import { ProductDetails } from "./ProductDetails";
import { CartDrawer } from "./CartDrawer";

gsap.registerPlugin(ScrollTrigger);

export function Homepage() {
  const pageRootRef = useRef<HTMLDivElement | null>(null);

  const newArrivals = useMemo(
    () => PRODUCTS.filter((p) => p.collectionTag === "New Arrivals"),
    []
  );

  // Smooth scroll-triggered animations across the catalog below the hero
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".reveal-card").forEach((card, index) => {
        gsap.from(card, {
          y: 24,
          opacity: 0,
          duration: 0.75,
          delay: (index % 4) * 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: card,
            start: "top 88%",
            once: true,
          },
        });
      });
    }, pageRootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={pageRootRef} className="min-h-screen bg-[#F8F4EB] text-[#302D29]">
      <Navbar />

      <main>
        {/* 1. CINEMATIC WALNUT WARDROBE HERO REVEAL */}
        <WardrobeHero />

        {/* RESERVED 450PX AD SPACE (add promotional ad images here later) */}
        <section
          id="ad-space"
          aria-label="Promotional banner space"
          className="h-[450px] w-full bg-[#FAF7F2]"
        />

        {/* INTERACTIVE SHOWROOM RACK — COLLECTIONS */}
        <CollectionsSection />

        {/* 2. NEW ARRIVALS */}
        <CollectionSection
          id="new-arrivals"
          eyebrow="Just Unveiled"
          title="New Arrivals"
          description="Fresh from our master looms—luminous silk organzas, hand-embroidered Chanderi kurtis, and molten tissue drapes crafted for modern celebrations."
          products={newArrivals}
          tone="sand"
        />

        {/* 3. ABOUT RAJ K COLLECTION */}
        <section
          id="about"
          className="scroll-mt-20 border-y border-[#22211E]/10 bg-[#FAF7F2] py-16 sm:py-24"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 sm:px-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[6px] border border-[#22211E]/10 shadow-lg">
                <img
                  src="/images/about-atelier.jpg"
                  alt="Master weaver crafting crimson and gold silk in the Raj K Collection atelier"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="flex items-center gap-3">
                <span className="h-[1px] w-6 bg-[#9A5337]/60" />
                <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#8E6D5B]">
                  Our Ajmer Heritage
                </p>
              </div>
              <h2 className="font-serif-display mt-2.5 text-3xl font-normal text-[#22211E] sm:text-5xl">
                About Raj K Collection
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-[#6B665E] sm:text-base">
                Rooted in Ajmer, Rajasthan, Raj K Collection collaborates directly with master karigars across Varanasi, Kanchipuram, Chanderi, and Lucknow to preserve India&apos;s living textile arts.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#6B665E] sm:text-base">
                Every saree, kurti, and Anarkali begins as pure mulberry yarn and tested zari, shaped on heritage handlooms and tailored in our boutique atelier for effortless everyday rituals and grand celebrations.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-[4px] border border-[#22211E]/10 bg-[#F1EFE7] p-5">
                  <Award className="h-5 w-5 text-[#9A5337]" />
                  <h3 className="font-serif-display mt-2.5 text-xl font-normal text-[#22211E]">
                    Silk Mark Authenticated
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665E]">
                    100% pure mulberry silk, chanderi, and certified handloom weaves.
                  </p>
                </div>
                <div className="rounded-[4px] border border-[#22211E]/10 bg-[#F1EFE7] p-5">
                  <Sparkles className="h-5 w-5 text-[#9A5337]" />
                  <h3 className="font-serif-display mt-2.5 text-xl font-normal text-[#22211E]">
                    Bespoke Blouse &amp; Fit
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665E]">
                    Complimentary made-to-measure tailoring from our Ajmer salon.
                  </p>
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
              <h2 className="font-serif-display mt-2 text-3xl font-normal text-[#22211E] sm:text-5xl">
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
        className="scroll-mt-20 border-t border-[#22211E]/15 bg-[#22211E] text-[#FAF7F2]"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-16 sm:px-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-serif-display text-2xl font-normal tracking-[-0.015em] text-[#FAF7F2]">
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
                <span>Station Road &amp; Vaishali Nagar Flagship, Ajmer, Rajasthan</span>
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
      <CartDrawer />
    </div>
  );
}
