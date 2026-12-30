import { createSupabaseBrowser } from "@/lib/supabase-browser";

export async function adminRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const supabase = createSupabaseBrowser();
  const session = supabase && (await supabase.auth.getSession()).data.session;
  if (!session) throw new Error("Your session has expired. Sign in again.");

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${session.access_token}`);
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch(url, { ...options, cache: "no-store", headers });
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw new Error(result?.error || "The request could not be completed.");
  }
  return result as T;
}
