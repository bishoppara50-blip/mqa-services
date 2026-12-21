"use client";

import { useEffect, useState } from "react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

type Priest = {
  id: string;
  fullName: string;
  title: string | null;
  position: string;
  photoUrl: string | null;
  biography: string | null;
  responsibilities: string | null;
  publicEmail: string | null;
  publicPhone: string | null;
};

export default function PriestsPage() {
  const [priests, setPriests] = useState<Priest[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let active = true;
    fetch("/api/priests", { cache: "no-store" })
      .then(async (response) => {
        const result: { priests?: Priest[]; error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load clergy profiles");
        return result.priests ?? [];
      })
      .then((result) => {
        if (active) {
          setPriests(result);
          setStatus("ready");
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PublicHeader />
      <main className="min-h-[520px] px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">Pastoral Leadership</p>
          <h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">Priests &amp; Clergy</h1>
          {status === "loading" && <p className="mt-8 text-slate-600">Loading clergy profiles...</p>}
          {status === "error" && <p role="alert" className="mt-8 text-sm text-red-700">Unable to load clergy profiles. Please try again later.</p>}
          {status === "ready" && priests.length === 0 && (
            <div className="mt-9 rounded-sm border border-dashed border-slate-300 p-10 text-center text-slate-500">
              No clergy profiles have been published.
            </div>
          )}
          {priests.length > 0 && (
            <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {priests.map((priest) => (
                <article key={priest.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                  {priest.photoUrl ? (
                    <img src={priest.photoUrl} alt={`Photograph of ${priest.fullName}`} className="h-72 w-full object-cover object-top" />
                  ) : (
                    <div className="grid h-72 place-items-center bg-slate-100 text-6xl font-bold text-slate-400" aria-label="No photo available">
                      {priest.fullName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="p-6">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a88a48]">{priest.position}</p>
                    <h2 className="mt-2 font-[family-name:var(--font-serif)] text-2xl">{[priest.title, priest.fullName].filter(Boolean).join(" ")}</h2>
                    {priest.biography && <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">{priest.biography}</p>}
                    {priest.responsibilities && <p className="mt-4 text-sm leading-7 text-slate-600"><span className="font-semibold">Parish responsibilities:</span> {priest.responsibilities}</p>}
                    {(priest.publicEmail || priest.publicPhone) && (
                      <div className="mt-5 grid gap-2 border-t border-slate-200 pt-4 text-sm">
                        {priest.publicEmail && <a className="text-[#0b1f3a] hover:underline" href={`mailto:${priest.publicEmail}`}>{priest.publicEmail}</a>}
                        {priest.publicPhone && <a className="text-[#0b1f3a] hover:underline" href={`tel:${priest.publicPhone}`}>{priest.publicPhone}</a>}
                      </div>
                    )}
                  </div>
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
