import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display-serif",
  display: "swap",
});

const dmSans = DM_Sans({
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
  themeColor: "#FAF7F2",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "ForEverMemory — Luxury Digital Wedding Memories",
    template: "%s · ForEverMemory",
  },
  description:
    "Editorial digital wedding stories, private photography archives, cinematic film rooms, and calm studio tools crafted for luxury wedding studios.",
  openGraph: {
    title: "ForEverMemory — Luxury Digital Wedding Memories",
    description:
      "An heirloom digital wedding experience crafted for photography studios and their couples.",
    type: "website",
    locale: "en_IN",
    siteName: "ForEverMemory",
    images: [{ url: "/images/wedding/hero-palace.jpg", width: 1600, height: 900 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ForEverMemory — Luxury Digital Wedding Memories",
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
      className={`${cormorant.variable} ${dmSans.variable} ${plexMono.variable}`}
    >
      <body className="bg-ivory text-charcoal antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
