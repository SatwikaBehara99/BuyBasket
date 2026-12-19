import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { Providers } from "./providers";

const geist = Geist({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://buybasket.vercel.app"),
  title: {
    default: "BuyBasket",
    template: "%s | BuyBasket",
  },
  description:
    "BuyBasket is a modern full-stack e-commerce platform offering groceries, fashion, electronics, home essentials and more.",
  keywords: [
    "BuyBasket",
    "Online Shopping",
    "Groceries",
    "Electronics",
    "Fashion",
    "Ecommerce",
    "India",
  ],
  authors: [{ name: "BuyBasket Team" }],
  creator: "BuyBasket",
  openGraph: {
    title: "BuyBasket",
    description: "Everything You Need in One Basket.",
    type: "website",
    locale: "en_IN",
    siteName: "BuyBasket",
  },
  twitter: {
    card: "summary_large_image",
    title: "BuyBasket",
    description: "Everything You Need in One Basket.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#2563eb" />
      </head>
      <body
        className={`${geist.className} bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen flex flex-col`}
      >
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
