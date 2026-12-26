import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

/** Browser-safe Supabase client (null when running in local demo mode). */
export function getSupabaseBrowserClient() {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
}

/** Server-only elevated Supabase client for trusted route handlers. */
export function getSupabaseAdminClient() {
  if (!supabaseUrl || !supabaseServiceKey) return null;
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type StorageProvider = "local" | "r2" | "cloudinary" | "supabase";

export function getActiveStorageProvider(): StorageProvider {
  const raw = (process.env.STORAGE_PROVIDER || "local").toLowerCase();
  if (raw === "r2" || raw === "cloudinary" || raw === "supabase") return raw;
  return "local";
}

export function getActiveVideoProvider(): "local" | "r2" | "mux" {
  const raw = (process.env.VIDEO_PROVIDER || "local").toLowerCase();
  if (raw === "r2" || raw === "mux") return raw;
  return "local";
}

