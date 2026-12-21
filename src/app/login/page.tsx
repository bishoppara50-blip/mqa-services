"use client";

import { useState, type FormEvent } from "react";
import { createSupabaseBrowser } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    try {
      const supabase = createSupabaseBrowser();
      if (!supabase) throw new Error("Authentication is not configured. Check the Supabase URL and anon key in .env.local.");

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);

      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = requestedPath === "/admin" || requestedPath?.startsWith("/admin/")
        ? requestedPath
        : "/admin";
      window.location.replace(nextPath);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in.");
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#07162a] px-5">
      <form onSubmit={login} className="w-full max-w-md rounded-lg bg-white p-8">
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-[#b09150] text-2xl text-[#b09150]">✝</span>
          <h1 className="mt-5 font-[family-name:var(--font-serif)] text-2xl">Administrator Login</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in with your Supabase Auth administrator account.</p>
        </div>
        <div className="mt-8 grid gap-4">
          <label className="grid gap-1 text-sm font-medium">
            Email address
            <input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="rounded-md border border-slate-300 px-4 py-3" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Password
            <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="rounded-md border border-slate-300 px-4 py-3" />
          </label>
          <button disabled={submitting} className="rounded-md bg-[#0b1f3a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
            {submitting ? "Signing in..." : "Sign In"}
          </button>
          {message && <p role="alert" className="text-center text-sm text-red-600">{message}</p>}
        </div>
      </form>
    </main>
  );
}
