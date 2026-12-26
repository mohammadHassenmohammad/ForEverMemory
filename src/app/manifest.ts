import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FOREVER — Digital Wedding Memories",
    short_name: "FOREVER",
    description: "Cinematic luxury digital wedding memories, galleries, and films.",
    start_url: "/arjun-weds-priya",
    display: "standalone",
    background_color: "#FAF7F0",
    theme_color: "#211D1A",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}

