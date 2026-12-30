"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { createSupabaseBrowser } from "@/lib/supabase-browser";

export default function SiteVisitTracker() {
  const pathname = usePathname();
  const lastRecordedPath = useRef("");

  useEffect(() => {
    if (!pathname || lastRecordedPath.current === pathname) return;
    lastRecordedPath.current = pathname;

    async function recordVisit() {
      const supabase = createSupabaseBrowser();
      if (!supabase) return;

      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error("Unable to check signed-in visitor session", error.message);
        return;
      }
      if (!data.session) return;

      const response = await fetch("/api/site-visits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({ pagePath: pathname }),
      });

      if (!response.ok) {
        const result: { error?: string } = await response.json();
        console.error("Unable to record signed-in site visit", result.error ?? response.statusText);
      }
    }

    void recordVisit().catch((error: unknown) => {
      console.error("Unable to record signed-in site visit", error);
    });
  }, [pathname]);

  return null;
}
