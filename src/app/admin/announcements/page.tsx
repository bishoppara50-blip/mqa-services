"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase-browser";

type Announcement = {
  id: string;
  title: string;
  description: string;
  category: string;
  featured: boolean;
  publishAt: string | null;
};

const categories = [
  "General Announcement",
  "Parish Notice",
  "Liturgical Notice",
  "Youth Announcement",
  "Catholic Societies",
  "Emergency Notice",
  "Special Celebration",
];

function toLocalDateTimeInput(value: string | null) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function AnnouncementManagement() {
  const [open, setOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("Loading announcements...");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/announcements", { cache: "no-store" })
      .then(async (response) => {
        const result: { announcements?: Announcement[]; error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load announcements");
        return result.announcements ?? [];
      })
      .then((result) => {
        if (!active) return;
        setAnnouncements(result);
        setStatus(result.length ? "" : "No published announcements yet.");
      })
      .catch((error: unknown) => {
        if (active) setStatus(error instanceof Error ? error.message : "Unable to load announcements");
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const publishAt = new Date(String(formData.get("publishAt") ?? ""));
    if (Number.isNaN(publishAt.getTime())) {
      setStatus("Choose a valid publish date and time.");
      return;
    }

    setSaving(true);
    setStatus(editingAnnouncement ? "Updating announcement..." : "Saving announcement...");

    try {
      const supabase = createSupabaseBrowser();
      if (!supabase) throw new Error("Supabase is not configured in the app environment.");

      const { data: userResult, error: authError } = await supabase.auth.getUser();
      if (authError) throw new Error(`Unable to verify your sign-in: ${authError.message}`);
      if (!userResult.user) throw new Error("Sign in as an administrator before saving announcements.");

      const announcementData = {
        title: String(formData.get("title") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim(),
        category: String(formData.get("category") ?? ""),
        featured: formData.get("featured") === "on",
        publishAt: publishAt.toISOString(),
      };

      if (editingAnnouncement) {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw new Error(`Unable to verify your sign-in: ${sessionError.message}`);
        if (!sessionData.session) throw new Error("Your session expired. Sign in again to edit announcements.");

        const response = await fetch("/api/admin/announcements", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionData.session.access_token}`,
          },
          body: JSON.stringify({ id: editingAnnouncement.id, ...announcementData }),
        });
        const result: { announcement?: Announcement; error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to update announcement.");
        if (!result.announcement) throw new Error("The server did not return the updated announcement.");
        const updatedAnnouncement = result.announcement;

        setAnnouncements((current) => current.map((announcement) =>
          announcement.id === updatedAnnouncement.id ? updatedAnnouncement : announcement
        ));
        setOpen(false);
        setEditingAnnouncement(null);
        setStatus("Announcement updated successfully.");
        return;
      }

      const { data, error } = await supabase
        .from("Announcement")
        .insert({
          ...announcementData,
          priority: "NORMAL",
          status: "PUBLISHED",
        })
        .select("id,title,description,category,featured,publishAt")
        .single();

      if (error) {
        console.error("Unable to save announcement", error);
        if (error.code === "42501") {
          throw new Error("Supabase denied permission. Run supabase/migrations/008_announcements_permissions.sql in the Supabase SQL Editor.");
        }
        throw new Error(`Unable to save announcement (database error ${error.code ?? "unknown"}).`);
      }

      setAnnouncements((current) => [data, ...current]);
      setOpen(false);
      setEditingAnnouncement(null);
      setStatus("Announcement published successfully.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to save announcement");
    } finally {
      setSaving(false);
    }
  }

  function openCreateForm() {
    setEditingAnnouncement(null);
    setOpen(true);
    setStatus("");
  }

  function openEditForm(announcement: Announcement) {
    setEditingAnnouncement(announcement);
    setOpen(true);
    setStatus("");
  }

  function closeForm() {
    setOpen(false);
    setEditingAnnouncement(null);
    setStatus("");
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Publishing</p>
          <h1 className="mt-2 text-3xl font-bold">Announcements</h1>
        </div>
        <button type="button" onClick={openCreateForm} className="flex items-center gap-2 rounded-md bg-[#0b1f3a] px-4 py-3 text-sm font-bold text-white">
          <Plus size={18} /> New Announcement
        </button>
      </div>

      {status && !open && <p role="status" className="mt-5 text-sm text-slate-600">{status}</p>}
      {announcements.length > 0 && (
        <div className="mt-8 grid gap-4">
          {announcements.map((announcement) => (
            <article key={announcement.id} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#a88a48]">{announcement.category}</p>
                  <h2 className="mt-2 text-lg font-bold">{announcement.title}</h2>
                </div>
                {announcement.featured && <span className="rounded-full bg-[#f3efe4] px-3 py-1 text-xs font-semibold text-[#80652f]">Featured</span>}
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{announcement.description}</p>
              <button
                type="button"
                onClick={() => openEditForm(announcement)}
                className="mt-4 inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold"
              >
                <Pencil size={16} /> Edit Announcement
              </button>
            </article>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#07162a]/50 p-4">
          <form key={editingAnnouncement?.id ?? "new"} onSubmit={saveAnnouncement} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">{editingAnnouncement ? "Edit Announcement" : "Create Announcement"}</h2>
              <button type="button" disabled={saving} onClick={closeForm} aria-label="Close form">×</button>
            </div>
            <div className="mt-6 grid gap-4">
              <label className="grid gap-1 text-sm font-medium">
                Title
                <input required name="title" maxLength={180} defaultValue={editingAnnouncement?.title ?? ""} placeholder="Announcement title" className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Category
                <select name="category" defaultValue={editingAnnouncement?.category ?? categories[0]} className="rounded-md border border-slate-300 px-3 py-2.5">
                  {editingAnnouncement && !categories.includes(editingAnnouncement.category) && <option>{editingAnnouncement.category}</option>}
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Description
                <textarea required name="description" maxLength={10000} rows={5} defaultValue={editingAnnouncement?.description ?? ""} placeholder="Announcement details" className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Publish date and time
                <input required name="publishAt" type="datetime-local" defaultValue={toLocalDateTimeInput(editingAnnouncement?.publishAt ?? null)} className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input name="featured" type="checkbox" defaultChecked={editingAnnouncement?.featured ?? false} className="h-4 w-4 accent-[#0b1f3a]" />
                Feature this announcement
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" disabled={saving} onClick={closeForm} className="px-4 py-2.5 text-sm">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-md bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
                {saving ? "Saving..." : editingAnnouncement ? "Save Changes" : "Publish Announcement"}
              </button>
            </div>
            {status && <p role="status" className="mt-3 text-sm text-slate-600">{status}</p>}
          </form>
        </div>
      )}
    </div>
  );
}
