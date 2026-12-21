"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Copy, ExternalLink, Printer, RefreshCw, Share2 } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { getLiturgicalCycles, getParishDateInputValue } from "@/lib/dates";

type PublishedReading = {
  date: string;
  season: string;
  liturgicalColor: string | null;
  liturgicalYear: string | null;
  celebration: string | null;
  firstReading: string | null;
  psalm: string | null;
  secondReading: string | null;
  acclamation: string | null;
  gospel: string | null;
  reflection: string | null;
  saintOfTheDay: string | null;
  source: string | null;
  sourceLink: string | null;
  attribution: string | null;
  sourceType?: "api" | "manual";
  contentType?: "references" | "text";
};

type LoadStatus = "loading" | "ready" | "unavailable" | "error";

function formatReadingDate(value: string) {
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`).toLocaleDateString("en-NG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function moveDate(value: string, offset: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function ReadingSection({
  title,
  text,
  isReference,
  sourceLink,
}: {
  title: string;
  text: string | null;
  isReference: boolean;
  sourceLink: string | null;
}) {
  if (!text?.trim()) return null;
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f3efe4] text-[#987a3f]">
          <BookOpen size={18} />
        </span>
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--font-serif)] text-lg font-bold text-[#0b1f3a] sm:text-xl">{title}</h2>
          {isReference && <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#987a3f]">Scripture reference</p>}
          {isReference && sourceLink ? (
            <a
              href={sourceLink}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 text-lg font-semibold leading-8 text-[#0b1f3a] underline decoration-[#d7b56d] underline-offset-4 hover:text-[#80652f]"
            >
              {text}
              <ExternalLink size={16} aria-label="Opens the full readings at USCCB" />
            </a>
          ) : (
            <p className={`mt-3 whitespace-pre-line leading-8 ${isReference ? "text-lg font-semibold text-slate-800" : "text-slate-700"}`}>{text}</p>
          )}
          {isReference && sourceLink && (
            <p className="mt-2 text-xs text-slate-500">Click the reference to open the full readings for this date.</p>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ReadingsPage() {
  const [readingDate, setReadingDate] = useState(() => getParishDateInputValue());
  const [reading, setReading] = useState<PublishedReading | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [message, setMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const today = getParishDateInputValue();
  const dateLabel = useMemo(() => readingDate ? formatReadingDate(readingDate) : "", [readingDate]);
  const cycles = reading ? getLiturgicalCycles(reading.date.slice(0, 10)) : null;

  function chooseDate(date: string) {
    setReadingDate(date);
    setStatus("loading");
    setMessage("");
    setRefreshKey(0);
  }

  useEffect(() => {
    if (!readingDate) return;
    let active = true;

    const refreshParam = refreshKey > 0 ? "&refresh=1" : "";
    fetch(`/api/readings?date=${encodeURIComponent(readingDate)}${refreshParam}`, { cache: "no-store" })
      .then(async (response) => {
        const result: { reading?: PublishedReading | null; error?: string } = await response.json();
        if (response.status === 404) {
          return { reading: null, status: "unavailable" as const, message: result.error || "No readings are available for this date." };
        }
        if (!response.ok) throw new Error(result.error || "Unable to load readings.");
        return { reading: result.reading ?? null, status: "ready" as const, message: "" };
      })
      .then((result) => {
        if (!active) return;
        setReading(result.reading);
        setStatus(result.status);
        setMessage(result.message);
      })
      .catch((error: unknown) => {
        console.error("Unable to load daily readings", error);
        if (active) {
          setReading(null);
          setStatus("error");
          setMessage(error instanceof Error ? error.message : "Readings are temporarily unavailable.");
        }
      });

    return () => {
      active = false;
    };
  }, [readingDate, refreshKey]);

  const isReferenceContent = reading?.contentType === "references" || (!reading?.contentType && reading?.sourceType === "api");
  const references = reading
    ? [
        ["First Reading", reading.firstReading],
        ["Responsorial Psalm", reading.psalm],
        ["Second Reading", reading.secondReading],
        ["Gospel", reading.gospel],
      ].filter((entry): entry is [string, string] => Boolean(entry[1]?.trim()))
    : [];

  async function copyReferences() {
    if (!references.length) return;
    try {
      await navigator.clipboard.writeText(references.map(([title, text]) => `${title}: ${text}`).join("\n"));
      setMessage(isReferenceContent ? "Bible references copied." : "Reading content copied.");
    } catch (error) {
      console.error("Unable to copy reading content", error);
      setMessage("Copying is not available in this browser. You can select and copy the readings instead.");
    }
  }

  function shareOnWhatsApp() {
    if (!reading) return;
    const text = [
      `Daily Catholic Mass Readings — ${dateLabel}`,
      ...references.map(([title, reference]) => `${title}: ${reference}`),
      reading.sourceLink ?? "",
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <div className="print:hidden"><PublicHeader /></div>
      <main className="min-h-[520px] bg-[#fbfaf7] px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-5xl">
          <header className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#987a3f]">Mary Queen of Angels&apos; Parish, Akure</p>
            <h1 className="mt-3 font-[family-name:var(--font-serif)] text-3xl font-bold uppercase leading-tight text-[#0b1f3a] sm:text-4xl">
              Daily Catholic Mass Readings
            </h1>
            <p className="mt-3 text-base text-slate-600 sm:text-lg">Grow in Faith Through God&apos;s Word.</p>
          </header>

          <section aria-label="Choose reading date" className="mt-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <label className="grid gap-2 text-sm font-semibold text-[#0b1f3a]">
                <span className="flex items-center gap-2"><CalendarDays size={17} className="text-[#987a3f]" /> Select a date</span>
                <input
                  type="date"
                  value={readingDate}
                  required
                  onChange={(event) => {
                    if (event.target.value) chooseDate(event.target.value);
                  }}
                  className="rounded-md border border-slate-300 px-3 py-2.5 text-slate-800"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={!readingDate} onClick={() => chooseDate(moveDate(readingDate, -1))} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2.5 text-sm font-semibold text-[#0b1f3a] hover:bg-slate-50 disabled:opacity-50">
                  <ArrowLeft size={16} /> Yesterday
                </button>
                <button type="button" onClick={() => chooseDate(today)} className="rounded-md bg-[#0b1f3a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#142e50]">
                  Today
                </button>
                <button type="button" disabled={!readingDate} onClick={() => chooseDate(moveDate(readingDate, 1))} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2.5 text-sm font-semibold text-[#0b1f3a] hover:bg-slate-50 disabled:opacity-50">
                  Tomorrow <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </section>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#987a3f]">{dateLabel || "Loading date..."}</p>
              {reading && cycles && <p className="mt-1 text-sm text-slate-600">{[reading.season, `Sunday ${cycles.sundayYear}`, `Weekday cycle ${cycles.weekdayCycle}`, reading.liturgicalColor && `${reading.liturgicalColor} liturgical colour`].filter(Boolean).join(" · ")}</p>}
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              <button type="button" onClick={() => { setMessage(""); setStatus("loading"); setRefreshKey((key) => key + 1); }} disabled={status === "loading"} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-[#0b1f3a] disabled:opacity-50">
                <RefreshCw size={15} className={status === "loading" ? "animate-spin" : ""} /> Refresh
              </button>
              {reading && (
                <>
                  <button type="button" onClick={() => void copyReferences()} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-[#0b1f3a]">
                    <Copy size={15} /> {isReferenceContent ? "Copy references" : "Copy readings"}
                  </button>
                  <button type="button" onClick={shareOnWhatsApp} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-[#0b1f3a]">
                    <Share2 size={15} /> WhatsApp
                  </button>
                  <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-[#0b1f3a]">
                    <Printer size={15} /> Print
                  </button>
                </>
              )}
            </div>
          </div>

          {message && status !== "loading" && (
            <p role={status === "error" ? "alert" : "status"} className={`mt-4 rounded-md border p-4 text-sm ${status === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-white text-slate-600"}`}>
              {message}
            </p>
          )}
          {status === "loading" && (
            <div role="status" className="mt-5 grid gap-4" aria-label="Loading readings">
              <div className="h-28 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-28 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-28 animate-pulse rounded-lg bg-slate-200" />
            </div>
          )}

          {reading && status === "ready" && (
            <article className="mt-5">
              <header className="mb-5 rounded-xl border border-[#d7b56d]/50 bg-[#0b1f3a] p-5 text-white sm:p-7">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e1c47f]">The Word of God</p>
                <h2 className="mt-2 font-[family-name:var(--font-serif)] text-2xl font-bold">{reading.celebration || "Daily Mass"}</h2>
                <p className="mt-2 text-sm text-white/75">{dateLabel}{reading.season ? ` · ${reading.season}` : ""}</p>
                {reading.saintOfTheDay && <p className="mt-2 text-sm text-white/75">Saint of the day: {reading.saintOfTheDay}</p>}
              </header>

              {isReferenceContent && (
                <p className="mb-5 rounded-lg border border-[#d7b56d]/50 bg-[#f8f4e9] p-4 text-sm leading-6 text-[#4c432f]">
                  This entry contains Scripture references only, not the complete reading text.
                  {reading.sourceType === "api" && " The source does not identify a Nigeria-specific liturgical calendar; confirm local feast and solemnity choices with the parish or diocese."}
                </p>
              )}
              {reading.sourceType === "api" && !isReferenceContent && (
                <p className="mb-5 rounded-lg border border-[#d7b56d]/50 bg-[#f8f4e9] p-4 text-sm leading-6 text-[#4c432f]">
                  The external source does not identify a Nigeria-specific liturgical calendar. Please confirm local feasts and solemnities with the parish or diocese.
                </p>
              )}

              <div className="grid gap-4">
                <ReadingSection title="First Reading" text={reading.firstReading} isReference={isReferenceContent} sourceLink={reading.sourceLink} />
                <ReadingSection title="Responsorial Psalm" text={reading.psalm} isReference={isReferenceContent} sourceLink={reading.sourceLink} />
                <ReadingSection title="Second Reading" text={reading.secondReading} isReference={isReferenceContent} sourceLink={reading.sourceLink} />
                <ReadingSection title="Gospel Acclamation" text={reading.acclamation} isReference={false} sourceLink={reading.sourceLink} />
                <ReadingSection title="Holy Gospel" text={reading.gospel} isReference={isReferenceContent} sourceLink={reading.sourceLink} />
                <ReadingSection title="Reflection" text={reading.reflection} isReference={false} sourceLink={reading.sourceLink} />
              </div>

              {(reading.source || reading.attribution || reading.sourceLink) && (
                <footer className="mt-5 rounded-lg border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
                  {reading.source && <p className="font-semibold text-[#0b1f3a]">Source: {reading.source}</p>}
                  {reading.attribution && <p className="mt-1">{reading.attribution}</p>}
                  {reading.sourceLink && (
                    <a href={reading.sourceLink} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 font-semibold text-[#0b1f3a] underline decoration-[#d7b56d] underline-offset-4">
                      {reading.sourceType === "api" ? "View full readings for this date at the USCCB" : "Open source"} <ExternalLink size={15} />
                    </a>
                  )}
                </footer>
              )}
            </article>
          )}

          {status === "unavailable" && (
            <section className="mt-5 rounded-xl border border-slate-200 bg-white p-7 text-center">
              <BookOpen size={28} className="mx-auto text-[#987a3f]" />
              <h2 className="mt-3 font-[family-name:var(--font-serif)] text-xl font-bold text-[#0b1f3a]">Readings not available for this date</h2>
              <p className="mt-2 text-sm text-slate-600">Try another date or return to today&apos;s readings.</p>
            </section>
          )}
        </div>
      </main>
      <div className="print:hidden"><PublicFooter /></div>
    </>
  );
}
