import { getStudioSession } from "@/lib/auth";
import { readDatabase } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import StudioDashboardClient from "@/components/studio/StudioDashboardClient";

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const session = await getStudioSession();
  const db = await readDatabase();

  // Only serialize wedding records (including private/unapproved data) when authenticated
  const safeStudios = session
    ? db.studios
    : db.studios.map((s) => ({
        ...s,
        email: "",
      }));

  return (
    <StudioDashboardClient
      initialSession={session}
      initialStudios={safeStudios}
      initialWeddings={session ? db.weddings : []}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}
