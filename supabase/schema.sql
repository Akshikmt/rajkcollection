-- ============================================================================
-- RAJ K COLLECTION — Supabase Database Schema, Indexes, RLS & Storage Policies
-- Run this once in Supabase Dashboard -> SQL Editor (idempotent / safe to re-run)
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Administrator allowlist (maps auth.users -> admin access)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_read_self" on public.admin_users;
create policy "admin_users_read_self"
  on public.admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Collections / Categories
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  banner_title text not null,
  description text not null default '',
  banner_image text not null default '',
  subcategories text[] not null default '{}',
  display_order integer not null default 0,
  is_active boolean not null default true,
  show_as_lifestyle_card boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists collections_active_order_idx
  on public.collections (is_active, display_order);

alter table public.collections enable row level security;

drop policy if exists "collections_public_read" on public.collections;
drop policy if exists "collections_anon_read" on public.collections;
create policy "collections_anon_read"
  on public.collections
  for select
  to anon
  using (is_active = true);

drop policy if exists "collections_auth_read" on public.collections;
create policy "collections_auth_read"
  on public.collections
  for select
  to authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.admin_users a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "collections_admin_insert" on public.collections;
create policy "collections_admin_insert"
  on public.collections
  for insert
  to authenticated
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "collections_admin_update" on public.collections;
create policy "collections_admin_update"
  on public.collections
  for update
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "collections_admin_delete" on public.collections;
create policy "collections_admin_delete"
  on public.collections
  for delete
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

-- 3. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  subtitle text not null default '',
  description text not null default '',
  price integer not null check (price >= 0),
  discounted_price integer null check (discounted_price is null or discounted_price >= 0),
  collection_slug text not null,
  category text not null,
  subcategory text not null default '',
  product_type text not null default '',
  sizes text[] not null default '{}',
  colors jsonb not null default '[]'::jsonb,
  primary_color_name text not null default '',
  primary_color_hex text not null default '#22211E',
  accent_hex text not null default '#9A5337',
  fabric text not null default '',
  craft text not null default '',
  occasion text not null default 'Everyday',
  pattern text not null default '',
  style_tag text not null default '',
  sleeve_length text not null default 'N/A',
  badge text null,
  is_new_arrival boolean not null default false,
  is_featured boolean not null default false,
  show_on_rack boolean not null default false,
  rack_label text null,
  rack_size text not null default 'full' check (rack_size in ('full', 'medium', 'short')),
  rack_order integer not null default 100,
  status text not null default 'published' check (status in ('draft', 'published')),
  care_instructions text[] not null default '{}',
  rating numeric(3,1) not null default 4.8,
  review_count integer not null default 12,
  primary_image_url text not null default '',
  storage_folder text not null default '',
  is_transparent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_status_collection_idx
  on public.products (status, collection_slug, created_at desc);

create index if not exists products_status_new_arrival_idx
  on public.products (status, is_new_arrival, created_at desc);

create index if not exists products_status_rack_idx
  on public.products (status, show_on_rack, rack_order);

alter table public.products enable row level security;

drop policy if exists "products_public_read" on public.products;
drop policy if exists "products_anon_read" on public.products;
create policy "products_anon_read"
  on public.products
  for select
  to anon
  using (status = 'published');

drop policy if exists "products_auth_read" on public.products;
create policy "products_auth_read"
  on public.products
  for select
  to authenticated
  using (
    status = 'published'
    or exists (
      select 1 from public.admin_users a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products
  for insert
  to authenticated
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products
  for update
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products
  for delete
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

-- 4. Product Images (supports single or multiple images per product & safe ref counting)
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  storage_path text not null,
  alt_text text not null default '',
  is_primary boolean not null default false,
  is_transparent boolean not null default false,
  sort_order integer not null default 0,
  file_size_bytes integer null,
  mime_type text not null default 'image/avif',
  created_at timestamptz not null default now()
);

create index if not exists product_images_product_idx
  on public.product_images (product_id, sort_order);

create index if not exists product_images_storage_path_idx
  on public.product_images (storage_path);

alter table public.product_images enable row level security;

drop policy if exists "product_images_public_read" on public.product_images;
drop policy if exists "product_images_anon_read" on public.product_images;
create policy "product_images_anon_read"
  on public.product_images
  for select
  to anon
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'published'
    )
  );

