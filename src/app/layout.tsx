import type { Metadata } from "next";
import { Marcellus, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const marcellus = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-atelier",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Raj K Collection | Ajmer, Rajasthan — Where Tradition Meets Elegance",
  description:
    "Sarees, kurtis and suits for everyday rituals and days worth dressing up for. Handcrafted in Ajmer, Rajasthan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable} ${marcellus.variable}`}>
      {supabaseOrigin ? (
        <head>
          <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" />
          <link rel="dns-prefetch" href={supabaseOrigin} />
        </head>
      ) : null}
      <body className="antialiased selection:bg-[#9A5337]/20 selection:text-[#22211E]">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
