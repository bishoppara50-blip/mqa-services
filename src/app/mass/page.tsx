import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import MassScheduleList from "@/components/MassScheduleList";

export default function MassPage() {
  return (
    <>
      <PublicHeader />
      <main className="min-h-[520px] px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">Worship</p>
          <h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">Mass Schedule</h1>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Check <Link href="/announcements" className="underline">Church Announcements</Link> for any changes to Mass times.
          </p>
          <MassScheduleList />
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
