import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function EventsPage() {
  return <><PublicHeader /><main className="min-h-[520px] px-5 py-16"><div className="mx-auto max-w-6xl"><p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">Community</p><h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">Events & Activities</h1><div className="mt-9 grid gap-5 md:grid-cols-2"><div className="rounded-sm border border-slate-200 bg-white p-7"><b>Upcoming</b><p className="mt-3 text-sm text-slate-500">No upcoming events.</p></div><div className="rounded-sm border border-slate-200 bg-white p-7"><b>Past Events</b><p className="mt-3 text-sm text-slate-500">No past events.</p></div></div></div></main><PublicFooter /></>;
}
