"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";

const links = [
  ["/", "Home"],
  ["/mass", "Mass Schedule"],
  ["/readings", "Readings"],
  ["/announcements", "Announcements"],
  ["/events", "Events"],
  ["/priests", "Clergy"],
  ["/about", "About"],
  ["/contact", "Contact"],
];

export default function PublicHeader() {
  const [open, setOpen] = useState(false);
  const [churchName, setChurchName] = useState("Mary Queen of Angels' Parish, Akure");
  const [logoUrl, setLogoUrl] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load parish name");
        return response.json();
      })
      .then((settings: { name?: string; logoUrl?: string }) => {
        if (active && settings.name) setChurchName(settings.name);
        if (active && settings.logoUrl) setLogoUrl(settings.logoUrl);
      })
      .catch((error: unknown) => console.error(error))
      .finally(() => {
        active = false;
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0b1f3a]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt={`${churchName} logo`} className="h-11 w-11 rounded-full border border-[#d7b56d] bg-white object-contain p-1" />
          ) : (
            <span className="grid h-11 w-11 place-items-center rounded-full border border-[#d7b56d] text-xl font-bold text-[#d7b56d]">✝</span>
          )}
          <span>
            <b className="block font-[family-name:var(--font-serif)] text-base leading-tight">{churchName}</b>
          </span>
        </Link>
        <nav className="hidden items-center gap-5 lg:flex">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="text-sm text-white/85 transition hover:text-[#d7b56d]">{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle className="text-[#d7b56d] hover:bg-white/10" />
          <button aria-label="Toggle navigation" onClick={() => setOpen(!open)} className="rounded-md p-2 lg:hidden">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="grid border-t border-white/10 px-5 py-3 lg:hidden">
          {links.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="py-3 text-sm">{label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
