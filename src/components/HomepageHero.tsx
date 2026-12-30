"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const defaultImage = "https://images.unsplash.com/photo-1548625149-fc4a29cf7092?auto=format&fit=crop&w=1800&q=85";
const welcomeTitle = "Welcome to Mary Queen of Angels' Catholic Church Akure.";
const welcomeSubtitle = "Where we pray, Love and Care!";
const previousSlogan = "Welcome to Mary Queen of Angels' Catholic Church, Akure, Where we pray, Love and Care!";

export default function HomepageHero() {
  const [imageUrl, setImageUrl] = useState(defaultImage);
  const [slogan, setSlogan] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          console.warn("Unable to load homepage image settings; showing the default image.");
          return null;
        }
        return response.json() as Promise<{ heroImageUrl?: string; slogan?: string }>;
      })
      .then((settings) => {
        if (active && settings?.heroImageUrl) setImageUrl(settings.heroImageUrl);
        const savedSlogan = settings?.slogan?.trim();
        if (active && savedSlogan && savedSlogan !== previousSlogan) setSlogan(savedSlogan);
      })
      .catch((error: unknown) => console.warn("Unable to load homepage image settings; showing the default image.", error));
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="relative isolate min-h-[620px] overflow-hidden bg-[#0b1f3a] text-white">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <img src={imageUrl} alt="" className="h-full w-full object-cover" style={{ objectPosition: "center 32%" }} />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,22,42,.94),rgba(7,22,42,.55),rgba(7,22,42,.12))]" />
      </div>
      <div className="mx-auto flex min-h-[620px] max-w-7xl items-center px-5">
        <div className="max-w-4xl">
          <h1 className="font-[family-name:var(--font-serif)] text-4xl leading-tight md:text-6xl">{slogan || welcomeTitle}</h1>
          {!slogan && <p className="mt-4 font-[family-name:var(--font-serif)] text-2xl md:text-3xl">{welcomeSubtitle}</p>}
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/mass" className="rounded-sm bg-[#c7a45a] px-6 py-4 text-sm font-bold text-[#07162a]">View Mass Schedule</Link>
            <Link href="/contact" className="rounded-sm border border-white/40 px-6 py-4 text-sm font-bold">Contact the Parish</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
