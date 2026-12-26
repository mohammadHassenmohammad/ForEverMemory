import { getStudioSession } from "@/lib/auth";
import { readDatabase } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import StudioDashboardClient from "@/components/studio/StudioDashboardClient";

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const session = await getStudioSession();
  const db = await readDatabase();

  return (
    <StudioDashboardClient
      initialSession={session}
      initialStudios={db.studios}
      initialWeddings={db.weddings}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}

