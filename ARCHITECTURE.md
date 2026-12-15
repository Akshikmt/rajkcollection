# Raj K Collection — 3D Cinematic E-Commerce Architecture & Plan

## 1. Requirements Analysis
- **Brand**: **Raj K Collection** — *"Where Tradition Meets Elegance"*, luxury Indian ethnic fashion digital flagship.
- **Tech Stack**: Next.js (App Router), React, TypeScript, Tailwind CSS, Three.js, React Three Fiber (`@react-three/fiber`), React Three Drei (`@react-three/drei`), GSAP (`gsap`), and Blender-authored/compatible `.glb` 3D assets (`blender/` scripts + optimized binary `.glb` meshes in `public/models/`).
- **Aesthetic**: Warm champagne (`#FBF7F0`), ivory (`#F5EFE6`), antique gold (`#C8A253`), brushed brass (`#D4AF37`), deep rosewood (`#2A1810`), royal maroon (`#5C1A24`), emerald silk (`#144236`), and midnight indigo (`#1A2238`).
- **Performance & Accessibility**:
  - Auto-starts on asset readiness (~10.5s total duration, zero clicks/scrolls required).
  - Non-blocking shopping cart & navigation state.
  - Skip Intro button + `prefers-reduced-motion` immediate bypass.
  - Device capability / WebGL fallback to a high-resolution campaign hero image.
  - Lazy-loaded 3D scene (`next/dynamic` with `ssr: false`) and compressed `.glb` meshes + PBR textures.

---

## 2. 3D Scene & GSAP Animation Sequence (10.5s Master Timeline)

| Scene | Time | Visual & Spatial Choreography |
|---|---|---|
| **Scene 1: Magical Opening** | `0.0s – 2.5s` | Champagne-ivory studio atmosphere with warm volumetric golden directional & rim lighting, soft floor contact shadows, and 280 slowly drifting golden dust motes. A multi-ring concentric circular portal (`MagicalPortal`) scales in at `[0, 1.55, -2.2]` with custom GLSL shader energy ripples, gold filigree halo rings, and volumetric light rays (`god-rays`). |
| **Scene 2: Realistic Clothing Emergence** | `2.0s – 5.8s` | Five sculpted 3D ethnic garments (`silk-saree`, `designer-saree`, `embroidered-kurti`, `anarkali-suit`, `bridal-ethnic`) emerge sequentially (staggered by `0.55s`) from the portal's depth (`z: -2.2 → 0.55`), rising along smooth cubic-bezier arcs with gentle Y-axis presentation rotation (`±0.25 rad`) and silk-weighted vertex wave motion. |
| **Scene 3: Brand Name Reveal** | `4.8s – 7.4s` | Portal dims softly into an ambient halo as **RAJ K COLLECTION** reveals letter-by-letter in high-contrast editorial serif typography (`Cormorant Garamond` / `Cinzel`), accompanied by a sweeping diagonal golden light shimmer, orbiting sparkle motes, and the tagline *"Where Tradition Meets Elegance"*. |
| **Scene 4: Hanger Stand Reveal** | `6.8s – 9.2s` | The luxury boutique `HangerStand` (brushed champagne-gold arch, dark rosewood plinth, 5 sculpted wooden/brass hangers) fades & rises into place at `[0, -0.05, 0]`. Simultaneously, each floating garment smoothly flies toward its dedicated hanger anchor (`hangerAnchor[i]`), aligns its shoulder/drape collar with the hanger hook, transitions from floating rotation to gravity-pinned pendulum sway, and settles like a curated luxury showroom display. |
| **Scene 5: Transition to Homepage** | `9.2s – 10.8s` | Camera eases slightly back and settles while the `Raj K Collection` header branding locks smoothly into the top campaign frame. The 3D boutique backdrop gently cross-dissolves/lifts to reveal the live e-commerce `Homepage` mounted underneath (no route navigation, zero layout jump). |

---

## 3. Project Architecture

