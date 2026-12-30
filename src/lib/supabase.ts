import "server-only";
import { createClient } from "@supabase/supabase-js";

function getSupabaseUrl() {
  // Dynamic lookup reads Functions scope at request time. The direct references
  // are the fallback for values available during the Next.js build.
  const env = process.env;
  return env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
}

export function getSupabasePublicConfig() {
  const env = process.env;
  const url = getSupabaseUrl();
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return url && key ? { url, key } : null;
}

export function createSupabasePublicServer() {
  const config = getSupabasePublicConfig();
  if (!config) return null;
  return createClient(config.url, config.key, { auth: { persistSession: false } });
}

export function createSupabaseServer() {
  const url = getSupabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
