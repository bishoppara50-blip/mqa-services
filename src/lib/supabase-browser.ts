import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowser() {
  if (typeof window === "undefined") return null;

  // Supabase Auth requests go through the same-origin /auth/v1 route.
  // The SDK requires a key argument. The route supplies the real publishable key.
  return createBrowserClient(window.location.origin, "parish-auth", {
    cookieOptions: { name: "parish-auth-session" },
  });
}
