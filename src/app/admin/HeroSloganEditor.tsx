"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { adminRequest } from "@/lib/admin-request";

const endpoint = "/api/admin/slogan";
type SloganSettings = { slogan: string | null };

export default function HeroSloganEditor() {
  const [settings, setSettings] = useState<SloganSettings | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const editButton = useRef<HTMLButtonElement>(null);
  const textField = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    adminRequest<SloganSettings>(endpoint, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setSettings(result);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Unable to load the homepage slogan.");
        }
      });
    return () => controller.abort();
  }, []);

  function endEdit() {
    setDraft(null);
    setError("");
    editButton.current?.focus();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft === null || saving) return;

    setSaving(true);
    setError("");
    try {
      const result = await adminRequest<SloganSettings>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ slogan: draft }),
      });
      setSettings(result);
      setSaved(true);
      endEdit();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save the homepage slogan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="hero-slogan-heading" className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
      <h2 id="hero-slogan-heading" className="font-bold">Homepage slogan</h2>
      {settings ? (
        <>
          <div className="mt-2 flex items-start gap-3">
            <p className="min-w-0 whitespace-pre-wrap wrap-anywhere py-1.5 text-sm text-slate-700">
              {settings.slogan || "No slogan set."}
            </p>
            <button
              ref={editButton}
              type="button"
              aria-expanded={draft !== null}
              onClick={() => {
                if (draft !== null) {
                  textField.current?.focus();
                  return;
                }
                setDraft(settings.slogan ?? "");
                setSaved(false);
              }}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold"
            >
              Edit
            </button>
          </div>
          {draft !== null && (
            <form onSubmit={save} className="mt-3 max-w-xl">
              <textarea
                autoFocus
                ref={textField}
                aria-labelledby="hero-slogan-heading"
                rows={2}
                value={draft}
                readOnly={saving}
                onChange={(event) => setDraft(event.target.value)}
                className="block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm"
              />
              <div className="mt-3 flex gap-2">
                <button type="submit" disabled={saving} className="rounded-md bg-[#0b1f3a] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Saving…" : "Save"}
                </button>
                <button type="button" disabled={saving} onClick={endEdit} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold disabled:opacity-50">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </>
      ) : !error && <p role="status" className="mt-2 text-sm text-slate-500">Loading slogan…</p>}
      {saved && <p role="status" className="mt-2 text-sm text-slate-600">Slogan saved.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  );
}
