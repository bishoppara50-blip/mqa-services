"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { adminRequest } from "@/lib/admin-request";
import { notifyContentUpdate } from "@/lib/content-updates";

type Announcement = {
  id: string;
  title: string;
  description: string;
  category: string;
  featured: boolean;
  publishAt: string | null;
  expiresAt: string | null;
  status: string;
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
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function AnnouncementManagement() {
  const [open, setOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("Loading announcements...");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pendingId, setPendingId] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    adminRequest<{ announcements: Announcement[] }>("/api/admin/announcements", { signal: controller.signal })
      .then(({ announcements }) => {
        if (controller.signal.aborted) return;
        setAnnouncements(announcements);
        setLoadError("");
        setStatus((current) => current === "Loading announcements..." ? "" : current);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : "Unable to load announcements.");
      });
    return () => controller.abort();
  }, [refreshKey]);

  async function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    setStatus("Saving announcement...");
    try {
      const publishAt = String(formData.get("publishAt") ?? "");
      const expiresAt = String(formData.get("expiresAt") ?? "");
      await adminRequest("/api/admin/announcements", {
        method: editingAnnouncement ? "PATCH" : "POST",
        body: JSON.stringify({
          id: editingAnnouncement?.id,
          title: formData.get("title"),
          description: formData.get("description"),
          category: formData.get("category"),
          featured: formData.get("featured") === "on",
          publishAt: publishAt ? new Date(publishAt).toISOString() : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          status: formData.get("status"),
        }),
      });
      setOpen(false);
      setEditingAnnouncement(null);
      setStatus(editingAnnouncement ? "Announcement updated." : "Announcement saved.");
      setRefreshKey((key) => key + 1);
      notifyContentUpdate("announcements");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to save the announcement.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAnnouncement(announcement: Announcement) {
    if (!window.confirm(`Delete “${announcement.title}”?`)) return;
    setPendingId(announcement.id);
    setStatus("");
    try {
      await adminRequest("/api/admin/announcements", { method: "DELETE", body: JSON.stringify({ id: announcement.id }) });
      setStatus("Announcement deleted.");
      setRefreshKey((key) => key + 1);
      notifyContentUpdate("announcements");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to delete the announcement.");
    } finally {
      setPendingId("");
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
      {loadError && <p role="alert" className="mt-5 text-sm text-red-700">{loadError}</p>}
      {!loadError && !status && announcements.length === 0 && <p className="mt-5 text-sm text-slate-600">No announcements yet.</p>}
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
              {announcement.status !== "PUBLISHED" && <p className="mt-2 text-xs capitalize text-slate-500">{announcement.status.toLowerCase()}</p>}
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{announcement.description}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" disabled={Boolean(pendingId)} onClick={() => openEditForm(announcement)} className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-50">
                  <Pencil size={16} /> Edit Announcement
                </button>
                <button type="button" disabled={Boolean(pendingId)} onClick={() => deleteAnnouncement(announcement)} className="inline-flex items-center gap-2 rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
                  <Trash2 size={16} /> {pendingId === announcement.id ? "Deleting…" : "Delete"}
                </button>
              </div>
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
                <input name="publishAt" type="datetime-local" defaultValue={toLocalDateTimeInput(editingAnnouncement ? editingAnnouncement.publishAt : new Date().toISOString())} className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium">
                  Expiry date and time
                  <input name="expiresAt" type="datetime-local" defaultValue={toLocalDateTimeInput(editingAnnouncement?.expiresAt ?? null)} className="rounded-md border border-slate-300 px-3 py-2.5" />
                </label>
                <label className="grid gap-1 text-sm font-medium">
                  Status
                  <select name="status" defaultValue={editingAnnouncement?.status ?? "PUBLISHED"} className="rounded-md border border-slate-300 px-3 py-2.5">
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input name="featured" type="checkbox" defaultChecked={editingAnnouncement?.featured ?? false} className="h-4 w-4 accent-[#0b1f3a]" />
                Feature this announcement
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" disabled={saving} onClick={closeForm} className="px-4 py-2.5 text-sm">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-md bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
                {saving ? "Saving..." : editingAnnouncement ? "Save Changes" : "Save Announcement"}
              </button>
            </div>
            {status && <p role="status" className="mt-3 text-sm text-slate-600">{status}</p>}
          </form>
        </div>
      )}
    </div>
  );
}
