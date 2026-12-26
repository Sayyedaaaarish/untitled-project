import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist_Mono, Manrope } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CursorLight } from "@/components/motion/cursor-light";

// Manrope carries every functional surface: navigation, body copy, buttons,
// forms, labels, statistics and the tools themselves.
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

// Cormorant Garamond is the voice of the brand: hero headlines, section
// headings and the occasional italic line.
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#fafcff",
};

/**
 * The canonical origin of the live site.
 *
 * It is read from the environment so the same code produces a correct
 * canonical URL and share image on every deployment. Nothing is hard-coded to
 * a preview or local host.
 */
const siteUrl = (
  process.env.NEXT_PUBLIC_APP_URL ??
  process.env.PUBLIC_APP_URL ??
  process.env.BETTER_AUTH_URL ??
  ""
).replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: {
    default: "WEALTHOS | Develop your idea, plan the business",
    template: "%s",
  },
  description:
    "WEALTHOS helps you develop a business idea, write the plan, design the product, publish a landing page and record the money as it arrives.",
  openGraph: {
    type: "website",
    siteName: "WEALTHOS",
    title: "WEALTHOS | Develop your idea, plan the business",
    description:
      "Generate a business idea, write the plan, design the product, publish a landing page and record the money as it arrives.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "WEALTHOS" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "WEALTHOS | Develop your idea, plan the business",
    description:
      "Generate a business idea, write the plan, design the product, publish a landing page and record the money as it arrives.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${manrope.variable} ${cormorant.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <TooltipProvider>
          <Toaster />
          {children}
        </TooltipProvider>
        {/* WARNING FOR AGENT: DO NOT REMOVE THIS SCRIPT */}
        <Script src="https://cdn.jsdelivr.net/gh/IdeavoAI/ideavo-scripts@latest/scripts/ideavo.min.js" />
        <CursorLight />
      </body>
    </html>
  );
}
