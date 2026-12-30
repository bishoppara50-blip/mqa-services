"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";

export type MassSchedule = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  category: string;
  language: string;
  notes: string | null;
};

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return new Date(1970, 0, 1, hour, minute).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

type Props = {
  refreshKey?: number;
  onEdit?: (mass: MassSchedule) => void;
  showAsUpdates?: boolean;
};

export default function MassScheduleList({ refreshKey = 0, onEdit, showAsUpdates = false }: Props) {
  const [result, setResult] = useState<{ key: number; schedules: MassSchedule[]; error: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/masses")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load Mass schedules");
        return result as MassSchedule[];
      })
      .then((schedules) => {
        if (active) setResult({ key: refreshKey, schedules, error: "" });
      })
      .catch((cause: unknown) => {
        const error = cause instanceof Error ? cause.message : "Unable to load Mass schedules";
        if (active) setResult({ key: refreshKey, schedules: [], error });
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (result?.key !== refreshKey) return <p className="mt-8 rounded-sm bg-white p-8 text-center text-sm text-slate-500">Loading published schedules…</p>;
  const { schedules, error } = result;
  if (error) return <p role="alert" className="mt-8 rounded-sm bg-white p-8 text-center text-sm text-red-700">{showAsUpdates ? "Unable to load published Mass updates." : error}</p>;
  if (showAsUpdates && schedules.length === 0) return null;
  if (schedules.length === 0) return <div className="mt-8 rounded-sm border border-dashed border-slate-300 bg-white p-10 text-center"><p className="font-[family-name:var(--font-serif)] text-xl">No published Mass schedules</p><p className="mt-2 text-sm text-slate-500">Published parish schedules will appear here.</p></div>;

  const DateHeading = showAsUpdates ? "h3" : "h2";
  return (
    <div className="mt-8">
      {showAsUpdates && <h2 className="mb-4 font-[family-name:var(--font-serif)] text-xl">Published Mass Updates</h2>}
      <div className="grid gap-4 md:grid-cols-2">
        {schedules.map((mass) => (
          <article key={mass.id} className="rounded-sm border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#a88a48]">{mass.category}</p>
                <DateHeading className="mt-2 font-[family-name:var(--font-serif)] text-xl">{formatDate(mass.date)}</DateHeading>
              </div>
              <span className="rounded-full bg-[#f3efe4] px-3 py-1 text-xs text-[#80652f]">{mass.language}</span>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><Clock3 size={16} />{formatTime(mass.startTime)} – {formatTime(mass.endTime)}</p>
            {mass.notes && <p className="mt-3 text-sm leading-6 text-slate-600">{mass.notes}</p>}
            {onEdit && <button type="button" onClick={() => onEdit(mass)} className="mt-4 rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">Edit Schedule</button>}
          </article>
        ))}
      </div>
    </div>
  );
}
