"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase-browser";

type SiteVisit = {
  id: string;
  userId: string;
  email: string;
  pagePath: string;
  visitedAt: string;
};

function formatVisitedAt(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function VisitorsPage() {
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [visitorCount, setVisitorCount] = useState(0);
  const [status, setStatus] = useState("Loading signed-in visitor activity...");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadVisits() {
      try {
        const supabase = createSupabaseBrowser();
        if (!supabase) throw new Error("Supabase authentication is not configured.");

        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw new Error(`Unable to verify your sign-in: ${sessionError.message}`);
        if (!sessionData.session) {
          window.location.replace(`/login?next=${encodeURIComponent("/admin/visitors")}`);
          return;
        }

        const response = await fetch("/api/admin/visitors", {
          cache: "no-store",
          headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
        });
        const result: { visits?: SiteVisit[]; visitorCount?: number; error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load visitor activity.");
        if (!active) return;

        const loadedVisits = result.visits ?? [];
        setVisits(loadedVisits);
        setVisitorCount(result.visitorCount ?? 0);
        setStatus(loadedVisits.length ? "" : "No signed-in visitor activity has been recorded yet.");
      } catch (error) {
        if (active) setStatus(error instanceof Error ? error.message : "Unable to load visitor activity.");
      }
    }

    void loadVisits();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Analytics</p>
          <h1 className="mt-2 text-3xl font-bold">Site Visitors</h1>
          <p className="mt-2 text-sm text-slate-500">Signed-in accounts seen in the latest 500 page visits: {visitorCount}</p>
        </div>
        <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold">
          Refresh
        </button>
      </div>

      <p className="mt-5 text-sm text-slate-500">Only signed-in accounts are recorded. Anonymous browsing, IP addresses, and device identifiers are not collected. Tracking begins after the Site Visitors migration is installed.</p>
      {status && <p role={visits.length ? "status" : status.startsWith("No signed-in") ? "status" : "alert"} className="mt-5 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">{status}</p>}

      {visits.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Signed-in user</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Page visited</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Visit time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visits.map((visit) => (
                  <tr key={visit.id}>
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">{visit.email}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">{visit.pagePath}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatVisitedAt(visit.visitedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
