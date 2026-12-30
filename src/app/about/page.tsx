"use client";

import { useEffect, useState } from "react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { stripWelcomeMessageLabel } from "@/lib/welcome-message";

type AboutSettings = {
  name: string;
  aboutTitle: string;
  description: string;
  history: string;
  mission: string;
  vision: string;
  welcomeMessage: string;
  patronSaint: string;
  feastDay: string;
  diocese: string;
  deanery: string;
};

const emptyAbout: AboutSettings = {
  name: "",
  aboutTitle: "Our Parish",
  description: "",
  history: "",
  mission: "",
  vision: "",
  welcomeMessage: "",
  patronSaint: "",
  feastDay: "",
  diocese: "",
  deanery: "",
};

function ContentSection({ title, children }: { title: string; children: string }) {
  if (!children.trim()) return null;
  return (
    <section className="rounded-sm bg-white p-8">
      <h2 className="font-[family-name:var(--font-serif)] text-2xl">{title}</h2>
      <p className="mt-4 whitespace-pre-line leading-8 text-slate-600">{children}</p>
    </section>
  );
}

export default function AboutPage() {
  const [about, setAbout] = useState(emptyAbout);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then(async (response) => {
        const result: AboutSettings & { error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load parish information");
        return result;
      })
      .then((result) => {
        if (!active) return;
        setAbout({ ...emptyAbout, ...result });
        setStatus("");
      })
      .catch(() => {
        if (active) setStatus("Parish information is unavailable right now. Please try again later.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PublicHeader />
      <main className="min-h-[520px] px-5 py-16">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">About Us</p>
          <h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">{about.aboutTitle || "Our Parish"}</h1>
          {status && <p role={status.startsWith("Parish information") ? "alert" : "status"} className="mt-8 text-sm text-slate-500">{status}</p>}

          {!status && (
            <div className="mt-9 grid gap-8">
              {about.name && <p className="font-[family-name:var(--font-serif)] text-xl text-[#80652f]">{about.name}</p>}
              <ContentSection title="About the Parish">{about.description}</ContentSection>
              <ContentSection title="Our History">{about.history}</ContentSection>
              <div className="grid gap-8 md:grid-cols-2">
                <ContentSection title="Mission">{about.mission}</ContentSection>
                <ContentSection title="Vision">{about.vision}</ContentSection>
              </div>
              <ContentSection title="A Welcome from the Parish Priest">{stripWelcomeMessageLabel(about.welcomeMessage)}</ContentSection>
              {(about.patronSaint || about.feastDay || about.diocese || about.deanery) && (
                <section className="rounded-sm border border-slate-200 bg-white p-8">
                  <h2 className="font-[family-name:var(--font-serif)] text-2xl">Parish Information</h2>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    {[
                      ["Patron saint", about.patronSaint],
                      ["Parish feast day", about.feastDay],
                      ["Diocese", about.diocese],
                      ["Deanery", about.deanery],
                    ].filter(([, value]) => value).map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-sm font-semibold text-slate-500">{label}</dt>
                        <dd className="mt-1 text-slate-700">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>
          )}
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
