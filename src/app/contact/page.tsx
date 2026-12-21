"use client";

import { useState } from "react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import ParishContactInfo from "@/components/ParishContactInfo";

export default function ContactPage() {
  const [status, setStatus] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("Sending...");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const result: { error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to send your message.");
      setStatus("Your message has been sent.");
      formElement.reset();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to send your message.");
    }
  }
  return <><PublicHeader /><main className="min-h-[620px] px-5 py-16"><div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[.8fr_1.2fr]"><div><p className="text-xs font-bold uppercase tracking-[0.3em] text-[#a88a48]">Get in touch</p><h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">Contact the Parish</h1><p className="mt-5 leading-8 text-slate-600">Send a message to the parish office. Administrative messages are stored securely and assigned to authorized staff.</p><div className="mt-7"><ParishContactInfo /></div></div><form onSubmit={submit} className="grid gap-4 rounded-sm bg-white p-7 shadow-sm"><input required name="name" placeholder="Full name" className="rounded-sm border border-slate-300 px-4 py-3" /><input required type="email" name="email" placeholder="Email address" className="rounded-sm border border-slate-300 px-4 py-3" /><input name="phone" placeholder="Phone number" className="rounded-sm border border-slate-300 px-4 py-3" /><input name="subject" placeholder="Subject" className="rounded-sm border border-slate-300 px-4 py-3" /><textarea required name="message" minLength={10} rows={5} placeholder="Your message" className="rounded-sm border border-slate-300 px-4 py-3" /><button className="rounded-sm bg-[#0b1f3a] px-5 py-3 text-sm font-bold text-white">Send Message</button>{status && <p className="text-sm text-[#9a7b3a]" role="status">{status}</p>}</form></div></main><PublicFooter /></>;
}
