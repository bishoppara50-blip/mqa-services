"use client";

import { useEffect, useState } from "react";
import PublicHeader from "@/components/PublicHeader";
import { watchContentUpdates } from "@/lib/content-updates";
import PublicFooter from "@/components/PublicFooter";

type Announcement = {
  id: string;
  title: string;
  description: string;
  category: string;
  featured: boolean;
  publishAt: string | null;
};

function formatPublishDate(value: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => watchContentUpdates("announcements", () => setRefreshKey((key) => key + 1)), []);

  useEffect(() => {
    let active = true;
    fetch("/api/announcements", { cache: "no-store" })
      .then(async (response) => {
        const result: { announcements?: Announcement[] } = await response.json();
        if (!response.ok) throw new Error("Unable to load announcements");
        return result.announcements ?? [];
      })
      .then((result) => {
        if (!active) return;
        setAnnouncements(result);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <>
      <PublicHeader />
      <main className="min-h-[520px] px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">Parish News</p>
          <h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">Announcements</h1>
          {status === "loading" && <p className="mt-9 border-t border-slate-200 py-10 text-slate-500">Loading announcements...</p>}
          {status === "error" && <p role="alert" className="mt-9 border-t border-slate-200 py-10 text-red-700">Announcements are unavailable right now. Please try again later.</p>}
          {status === "ready" && announcements.length === 0 && <p className="mt-9 border-t border-slate-200 py-10 text-slate-500">No current announcements.</p>}
          {announcements.length > 0 && (
            <div className="mt-9 grid gap-5 md:grid-cols-2">
              {announcements.map((announcement) => (
                <article key={announcement.id} className="rounded-sm border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#a88a48]">{announcement.category}</span>
                    {announcement.featured && <span className="rounded-full bg-[#f3efe4] px-3 py-1 text-xs font-semibold text-[#80652f]">Featured</span>}
                  </div>
                  <h2 className="mt-3 font-[family-name:var(--font-serif)] text-2xl">{announcement.title}</h2>
                  {announcement.publishAt && <p className="mt-2 text-xs text-slate-500">{formatPublishDate(announcement.publishAt)}</p>}
                  <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">{announcement.description}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