drop policy if exists "product_images_auth_read" on public.product_images;
create policy "product_images_auth_read"
  on public.product_images
  for select
  to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'published'
    )
    or exists (
      select 1 from public.admin_users a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "product_images_admin_insert" on public.product_images;
create policy "product_images_admin_insert"
  on public.product_images
  for insert
  to authenticated
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "product_images_admin_update" on public.product_images;
create policy "product_images_admin_update"
  on public.product_images
  for update
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "product_images_admin_delete" on public.product_images;
create policy "product_images_admin_delete"
  on public.product_images
  for delete
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

-- 5. Promotional Banners & Site Visual Assets
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  placement text not null default 'promo_carousel' check (
    placement in ('promo_carousel', 'hero_background', 'hero_wardrobe', 'about_section')
  ),
  image_url text not null,
  storage_path text not null,
  alt_text text not null default '',
  link_href text null,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists banners_placement_active_idx
  on public.banners (placement, is_active, display_order);

alter table public.banners enable row level security;

drop policy if exists "banners_public_read" on public.banners;
drop policy if exists "banners_anon_read" on public.banners;
create policy "banners_anon_read"
  on public.banners
  for select
  to anon
  using (is_active = true);

drop policy if exists "banners_auth_read" on public.banners;
create policy "banners_auth_read"
  on public.banners
  for select
  to authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.admin_users a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "banners_admin_insert" on public.banners;
create policy "banners_admin_insert"
  on public.banners
  for insert
  to authenticated
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "banners_admin_update" on public.banners;
create policy "banners_admin_update"
  on public.banners
  for update
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "banners_admin_delete" on public.banners;
create policy "banners_admin_delete"
  on public.banners
  for delete
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

-- 6. Media Assets Registry (central index of uploaded storage objects)
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'rajk-media',
  storage_path text not null unique,
  public_url text not null,
  folder text not null,
  file_name text not null,
  mime_type text not null default 'image/avif',
  file_size_bytes integer null,
  is_transparent boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists media_assets_folder_idx
  on public.media_assets (folder, created_at desc);

alter table public.media_assets enable row level security;

drop policy if exists "media_assets_public_read" on public.media_assets;
create policy "media_assets_public_read"
  on public.media_assets
  for select
  to anon, authenticated
  using (true);

drop policy if exists "media_assets_admin_insert" on public.media_assets;
create policy "media_assets_admin_insert"
  on public.media_assets
  for insert
  to authenticated
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "media_assets_admin_update" on public.media_assets;
create policy "media_assets_admin_update"
  on public.media_assets
  for update
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "media_assets_admin_delete" on public.media_assets;
create policy "media_assets_admin_delete"
  on public.media_assets
  for delete
  to authenticated
  using (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

-- 7. Explicit API role grants (including service_role for server-side Admin APIs & seeding)
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on all tables in schema public to postgres, service_role;
grant all on all sequences in schema public to postgres, service_role;
grant select on public.collections, public.products, public.product_images, public.banners, public.media_assets to anon, authenticated;
grant insert, update, delete on public.collections, public.products, public.product_images, public.banners, public.media_assets to authenticated;
grant select on public.admin_users to authenticated;

-- 8. Storage Bucket & Policies (rajk-media)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rajk-media',
  'rajk-media',
  true,
  5242880,
  array['image/avif', 'image/webp', 'image/png', 'image/jpeg']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/avif', 'image/webp', 'image/png', 'image/jpeg'];

drop policy if exists "rajk_media_public_select" on storage.objects;
create policy "rajk_media_public_select"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'rajk-media');

drop policy if exists "rajk_media_admin_insert" on storage.objects;
create policy "rajk_media_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'rajk-media'
    and exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "rajk_media_admin_update" on storage.objects;
create policy "rajk_media_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'rajk-media'
    and exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'rajk-media'
    and exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "rajk_media_admin_delete" on storage.objects;
create policy "rajk_media_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'rajk-media'
    and exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );
