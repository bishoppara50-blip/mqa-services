"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, CalendarDays, Bell, BookOpen, Megaphone, Users, Settings, Menu, Contact, ShieldCheck, Eye } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { createSupabaseBrowser } from "@/lib/supabase";

const items = [
  ["/admin", "Overview", BarChart3],
  ["/admin/masses", "Mass Schedule", CalendarDays],
  ["/admin/priests", "Priests & Clergy", Users],
  ["/admin/readings", "Daily Readings", BookOpen],
  ["/admin/announcements", "Announcements", Megaphone],
  ["/admin/events", "Events", CalendarDays],
  ["/admin/messages", "Contact Messages", Contact],
  ["/admin/visitors", "Site Visitors", Eye],
  ["/admin/users", "Administrators", ShieldCheck],
  ["/admin/settings", "Website Settings", Settings],
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const churchName = "Mary Queen of Angels' Parish";

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowser();
    if (!supabase) {
      setAuthError("Supabase authentication is not configured. Check the app environment variables.");
      return () => {
        active = false;
      };
    }

    supabase.auth.getUser()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data.user) {
          const next = `${window.location.pathname}${window.location.search}`;
          window.location.replace(`/login?next=${encodeURIComponent(next)}`);
          return;
        }
        setUserEmail(data.user.email ?? "");
        setAuthReady(true);
      })
      .catch((error: unknown) => {
        if (active) setAuthError(error instanceof Error ? error.message : "Unable to verify administrator sign-in.");
      });

    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    const supabase = createSupabaseBrowser();
    if (!supabase) {
      setAuthError("Supabase authentication is not configured.");
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthError(`Unable to sign out: ${error.message}`);
      return;
    }
    window.location.replace("/login");
  }

  if (!authReady) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f4f6f8] px-5 text-center text-[#15263c]">
        <div>
          <p>{authError || "Checking administrator sign-in..."}</p>
          {authError && <Link href="/login" className="mt-4 inline-block font-semibold text-[#0b1f3a] underline">Open administrator login</Link>}
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-[#15263c]">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0b1f3a] text-white transition lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
          <Image
            src="/images/parish-church.jpg"
            alt="Mary Queen of Angels' Parish church"
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-full border border-[#d7b56d] object-cover object-center"
          />
          <div className="min-w-0">
            <b className="block text-[13px] leading-4">{churchName}</b>
            <small className="text-[10px] uppercase tracking-widest text-[#d7b56d]">Super Admin</small>
          </div>
        </div>
        <nav className="grid gap-1 p-3">
          {items.map(([href, label, Icon]) => {
            const active = pathname === href;
            const IconComponent = Icon as typeof BarChart3;
            return <Link key={href as string} href={href as string} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-md px-3 py-3 text-sm ${active ? "bg-white/10 text-[#d7b56d]" : "text-white/70 hover:bg-white/5 hover:text-white"}`}><IconComponent size={18} />{label as string}</Link>;
          })}
        </nav>
      </aside>
      {open && <button aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/40 lg:hidden" />}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
          <button aria-label="Open menu" onClick={() => setOpen(true)} className="lg:hidden"><Menu /></button>
          <div className="hidden max-w-md flex-1 lg:block"><input aria-label="Global search" placeholder="Search priests, schedules, events..." className="w-full rounded-md border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" /></div>
          <div className="flex items-center gap-3">
            <ThemeToggle className="text-slate-700" />
            <button aria-label="Notifications" className="relative rounded-full p-2"><Bell size={20} /><span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" /></button>
            <span className="hidden max-w-48 truncate text-sm text-slate-600 sm:block">{userEmail}</span>
            <button type="button" onClick={signOut} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold">Sign out</button>
          </div>
        </header>
        <main className="p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
