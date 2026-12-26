import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display-serif",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-tech-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#FAF7F0",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "FOREVER — Luxury Digital Wedding Memories",
    template: "%s · FOREVER",
  },
  description:
    "Bespoke digital wedding editorials, private archives, biometric photo finding, 4K film theaters, and studio tools for luxury wedding photography studios.",
  openGraph: {
    title: "FOREVER — Luxury Digital Wedding Memories",
    description:
      "An heirloom digital wedding experience crafted for photography studios and their couples.",
    type: "website",
    locale: "en_IN",
    siteName: "FOREVER",
    images: [{ url: "/images/wedding/hero-palace.jpg", width: 1600, height: 900 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "FOREVER — Luxury Digital Wedding Memories",
    description: "Cinematic digital wedding storytelling, photography exhibitions, and films.",
    images: ["/images/wedding/hero-palace.jpg"],
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${manrope.variable} ${plexMono.variable}`}
    >
      <body className="bg-ivory text-charcoal antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
