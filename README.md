# Raj K Collection

Official e-commerce storefront and administrator console for **Raj K Collection** (Ajmer, Rajasthan) — showcasing kurtis, suits, sarees, blouses, corsets, night gowns, cardigans, innerwear essentials, socks, and beauty accessories.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling & Animation:** Tailwind CSS, GSAP, Lucide Icons
- **Backend & Media:** Supabase (PostgreSQL, Row Level Security, Storage bucket `rajk-media`, Email/Password Admin Auth)
- **Deployment:** Vercel

## Key Features

- **Cinematic Wardrobe Hero & Carousel:** Animated hero reveal, auto-advancing promotional banner slider, and interactive showroom hanging rack.
- **Filterable Collections & Budget Tiers:** Dedicated category pages (`/collections/[slug]`) plus curated price-tier routes (`/collections/under-500`, `/collections/under-1000`, `/collections/under-1500`) with size, color, fabric, occasion, pattern, style, sleeve length, search, and sort filters.
- **Floating WhatsApp Order Widget:** Draggable storefront launcher opening an order confirmation modal wired to WhatsApp.
- **Protected Admin Portal (`/admin`):** Role-verified Supabase authentication with product CRUD, live image upload/optimization to Supabase Storage, collection management, banner management, and media library controls.

## Environment Variables

Configure the following environment variables in `.env.local` (for local development) and in Vercel **Project Settings → Environment Variables** (for deployment):

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

> Keep `SUPABASE_SERVICE_ROLE_KEY` strictly server-side; never expose it with a `NEXT_PUBLIC_` prefix.

## Database & Storage Setup

1. Run the schema in [`supabase/schema.sql`](./supabase/schema.sql) inside your Supabase SQL Editor to create tables, indexes, and RLS policies.
2. Create a public Supabase Storage bucket named `rajk-media`.
3. Create an administrator user in **Supabase Authentication** with `app_metadata.role = "admin"` and disable public signups.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the storefront and `http://localhost:3000/admin` for the admin dashboard.

## Production Build

```bash
npx tsc --noEmit
npm run build
npm start
```
