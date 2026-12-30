"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase-browser";

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  read: boolean;
  createdAt: string;
};

function formatReceivedAt(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [status, setStatus] = useState("Loading contact messages...");
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatingId, setUpdatingId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMessages() {
      try {
        const supabase = createSupabaseBrowser();
        if (!supabase) throw new Error("Supabase authentication is not configured.");

        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw new Error(`Unable to verify your sign-in: ${sessionError.message}`);
        if (!sessionData.session) {
          window.location.replace(`/login?next=${encodeURIComponent("/admin/messages")}`);
          return;
        }

        const response = await fetch("/api/admin/messages", {
          cache: "no-store",
          headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
        });
        const result: { messages?: ContactMessage[]; error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load contact messages.");
        if (!active) return;

        const loadedMessages = result.messages ?? [];
        setMessages(loadedMessages);
        setStatus(loadedMessages.length ? "" : "No contact messages have been received yet.");
      } catch (error) {
        if (active) setStatus(error instanceof Error ? error.message : "Unable to load contact messages.");
      }
    }

    void loadMessages();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  async function toggleRead(message: ContactMessage) {
    setUpdatingId(message.id);
    setStatus("");
    try {
      const supabase = createSupabaseBrowser();
      const { data: sessionData, error: sessionError } = await supabase?.auth.getSession() ?? { data: { session: null }, error: null };
      if (sessionError) throw new Error(`Unable to verify your sign-in: ${sessionError.message}`);
      if (!sessionData.session) throw new Error("Your session expired. Sign in again to update this message.");

      const response = await fetch("/api/admin/messages", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: JSON.stringify({ id: message.id, read: !message.read }),
      });
      const result: { message?: { id: string; read: boolean }; error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update message.");
      if (!result.message) throw new Error("The server did not return the updated message.");

      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, read: result.message!.read } : item));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to update message.");
    } finally {
      setUpdatingId("");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Inbox</p>
          <h1 className="mt-2 text-3xl font-bold">Contact Messages</h1>
          <p className="mt-2 text-sm text-slate-500">{messages.filter((message) => !message.read).length} unread</p>
        </div>
        <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold">
          Refresh messages
        </button>
      </div>

      {status && <p role={messages.length ? "status" : status.startsWith("No contact messages") ? "status" : "alert"} className="mt-6 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">{status}</p>}

      {messages.length > 0 && (
        <div className="mt-6 grid gap-4">
          {messages.map((message) => (
            <article key={message.id} className={`rounded-lg border bg-white p-5 ${message.read ? "border-slate-200" : "border-[#b09150]/60"}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{message.subject?.trim() || "Parish contact message"}</h2>
                    {!message.read && <span className="rounded-full bg-[#f3efe4] px-2.5 py-1 text-xs font-semibold text-[#80652f]">New</span>}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{message.name} · {formatReceivedAt(message.createdAt)}</p>
                </div>
                <button
                  type="button"
                  disabled={updatingId === message.id}
                  onClick={() => toggleRead(message)}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  {updatingId === message.id ? "Updating..." : message.read ? "Mark unread" : "Mark read"}
                </button>
              </div>
              <p className="mt-4 whitespace-pre-line leading-7 text-slate-700">{message.message}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-sm">
                <a href={`mailto:${message.email}`} className="font-medium text-[#0b1f3a] underline">{message.email}</a>
                {message.phone && <a href={`tel:${message.phone}`} className="text-slate-600 underline">{message.phone}</a>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
