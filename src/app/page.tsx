import React from "react";
import { Homepage } from "@/components/storefront/Homepage";
import { getStorefrontHomepageData } from "@/lib/storefront/queries";

export const revalidate = 60;

export default async function HomePage() {
  const initialData = await getStorefrontHomepageData();
  return <Homepage initialData={initialData} />;
}
