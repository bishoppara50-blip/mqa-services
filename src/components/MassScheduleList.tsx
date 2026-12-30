"use client";

import { useEffect, useState } from "react";
import { Clock3, Pencil, Trash2 } from "lucide-react";
import { adminRequest } from "@/lib/admin-request";
import { watchContentUpdates } from "@/lib/content-updates";

export type MassSchedule = {
  id: string;
  date: string | null;
  days: number[] | null;
  startTime: string;
  endTime: string;
  category: string;
  language: string;
  notes: string | null;
  published: boolean;
};

export const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function formatScheduleDay(mass: MassSchedule) {
  if (mass.date) {
    return new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeZone: "UTC" })
      .format(new Date(`${mass.date.slice(0, 10)}T00:00:00Z`));
  }
  const days = mass.days ?? [];
  if (days.length > 2 && days.every((day, index) => day === days[0] + index)) {
    return `${weekdays[days[0]]} to ${weekdays[days[days.length - 1]]}`;
  }
  return days.map((day) => weekdays[day]).join(", ");
}

export function formatMassTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")}${hour < 12 ? "am" : "pm"}`;
}

type Props = {
  refreshKey?: number;
  onEdit?: (mass: MassSchedule) => void;
  onDelete?: (mass: MassSchedule) => void;
  pendingId?: string;
  search?: string;
  date?: string;
  category?: string;
};

export default function MassScheduleList({ refreshKey = 0, onEdit, onDelete, pendingId, search = "", date, category }: Props) {
  const admin = Boolean(onEdit);
  const [result, setResult] = useState<{ key: number; schedules: MassSchedule[]; error: string }>();
  const [publicKey, setPublicKey] = useState(0);

  useEffect(() => {
    if (!admin) return watchContentUpdates("masses", () => setPublicKey((key) => key + 1));
  }, [admin]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const response = admin
      ? adminRequest<MassSchedule[]>("/api/admin/masses", { signal })
      : fetch("/api/masses", { cache: "no-store", signal }).then(async (res) => {
        if (!res.ok) throw new Error("Unable to load Mass schedules.");
        return res.json() as Promise<MassSchedule[]>;
      });
    response.then((schedules) => {
      if (!signal.aborted) setResult({ key: refreshKey, schedules, error: "" });
    }).catch((error: unknown) => {
      if (!signal.aborted) setResult({
        key: refreshKey, schedules: [], error: error instanceof Error ? error.message : "Unable to load Mass schedules.",
      });
    });
    return () => controller.abort();
  }, [refreshKey, publicKey, admin]);

  if (result?.key !== refreshKey) return <p role="status" className="mt-8 text-sm text-slate-500">Loading Mass schedules…</p>;
  if (result.error) return <p role="alert" className="mt-8 text-sm text-red-700">{result.error}</p>;

  const schedules = result.schedules.filter((mass) => {
    return (!date || mass.date?.slice(0, 10) === date)
      && (!category || mass.category === category)
      && `${mass.category} ${mass.language} ${mass.notes ?? ""} ${formatScheduleDay(mass)}`.toLowerCase().includes(search.trim().toLowerCase());
  });
  if (!schedules.length) return <p className="mt-8 text-sm text-slate-500">{admin ? "No schedules match this view." : "No published Mass schedules."}</p>;

  const regularGroups = Map.groupBy(schedules.filter((mass) => !mass.date), (mass) => mass.category);
  const cards = admin ? schedules : schedules.filter((mass) => mass.date);
  const DateHeading = admin ? "h2" : "h3";
  return (
    <div className={admin ? "" : "mt-8"}>
      {!admin && regularGroups.size > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {[...regularGroups].map(([group, entries]) => (
            <section key={group} className="rounded-sm border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-[family-name:var(--font-serif)] text-xl">{group.endsWith(" Mass") ? `${group}es` : group}</h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                {entries.map((mass) => (
                  <li key={mass.id}>
                    {mass.days?.length === 1 && mass.days[0] === 0 ? "" : `${formatScheduleDay(mass)} · `}
                    <span className="font-medium">{formatMassTime(mass.startTime)} – {formatMassTime(mass.endTime)}</span>
                    {mass.language && ` · ${mass.language}`}
                    {mass.notes && <p className="mt-2 whitespace-pre-line leading-6">{mass.notes}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {!admin && cards.length > 0 && <h2 className="mb-4 mt-8 font-[family-name:var(--font-serif)] text-xl">Published Mass Updates</h2>}
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((mass) => (
          <article key={mass.id} className="rounded-sm border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#a88a48]">{mass.category}</p>
                <DateHeading className="mt-2 font-[family-name:var(--font-serif)] text-xl">{formatScheduleDay(mass)}</DateHeading>
              </div>
              <div className="flex flex-wrap justify-end gap-1">
                {!mass.published && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">Draft</span>}
                {mass.language && <span className="rounded-full bg-[#f3efe4] px-3 py-1 text-xs text-[#80652f]">{mass.language}</span>}
              </div>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><Clock3 size={16} />{formatMassTime(mass.startTime)} – {formatMassTime(mass.endTime)}</p>
            {mass.notes && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{mass.notes}</p>}
            {onEdit && onDelete && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => onEdit(mass)} disabled={Boolean(pendingId)} className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-50"><Pencil size={15} /> Edit Schedule</button>
                <button type="button" onClick={() => onDelete(mass)} disabled={Boolean(pendingId)} className="inline-flex items-center gap-2 rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 size={15} /> {pendingId === mass.id ? "Deleting…" : "Delete"}</button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
