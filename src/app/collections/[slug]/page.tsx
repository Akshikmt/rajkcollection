import React from "react";
import type { Metadata } from "next";
import { CollectionCatalogView } from "@/components/collections/CollectionCatalogView";
import {
  getAllCollectionSlugs,
  getStorefrontCollectionData,
} from "@/lib/storefront/queries";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getAllCollectionSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { meta } = await getStorefrontCollectionData(slug);
  return {
    title: `${meta.title} | Raj K Collection`,
    description: meta.description,
  };
}

export default async function CollectionSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { meta, products } = await getStorefrontCollectionData(slug);

  return <CollectionCatalogView meta={meta} products={products} />;
}
