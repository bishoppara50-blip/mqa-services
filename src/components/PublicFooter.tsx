"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ParishContactInfo from "@/components/ParishContactInfo";

type FooterSettings = {
  name: string;
  slogan: string | null;
  churchBankName: string;
  churchAccountNumber: string;
  churchAccountName: string;
  harvestBankName: string;
  harvestAccountNumber: string;
  harvestAccountName: string;
};

const defaults: FooterSettings = {
  name: "Mary Queen of Angels' Parish, Akure",
  slogan: null,
  churchBankName: "Polaris Bank",
  churchAccountNumber: "1770783871",
  churchAccountName: "Mary Queen of Angels church",
  harvestBankName: "Polaris Bank",
  harvestAccountNumber: "1770783912",
  harvestAccountName: "Mary Queen of Angels Harvest Account",
};

export default function PublicFooter({ slogan }: { slogan?: string | null }) {
  const [settings, setSettings] = useState(defaults);
  const displayedSlogan = slogan === undefined ? settings.slogan : slogan;

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then(async (response) => {
        const result: Partial<FooterSettings> & { error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load parish footer settings");
        return result;
      })
      .then((result) => {
        if (!active) return;
        setSettings({
          name: result.name || defaults.name,
          slogan: result.slogan ?? null,
          churchBankName: result.churchBankName || defaults.churchBankName,
          churchAccountNumber: result.churchAccountNumber || defaults.churchAccountNumber,
          churchAccountName: result.churchAccountName || defaults.churchAccountName,
          harvestBankName: result.harvestBankName || defaults.harvestBankName,
          harvestAccountNumber: result.harvestAccountNumber || defaults.harvestAccountNumber,
          harvestAccountName: result.harvestAccountName || defaults.harvestAccountName,
        });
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
    <footer className="bg-[#07162a] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <h3 className="font-[family-name:var(--font-serif)] text-xl">{settings.name}</h3>
          {displayedSlogan && <p className="mt-4 max-w-sm text-sm leading-7 text-white/65">{displayedSlogan}</p>}
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-widest text-[#d7b56d]">Church Account</h4>
          <dl className="mt-4 grid gap-2 text-sm text-white/75">
            <div><dt className="inline text-white/50">Bank: </dt><dd className="inline">{settings.churchBankName}</dd></div>
            <div><dt className="inline text-white/50">Account number: </dt><dd className="inline font-semibold tracking-wide">{settings.churchAccountNumber}</dd></div>
            <div><dt className="inline text-white/50">Account name: </dt><dd className="inline">{settings.churchAccountName}</dd></div>
          </dl>
          <h4 className="mt-6 text-sm font-bold uppercase tracking-widest text-[#d7b56d]">Harvest Account</h4>
          <dl className="mt-4 grid gap-2 text-sm text-white/75">
            <div><dt className="inline text-white/50">Bank: </dt><dd className="inline">{settings.harvestBankName}</dd></div>
            <div><dt className="inline text-white/50">Account number: </dt><dd className="inline font-semibold tracking-wide">{settings.harvestAccountNumber}</dd></div>
            <div><dt className="inline text-white/50">Account name: </dt><dd className="inline">{settings.harvestAccountName}</dd></div>
          </dl>
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-widest text-[#d7b56d]">Explore</h4>
          <div className="mt-4 grid gap-3 text-sm text-white/75">
            <Link href="/mass">Mass Schedule</Link>
            <Link href="/readings">Daily Readings</Link>
            <Link href="/events">Events</Link>
            <Link href="/contact">Contact Parish</Link>
          </div>
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-widest text-[#d7b56d]">Parish Address</h4>
          <div className="mt-4">
            <ParishContactInfo variant="footer" />
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-white/50">
        <p>© {new Date().getFullYear()} {settings.name}</p>
        <p className="mt-1">Developed by John Paul Tech.</p>
      </div>
    </footer>
  );
}
