"use client";

import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import { Plus } from "lucide-react";

type Priest = {
  id: string;
  fullName: string;
  title: string | null;
  position: string;
  photoUrl: string | null;
  biography: string | null;
  responsibilities: string | null;
  publicEmail: string | null;
  publicPhone: string | null;
};

type PriestDraft = {
  fullName: string;
  title: string;
  position: string;
  photoUrl: string;
  biography: string;
  responsibilities: string;
  publicEmail: string;
  publicPhone: string;
};

function createEmptyDraft(): PriestDraft {
  return {
    fullName: "",
    title: "",
    position: "Parish Priest",
    photoUrl: "",
    biography: "",
    responsibilities: "",
    publicEmail: "",
    publicPhone: "",
  };
}

export default function PriestManagement() {
  const [priests, setPriests] = useState<Priest[]>([]);
  const [draft, setDraft] = useState<PriestDraft>(createEmptyDraft);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [open, setOpen] = useState(false);
  const [editingPriestId, setEditingPriestId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("Loading clergy profiles...");

  useEffect(() => {
    let active = true;
    fetch("/api/priests", { cache: "no-store" })
      .then(async (response) => {
        const result: { priests?: Priest[]; error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load clergy profiles");
        return result.priests ?? [];
      })
      .then((result) => {
        if (active) {
          setPriests(result);
          setStatus("");
        }
      })
      .catch((error: unknown) => {
        if (active) setStatus(error instanceof Error ? error.message : "Unable to load clergy profiles");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!photoFile) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  function update(field: keyof PriestDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    if (file && file.size > 5 * 1024 * 1024) {
      setStatus("The priest photo must be smaller than 5 MB.");
      event.currentTarget.value = "";
      return;
    }
    setPhotoFile(file);
    setStatus("");
  }

  function closeForm() {
    setOpen(false);
    setEditingPriestId(null);
    setDraft(createEmptyDraft());
    setPhotoFile(null);
    setStatus("");
  }

  function openCreateForm() {
    setEditingPriestId(null);
    setDraft(createEmptyDraft());
    setPhotoFile(null);
    setOpen(true);
    setStatus("");
  }

  function openEditForm(priest: Priest) {
    setEditingPriestId(priest.id);
    setDraft({
      fullName: priest.fullName,
      title: priest.title ?? "",
      position: priest.position,
      photoUrl: priest.photoUrl ?? "",
      biography: priest.biography ?? "",
      responsibilities: priest.responsibilities ?? "",
      publicEmail: priest.publicEmail ?? "",
      publicPhone: priest.publicPhone ?? "",
    });
    setPhotoFile(null);
    setOpen(true);
    setStatus("");
  }

  async function savePriest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus(photoFile ? "Uploading photo and saving priest..." : editingPriestId ? "Updating priest profile..." : "Saving priest...");

    try {
      let photoUrl = draft.photoUrl;
      if (photoFile) {
        const formData = new FormData();
        formData.set("file", photoFile);
        const uploadResponse = await fetch("/api/media/priest-photo", { method: "POST", body: formData });
        const uploadResult: { url?: string; error?: string } = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploadResult.error || "Priest photo upload failed");
        if (!uploadResult.url) throw new Error("Cloudinary returned no priest photo URL");
        photoUrl = uploadResult.url;
      }

      const response = await fetch("/api/priests", {
        method: editingPriestId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, photoUrl, ...(editingPriestId ? { id: editingPriestId } : {}) }),
      });
      const result: { priest?: Priest; error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save priest profile");
      const savedPriest = result.priest;
      if (!savedPriest) throw new Error("The server did not return the saved priest profile");

      setPriests((current) => {
        const updated = editingPriestId
          ? current.map((priest) => priest.id === savedPriest.id ? savedPriest : priest)
          : [...current, savedPriest];
        return updated.sort((a, b) => a.fullName.localeCompare(b.fullName));
      });
      const successMessage = editingPriestId ? "Priest profile updated." : "Priest profile saved and published.";
      setEditingPriestId(null);
      setDraft(createEmptyDraft());
      setPhotoFile(null);
      setOpen(false);
      setStatus(successMessage);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to save priest profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Clergy</p>
          <h1 className="mt-2 text-3xl font-bold">Priests &amp; Clergy</h1>
        </div>
        <button type="button" onClick={openCreateForm} className="flex items-center gap-2 rounded-md bg-[#0b1f3a] px-4 py-3 text-sm font-bold text-white">
          <Plus size={18} /> Add Priest
        </button>
      </div>

      {status && !open && <p role="status" className="mt-5 text-sm text-slate-600">{status}</p>}

      {priests.length === 0 && !status ? (
        <div className="mt-8 rounded-lg border border-slate-200 bg-white p-8 text-center">
          <p className="font-bold">No clergy profiles</p>
          <p className="mt-2 text-sm text-slate-500">Add approved priest profiles and their photographs.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {priests.map((priest) => (
            <article key={priest.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              {priest.photoUrl ? (
                <img src={priest.photoUrl} alt={priest.fullName} className="h-56 w-full object-cover object-top" />
              ) : (
                <div className="grid h-56 place-items-center bg-slate-100 text-5xl font-bold text-slate-400" aria-label="No priest photo uploaded">
                  {priest.fullName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#a88a48]">{priest.position}</p>
                <h2 className="mt-2 text-xl font-bold">{[priest.title, priest.fullName].filter(Boolean).join(" ")}</h2>
                {priest.publicEmail && <p className="mt-2 text-sm text-slate-600">{priest.publicEmail}</p>}
                <button type="button" onClick={() => openEditForm(priest)} className="mt-4 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold">Edit Profile</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#07162a]/60 p-4">
          <form onSubmit={savePriest} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">{editingPriestId ? "Edit Priest Profile" : "Add Priest Profile"}</h2>
              <button type="button" aria-label="Close form" disabled={saving} onClick={closeForm} className="rounded px-2 text-2xl disabled:opacity-50">×</button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium">
                Full name
                <input required maxLength={160} value={draft.fullName} onChange={(event) => update("fullName", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Position
                <select value={draft.position} onChange={(event) => update("position", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5">
                  <option>Parish Priest</option>
                  <option>Resident Priest</option>
                  <option>Assistant Parish Priest</option>
                  <option>Visiting Priest</option>
                  <option>Other approved clergy</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Title
                <input maxLength={80} value={draft.title} onChange={(event) => update("title", event.target.value)} placeholder="e.g. Rev. Fr." className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Public email
                <input type="email" maxLength={160} value={draft.publicEmail} onChange={(event) => update("publicEmail", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Public phone
                <input maxLength={40} value={draft.publicPhone} onChange={(event) => update("publicPhone", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <div className="grid gap-2 sm:col-span-2">
                <label htmlFor="priest-photo" className="text-sm font-medium">Priest photograph</label>
                {(previewUrl || draft.photoUrl) && <img src={previewUrl || draft.photoUrl} alt="Priest photograph preview" className="h-48 w-40 rounded-md border border-slate-200 object-cover object-top" />}
                <input id="priest-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={saving} onChange={selectPhoto} className="block w-full max-w-md text-sm file:mr-4 file:rounded-md file:border-0 file:bg-[#0b1f3a] file:px-4 file:py-2.5 file:font-semibold file:text-white disabled:opacity-50" />
                <p className="text-xs text-slate-500">JPG, PNG, or WebP; maximum 5 MB. The photo appears on the public clergy page.</p>
              </div>
              <label className="grid gap-1 text-sm font-medium sm:col-span-2">
                Biography
                <textarea rows={4} maxLength={5000} value={draft.biography} onChange={(event) => update("biography", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="grid gap-1 text-sm font-medium sm:col-span-2">
                Parish responsibilities
                <textarea rows={3} maxLength={2000} value={draft.responsibilities} onChange={(event) => update("responsibilities", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button type="submit" disabled={saving} className="rounded-md bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
                {saving ? "Saving..." : editingPriestId ? "Update Priest" : "Save Priest"}
              </button>
              <button type="button" disabled={saving} onClick={closeForm} className="rounded-md px-4 py-2.5 text-sm font-medium">Cancel</button>
            </div>
            {status && <p role="status" className="mt-4 text-sm text-slate-600">{status}</p>}
          </form>
        </div>
      )}
    </div>
  );
}