```text
src/
├── animations/
│   └── cinematicTimeline.ts     # Pure GSAP timeline builder & camera/garment/portal choreography
├── context/
│   └── CartContext.tsx          # Non-blocking shopping cart, wishlist & active product modal state
├── data/
│   └── products.ts              # Curated Raj K Collection catalog (Sarees, Kurtis, Anarkalis, Testimonials)
├── types/
│   └── index.ts                 # TypeScript interfaces for products, cart items, animation refs, scene state
├── components/
│   ├── intro/
│   │   ├── CinematicIntro.tsx   # Orchestrates intro lifecycle, Skip button, reduced-motion & WebGL fallback
│   │   ├── FashionScene.tsx     # R3F <Canvas>, studio HDR/lighting, camera rig, shadows, post-glow
│   │   ├── MagicalPortal.tsx    # Custom GLSL shader portal, light rays, concentric rings & golden dust
│   │   ├── FloatingGarments.tsx # Loads 5 GLB garments, drives emergence & vertex-pinned cloth wave
│   │   ├── HangerStand.tsx      # Loads GLB boutique stand + 5 precision hanger anchors & contact shadows
│   │   └── BrandReveal.tsx      # 3D/DOM coordinated serif reveal, gold light sweep, sparkle particles
│   └── storefront/
│       ├── Homepage.tsx         # Full storefront mounted underneath intro (all 9 required sections)
│       ├── Navbar.tsx           # Sticky luxury navbar with logo, category links, search & cart badge
│       ├── CollectionSection.tsx# Reusable editorial grid/carousel section for collections
│       ├── ProductCard.tsx      # Hover zoom, fabric badge, quick-view & add-to-cart card
│       ├── ProductDetails.tsx   # Modal/drawer with fabric specs, size selector, care guide & add-to-cart
│       └── CartDrawer.tsx       # Non-blocking slide-over shopping bag with quantity & checkout summary
├── app/
│   ├── layout.tsx               # Google Fonts (Cormorant Garamond, Plus Jakarta Sans), metadata, CartProvider
│   ├── page.tsx                 # Renders Homepage underneath + lazy-loaded CinematicIntro overlay
│   └── globals.css              # Champagne/ivory/gold design tokens & editorial utilities
blender/
└── generate_assets.py           # Blender bpy script + standalone GLB builder for all 6 3D assets
public/
├── models/                      # Optimized binary GLB models (hanger-stand + 5 garments)
├── textures/                    # Seamless PBR albedo, normal, roughness & metallic zari maps
└── images/                      # Photorealistic campaign & ethnic fashion product photography
```

---

## 4. Blender 3D Assets Required
1. `hanger-stand.glb` — Boutique arch garment rack with brushed gold frame, rosewood marble-inlaid base, brass end-caps, and 5 evenly spaced contoured wooden hangers (`x = -1.6, -0.8, 0.0, 0.8, 1.6`, hook top `y = 1.88`).
2. `silk-saree.glb` — Banarasi crimson & gold zari saree folded neatly over a hanger crossbar with cascading pleated pallu folds, sculpted hem, and UV-mapped zari border.
3. `designer-saree.glb` — Champagne-blush organza/georgette designer saree with diagonal ruffled drape, sheer sheen material, and scalloped gold-thread border.
4. `embroidered-kurti.glb` — Emerald & antique-gold chanderi silk kurti on a contoured shoulder silhouette with natural sleeve drape, side slits, and raised yoke embroidery relief.
5. `anarkali-suit.glb` — Royal ivory & gold floor-length 16-kali flared Anarkali gown with fitted bodice, draped dupatta across shoulder, and heavy gota-patti border.
6. `bridal-ethnic.glb` — Midnight-indigo & gold velvet/silk ethnic ensemble with pleated lehenga skirt drape and layered brocade dupatta.

---

## 5. Garment-to-Hanger Attachment Mechanism
- Each garment mesh is authored with its **local origin `[0, 0, 0]` located exactly at its shoulder-hanger contact point** (where the wooden hanger bar supports the fabric collar/fold).
- Each garment vertex carries a normalized vertical pin weight (`pinWeight` derived from vertex height `y` relative to `y = 0`):
  - At `y ≈ 0` (top shoulder/fold): `pinWeight = 0.0` (rigidly locked to the hanger hook/bar — zero drift).
  - Downward toward the hem (`y < 0`): `pinWeight` smoothly ramps from `0 → 1` (`smoothstep`).
- During **Scene 2–3**, GSAP animates each garment's `position`, `rotation`, and `floatAmplitude` along a graceful emergence path.
- During **Scene 4**, GSAP interpolates each garment's world position directly to `HANGER_ANCHORS[i]` (`[x_i, 1.80, 0.0]`), lerps rotation cleanly to `[0, 0, 0]`, and switches the vertex shader/displacement from *floating billow* to *pendulum-pinned gentle sway* (`x/z` wave amplitude × `pinWeight`), creating realistic gravity-driven hang without floating gaps or interpenetration.

---

## 6. Transition from Cinematic Intro to Shopping Homepage
- `Homepage` is rendered in the DOM from initial load beneath `CinematicIntro` (`position: fixed; inset: 0; z-index: 50`) so product data, imagery, and shopping state are immediately interactive.
- At `t = 9.2s` (Scene 5), the camera gently pushes forward while the intro overlay fades its background opacity (`1 → 0`) and lifts cleanly with `pointer-events: none`, seamlessly revealing the **Main Fashion Campaign** hero of the storefront while keeping the **Raj K Collection** visual identity continuous across the cut.
- Once complete (or skipped / reduced-motion), `CinematicIntro` unmounts its WebGL context to free 100% of GPU resources for smooth storefront browsing.
