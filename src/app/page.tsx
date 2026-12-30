import Link from "next/link";
import Image from "next/image";
import { CalendarDays, Clock3, BookOpen, ArrowRight } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import ParishWelcomeMessage from "@/components/ParishWelcomeMessage";
import HomepageHero from "@/components/HomepageHero";
import { createSupabaseServer } from "@/lib/supabase";

export const revalidate = 0;

export default async function Home() {
  const supabase = createSupabaseServer();
  const settings = await supabase
    ?.from("ParishSettings")
    .select("heroImageUrl,slogan")
    .eq("id", "parish")
    .maybeSingle<{ heroImageUrl: string | null; slogan: string | null }>();

  if (settings?.error) {
    console.error("Unable to load homepage hero settings", settings.error.code);
  }

  const slogan = settings?.data?.slogan ?? null;

  return (
    <>
      <PublicHeader />
      <main>
        <HomepageHero imageUrl={settings?.data?.heroImageUrl} slogan={slogan} />
        <section className="mx-auto grid max-w-7xl gap-5 px-5 py-16 md:grid-cols-3">
          {[
            { href: "/mass", icon: Clock3, title: "Celebrate the Mass", text: "Find daily, Sunday and special liturgies." },
            { href: "/readings", icon: BookOpen, title: "Today’s Readings", text: "See the current day’s Bible references and parish-approved reading text." },
            { href: "/events", icon: CalendarDays, title: "Parish Life", text: "Discover upcoming celebrations and activities." },
          ].map(({ href, icon: Icon, title, text }) => (
            <Link key={href} href={href} className="group rounded-sm border border-[#dce1e7] bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <Icon className="text-[#b09150]" size={28} />
              <h2 className="mt-5 font-[family-name:var(--font-serif)] text-xl">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{text}</p>
              <span className="mt-5 flex items-center gap-2 text-sm font-bold text-[#0b1f3a]">Explore <ArrowRight size={16} /></span>
            </Link>
          ))}
        </section>
        <section className="bg-[#f3efe4] px-5 py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-[1fr_1.15fr]">
            <div className="relative h-[420px] overflow-hidden rounded-sm">
              <Image
                src="/images/parish-church.jpg"
                alt="Mary Queen of Angels Catholic Church in Akure"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-center"
              />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">Welcome</p>
              <h2 className="mt-4 font-[family-name:var(--font-serif)] text-4xl leading-tight">Welcome from our parish</h2>
              <ParishWelcomeMessage />
              <Link href="/about" className="mt-7 inline-flex items-center gap-2 border-b border-[#a88a48] pb-1 text-sm font-bold">Learn about our parish <ArrowRight size={16} /></Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter slogan={slogan} />
    </>
  );
}
