import type { MetadataRoute } from "next";
import { getAllWeddings } from "@/lib/store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const weddings = await getAllWeddings(false);

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...weddings
      .filter((w) => w.privacyMode === "public")
      .map((w) => ({
        url: `${baseUrl}/${w.slug}`,
        lastModified: new Date(w.updatedAt),
        changeFrequency: "weekly" as const,
        priority: 0.9,
      })),
  ];
}

