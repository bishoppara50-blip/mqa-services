"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Copy, ExternalLink, Printer, RefreshCw, Share2 } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { getParishDateInputValue } from "@/lib/dates";
import { universalisMassUrl, type UniversalisReadings } from "@/lib/universalis";

type ReadingResult = { reading: UniversalisReadings; reflection: string | null; error?: never };
type Result = { date: string; revision: number; data: ReadingResult | { error: string } };

const formatDate = new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeZone: "UTC" });

const dateControls = "inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-[#0b1f3a] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#987a3f]";

export default function ReadingBrowser({ initialDate }: { initialDate: string }) {
  const [date, setDate] = useState(initialDate);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Result>();
  const [copyMessage, setCopyMessage] = useState("");
  const sourceUrl = universalisMassUrl(date);
  const dateLabel = formatDate.format(new Date(`${date}T00:00:00Z`));
  const data = result?.date === date && result.revision === revision ? result.data : undefined;
  const reading = data && "reading" in data ? data.reading : null;
  const reflection = data && "reflection" in data ? data.reflection : null;

  useEffect(() => {
    const controller = new AbortController();
    const refresh = revision ? "&refresh=1" : "";
    fetch(`/api/readings?date=${encodeURIComponent(date)}${refresh}`, {
      cache: "no-store", signal: controller.signal,
    }).then(async (response) => {
      if (response.status === 404 || response.status === 410) {
        throw new Error("Universalis does not offer readings for this date on its website. Try another date.");
      }
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload) throw new Error(payload?.error || "Unable to load readings from Universalis.");
      if (payload.reading?.date !== date) throw new Error("Unable to verify the readings date.");
      if (!controller.signal.aborted) setResult({ date, revision, data: payload as ReadingResult });
    }).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Unable to load readings.";
      if (!controller.signal.aborted) setResult({ date, revision, data: { error: message } });
    });
    return () => controller.abort();
  }, [date, revision]);

  function chooseDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)) || value === date) return;
    setDate(value);
    setRevision(0);
    setCopyMessage("");
    setResult(undefined);
  }

  function moveDate(offset: number) {
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + offset);
    chooseDate(next.toISOString().split("T")[0]);
  }

  async function copyReadings() {
    if (!reading) return;
    const text = reading.services.flatMap(({ name, sections }) => [
      name,
      ...sections.map((section) =>
        [section.title, section.reference, section.subtitle, ...section.paragraphs].filter(Boolean).join("\n")),
    ]).filter(Boolean);
    try {
      await navigator.clipboard.writeText([dateLabel, ...text, sourceUrl, reading.attribution].join("\n\n"));
      setCopyMessage("Readings copied.");
    } catch {
      setCopyMessage("Copying is unavailable in this browser.");
    }
  }

  function shareOnWhatsApp() {
    const text = [`Daily Mass readings · ${dateLabel}`, sourceUrl].join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <div className="print:hidden"><PublicHeader /></div>
      <main className="min-h-[520px] bg-[#fbfaf7] px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-5xl">
          <header className="border-b border-[#d7b56d]/60 pb-6">
            <h1 className="font-[family-name:var(--font-serif)] text-4xl text-[#0b1f3a] sm:text-5xl">Daily Mass Readings</h1>
            <p className="mt-3 text-sm font-medium text-slate-600">Universalis · Africa–Nigeria</p>
          </header>

          <div className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5 print:hidden">
            <label className="grid gap-2 text-sm font-semibold text-[#0b1f3a]">
              <span className="flex items-center gap-2"><CalendarDays aria-hidden="true" size={16} className="text-[#987a3f]" /> Select a date</span>
              <input type="date" value={date} min="0001-01-01" max="9999-12-31"
                onChange={(event) => chooseDate(event.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-slate-800" />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={dateControls} onClick={() => moveDate(-1)}><ArrowLeft size={15} /> Previous</button>
              <button type="button" className={dateControls} onClick={() => chooseDate(getParishDateInputValue())}>Today</button>
              <button type="button" className={dateControls} onClick={() => moveDate(1)}>Next <ArrowRight size={15} /></button>
            </div>
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className={`sm:ml-auto ${dateControls}`}>
              Open on Universalis <ExternalLink aria-hidden="true" size={15} />
            </a>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <time dateTime={date} className="text-sm font-semibold text-[#80652f]">{dateLabel}</time>
            {reading && <div className="flex flex-wrap gap-2 print:hidden">
              <button type="button" className={dateControls} onClick={copyReadings}><Copy size={15} /> Copy readings</button>
              <button type="button" className={dateControls} onClick={shareOnWhatsApp}><Share2 size={15} /> WhatsApp</button>
              <button type="button" className={dateControls} onClick={() => window.print()}><Printer size={15} /> Print</button>
            </div>}
          </div>
          {copyMessage && <p role="status" className="mt-3 text-sm text-slate-600">{copyMessage}</p>}

          {!data && (
            <div role="status" className="mt-5 grid gap-4">
              <p className="text-sm text-slate-600">Loading readings…</p>
              <div className="h-28 rounded-lg bg-slate-200 motion-safe:animate-pulse" />
              <div className="h-48 rounded-lg bg-slate-100 motion-safe:animate-pulse" />
            </div>
          )}
          {data?.error && (
            <div role="alert" className="mt-5 rounded-lg border border-[#d7b56d]/60 bg-white p-5">
              <p className="text-sm text-slate-700">{data.error}</p>
              <button type="button" onClick={() => setRevision((current) => current + 1)} className={`mt-4 ${dateControls}`}>
                <RefreshCw size={15} /> Try again
              </button>
            </div>
          )}

          {reading && (
            <article className="mt-5 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              <header className="bg-[#0b1f3a] px-5 py-7 text-white sm:px-8">
                <h2 className="font-[family-name:var(--font-serif)] text-2xl sm:text-3xl">{reading.celebration || "Readings at Mass"}</h2>
                {reading.liturgy && <p className="mt-3 text-sm text-[#ead7a3]">{reading.liturgy}</p>}
              </header>
              {reading.services.map(({ name, sections }, serviceIndex) => (
                <div key={serviceIndex} className="px-5 sm:px-8">
                  {name && <p className="border-b border-slate-100 pt-6 pb-4 text-sm font-semibold text-[#80652f]">{name}</p>}
                  {sections.map((section, index) => (
                    <section key={index} className="grid gap-3 border-b border-slate-200 py-6 sm:grid-cols-[11rem_1fr] sm:gap-6 sm:py-8">
                      <div>
                        <h3 className="font-[family-name:var(--font-serif)] text-lg font-bold text-[#0b1f3a]">
                          {section.alternative ? `Alternative ${section.title}` : section.title}
                        </h3>
                        {section.reference && <p className="mt-1 text-sm font-semibold text-[#80652f]">{section.reference}</p>}
                      </div>
                      <div className="max-w-[66ch] space-y-3 text-base leading-7 text-slate-700">
                        {section.subtitle && <p className="font-semibold text-[#0b1f3a]">{section.subtitle}</p>}
                        {section.paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex} className="whitespace-pre-line">{paragraph}</p>)}
                        {section.paragraphs.length === 0 && <p className="text-sm">Universalis does not publish this text on its public page.</p>}
                      </div>
                    </section>
                  ))}
                </div>
              ))}
              {reflection && <section className="mx-5 border-b border-slate-200 py-6 sm:mx-8">
                <h3 className="font-[family-name:var(--font-serif)] text-lg font-bold text-[#0b1f3a]">Parish Reflection</h3>
                <p className="mt-3 max-w-[66ch] whitespace-pre-line leading-7 text-slate-700">{reflection}</p>
              </section>}
              {reading.attribution && <footer className="px-5 py-5 text-xs leading-5 text-slate-600 sm:px-8">{reading.attribution}</footer>}
            </article>
          )}
        </div>
      </main>
      <div className="print:hidden"><PublicFooter /></div>
    </>
  );
}
