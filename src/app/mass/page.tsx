import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import MassScheduleList from "@/components/MassScheduleList";

const regularMasses = [
  {
    title: "Sunday Masses",
    times: ["6:00am - 7:30am - English", "7:30am - 10:00am - English", "10:00am - 12:30pm - Yorùbá"],
  },
  { title: "Weekday Morning Masses", times: ["Monday to Saturday · 6:00am - 6:45am"] },
  { title: "Weekday Midday Masses", times: ["Monday to Friday · 12:15pm - 12:50pm"] },
];

export default function MassPage() {
  return (
    <>
      <PublicHeader />
      <main className="min-h-[520px] px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">Worship</p>
          <h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">Mass Schedule</h1>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {regularMasses.map(({ title, times }) => (
              <section key={title} className="rounded-sm border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="font-[family-name:var(--font-serif)] text-xl">{title}</h2>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  {times.map((time) => <li key={time}>{time}</li>)}
                </ul>
              </section>
            ))}
          </div>
          <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
            <p><strong>Note:</strong> Always check the <Link href="/announcements" className="underline">Church Announcement</Link> for any slight change in the time of any of the Masses.</p>
            <p><strong>Note:</strong> Only Morning Mass will be celebrated every last Wednesday of the Month. There will be no Midday Mass on that day as the Priests will be unavoidably absent to attend Recollection.</p>
          </div>
          <MassScheduleList showAsUpdates />
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
