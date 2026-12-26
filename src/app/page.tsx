import { getAllStudios, getAllWeddings, sanitizeWeddingForPublic } from "@/lib/store";
import PlatformLanding from "@/components/platform/PlatformLanding";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [studios, weddings] = await Promise.all([
    getAllStudios(),
    getAllWeddings(false),
  ]);

  return (
    <PlatformLanding
      studios={studios}
      weddings={weddings
        .filter((w) => w.privacyMode !== "private")
        .map(sanitizeWeddingForPublic)}
    />
  );
}

