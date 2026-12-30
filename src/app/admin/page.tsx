"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Users, CalendarCheck, Megaphone, BookOpen, MessageSquare } from "lucide-react";
import { getLocalDateInputValue } from "@/lib/dates";
import { createSupabaseBrowser } from "@/lib/supabase-browser";
import HeroSloganEditor from "./HeroSloganEditor";

type DashboardStatistics = {
  scheduledMasses: number;
  todaysMasses: number;
  registeredPriests: number;
  upcomingEvents: number;
  publishedAnnouncements: number;
  publishedReadings: number;
  pendingMessages: number;
};

type DashboardData = {
  statistics: DashboardStatistics;
  monthlyMasses: { label: string; count: number }[];
  recentActivity: {
    id: string;
    action: string;
    entity: string;
    entityId: string | null;
    createdAt: string;
  }[];
};

const cards = [
  ["Scheduled Masses", "scheduledMasses", CalendarDays],
  ["Today's Masses", "todaysMasses", CalendarCheck],
  ["Registered Priests", "registeredPriests", Users],
  ["Upcoming Events", "upcomingEvents", CalendarDays],
  ["Published Announcements", "publishedAnnouncements", Megaphone],
  ["Published Readings", "publishedReadings", BookOpen],
  ["Pending Messages", "pendingMessages", MessageSquare],
] as const;

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [status, setStatus] = useState("Loading dashboard data...");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const supabase = createSupabaseBrowser();
        if (!supabase) throw new Error("Supabase authentication is not configured.");

        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw new Error(`Unable to verify your sign-in: ${sessionError.message}`);
        if (!sessionData.session) {
          window.location.replace(`/login?next=${encodeURIComponent("/admin")}`);
          return;
        }

        const response = await fetch(`/api/admin/dashboard?date=${getLocalDateInputValue()}`, {
          cache: "no-store",
          headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
        });
        const result: DashboardData & { error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load dashboard data.");
        if (!active) return;
        setDashboard(result);
        setStatus("");
      } catch (error) {
        if (!active) return;
        setDashboard(null);
        setStatus(error instanceof Error ? error.message : "Unable to load dashboard data.");
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const maximumMonthlyMasses = dashboard
    ? Math.max(1, ...dashboard.monthlyMasses.map((month) => month.count))
    : 1;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold">Good morning</h1>
        </div>
        <p className="text-sm text-slate-500">Live totals from your parish database</p>
      </div>

      <HeroSloganEditor />

      {status && (
        <div className={`mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border p-4 text-sm ${dashboard ? "border-slate-200 bg-white text-slate-600" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
          <p role={dashboard ? "status" : "alert"}>{status}</p>
          {!dashboard && <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="rounded-md border border-current px-3 py-1.5 font-semibold">Try again</button>}
        </div>
      )}

      {dashboard && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(([label, key, Icon]) => (
              <div key={key} className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex justify-between gap-3">
                  <span className="text-sm font-medium text-slate-500">{label}</span>
                  <Icon size={19} className="shrink-0 text-[#b09150]" />
                </div>
                <strong className="mt-4 block text-3xl">{dashboard.statistics[key]}</strong>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-bold">Monthly Mass Celebrations</h2>
              <div className="mt-6">
                {dashboard.monthlyMasses.every((month) => month.count === 0) ? (
                  <p className="grid h-52 place-items-center rounded-md bg-slate-50 text-sm text-slate-500">No published Masses in the last six months.</p>
                ) : (
                  <div className="grid h-52 grid-cols-6 items-end gap-3 rounded-md bg-slate-50 px-4 pb-4 pt-6">
                    {dashboard.monthlyMasses.map((month) => (
                      <div key={month.label} className="flex h-full flex-col items-center justify-end gap-2">
                        <span className="text-xs font-semibold text-slate-600">{month.count}</span>
                        <div
                          role="img"
                          aria-label={`${month.count} Masses in ${month.label}`}
                          className="w-full max-w-12 rounded-t bg-[#b09150]"
                          style={{ height: `${Math.max(4, (month.count / maximumMonthlyMasses) * 100)}%` }}
                        />
                        <span className="text-xs text-slate-500">{month.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-bold">Recent Administrative Activity</h2>
              {dashboard.recentActivity.length === 0 ? (
                <p className="mt-6 border-t border-slate-100 py-5 text-sm text-slate-500">No recent activity has been recorded.</p>
              ) : (
                <ul className="mt-5 divide-y divide-slate-100">
                  {dashboard.recentActivity.map((activity) => (
                    <li key={activity.id} className="py-3">
                      <p className="text-sm font-semibold text-slate-700">{activity.action.replaceAll("_", " ")} · {activity.entity}</p>
                      <p className="mt-1 text-xs text-slate-500">{new Date(activity.createdAt).toLocaleString()}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
