"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createSupabaseBrowser } from "@/lib/supabase-browser";
import { getLiturgicalCycles, getParishDateInputValue } from "@/lib/dates";

type ReadingSourceType = "api" | "manual";

type ReadingForm = {
  date: string;
  season: string;
  liturgicalColor: string;
  liturgicalYear: string;
  celebration: string;
  firstReading: string;
  psalm: string;
  secondReading: string;
  acclamation: string;
  gospel: string;
  reflection: string;
  saintOfTheDay: string;
  source: string;
  sourceLink: string;
  attribution: string;
  contentType: "references" | "text";
  published: boolean;
};

type SavedReading = {
  id: string;
  date: string;
  season: string;
  liturgicalColor: string | null;
  liturgicalYear: string | null;
  celebration: string | null;
  firstReading: string | null;
  psalm: string | null;
  secondReading: string | null;
  acclamation: string | null;
  gospel: string | null;
  reflection: string | null;
  saintOfTheDay: string | null;
  source: string | null;
  sourceLink: string | null;
  attribution: string | null;
  sourceType: ReadingSourceType;
  contentType: "references" | "text";
  published: boolean;
};

type ApiPreview = Omit<SavedReading, "id">;

function createEmptyReading(date = ""): ReadingForm {
  const cycles = date ? getLiturgicalCycles(date) : null;
  return {
    date,
    season: "Ordinary Time",
    liturgicalColor: "",
    liturgicalYear: cycles?.sundayYear ?? "",
    celebration: "",
    firstReading: "",
    psalm: "",
    secondReading: "",
    acclamation: "",
    gospel: "",
    reflection: "",
    saintOfTheDay: "",
    source: "",
    sourceLink: "",
    attribution: "",
    contentType: "text",
    published: true,
  };
}

async function getAdminAuthorization() {
  const supabase = createSupabaseBrowser();
  if (!supabase) throw new Error("Supabase authentication is not configured.");
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(`Unable to verify your sign-in: ${error.message}`);
  if (!data.session) throw new Error("Your session expired. Sign in again.");
  return `Bearer ${data.session.access_token}`;
}

export default function ReadingsManagement() {
  const [reading, setReading] = useState<ReadingForm>(() => createEmptyReading(getParishDateInputValue()));
  const [savedReadings, setSavedReadings] = useState<SavedReading[]>([]);
  const [status, setStatus] = useState("");
  const [listStatus, setListStatus] = useState("Loading saved readings...");
  const [saving, setSaving] = useState(false);
  const [editingReadingId, setEditingReadingId] = useState<string | null>(null);
  const [editingSourceType, setEditingSourceType] = useState<ReadingSourceType | null>(null);
  const [apiPreview, setApiPreview] = useState<ApiPreview | null>(null);
  const [apiPreviewPublished, setApiPreviewPublished] = useState(false);
  const [apiStatus, setApiStatus] = useState("");
  const [apiBusy, setApiBusy] = useState<"preview" | "publish" | null>(null);
  const [listRefreshKey, setListRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadReadings() {
      try {
        const authorization = await getAdminAuthorization();
        const response = await fetch("/api/readings?list=1", {
          cache: "no-store",
          headers: { Authorization: authorization },
        });
        const result: { readings?: SavedReading[]; error?: string } = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load saved readings.");
        if (!active) return;
        const loadedReadings = result.readings ?? [];
        setSavedReadings(loadedReadings);
        setListStatus(loadedReadings.length ? "" : "No readings have been saved yet.");
      } catch (error) {
        if (active) setListStatus(error instanceof Error ? error.message : "Unable to load saved readings.");
      }
    }

    void loadReadings();
    return () => {
      active = false;
    };
  }, [listRefreshKey]);

  function update(field: keyof ReadingForm, value: string | boolean) {
    if (field === "date" && typeof value === "string") {
      setReading((current) => ({
        ...current,
        date: value,
        liturgicalYear: value ? getLiturgicalCycles(value).sundayYear : "",
      }));
      return;
    }
    setReading((current) => ({ ...current, [field]: value }));
  }

  async function saveReading(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus(editingReadingId ? "Updating reading..." : "Saving reading...");

    try {
      const authorization = await getAdminAuthorization();
      const response = await fetch("/api/readings", {
        method: editingReadingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Authorization: authorization },
        body: JSON.stringify({ ...reading, ...(editingReadingId ? { id: editingReadingId } : {}) }),
      });
      const result: { reading?: SavedReading; error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save reading.");
      if (!result.reading) throw new Error("The server did not return the saved reading.");

      setStatus(editingReadingId ? "Reading updated and saved as a manual reading." : reading.published ? "Reading published successfully." : "Reading saved as a draft.");
      setEditingReadingId(null);
      setEditingSourceType(null);
      setReading(createEmptyReading(getParishDateInputValue()));
      setListRefreshKey((key) => key + 1);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to save reading.");
    } finally {
      setSaving(false);
    }
  }

  async function loadApiReading(action: "preview" | "publish") {
    if (!reading.date) {
      setApiStatus("Select a reading date first.");
      return;
    }
    setApiBusy(action);
    setApiStatus(action === "preview" ? "Fetching a fresh API preview..." : "Refreshing and publishing API references...");

    try {
      const authorization = await getAdminAuthorization();
      const response = await fetch("/api/admin/readings/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: authorization },
        body: JSON.stringify({ date: reading.date, action }),
      });
      const result: { reading?: ApiPreview; error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to retrieve readings from the API.");
      if (!result.reading) throw new Error("The readings API returned no usable preview.");

      setApiPreview(result.reading);
      setApiPreviewPublished(action === "publish");
      setApiStatus(action === "preview"
        ? "Preview loaded. Check the references and local calendar before publishing."
        : "API references published. Any later manual edit is protected from API refreshes.");
      if (action === "publish") setListRefreshKey((key) => key + 1);
    } catch (error) {
      setApiStatus(error instanceof Error ? error.message : "Unable to retrieve readings from the API.");
    } finally {
      setApiBusy(null);
    }
  }

  function editSavedReading(saved: SavedReading) {
    setReading({
      date: saved.date.slice(0, 10),
      season: saved.season,
      liturgicalColor: saved.liturgicalColor ?? "",
      liturgicalYear: getLiturgicalCycles(saved.date.slice(0, 10)).sundayYear,
      celebration: saved.celebration ?? "",
      firstReading: saved.firstReading ?? "",
      psalm: saved.psalm ?? "",
      secondReading: saved.secondReading ?? "",
      acclamation: saved.acclamation ?? "",
      gospel: saved.gospel ?? "",
      reflection: saved.reflection ?? "",
      saintOfTheDay: saved.saintOfTheDay ?? "",
      source: saved.source ?? "",
      sourceLink: saved.sourceLink ?? "",
      attribution: saved.attribution ?? "",
      contentType: saved.contentType,
      published: saved.published,
    });
    setEditingReadingId(saved.id);
    setEditingSourceType(saved.sourceType);
    setStatus(`Editing the reading for ${saved.date.slice(0, 10)}.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setReading(createEmptyReading(getParishDateInputValue()));
    setEditingReadingId(null);
    setEditingSourceType(null);
    setStatus("");
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Liturgical</p>
      <h1 className="mt-2 text-3xl font-bold">Daily Readings</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
        Preview daily Scripture references from the connected API, then publish them or manage parish-approved manual readings. The API does not provide complete reading passages or a Nigeria-specific calendar.
      </p>

      <section className="mt-7 rounded-lg border border-[#d7b56d]/50 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#0b1f3a]">Automatic API readings</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">The source returns Scripture references and season; feast details are optional. No API key is needed.</p>
          </div>
          <span className="w-fit rounded-full bg-[#f3efe4] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#80652f]">References only</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={apiBusy !== null || !reading.date} onClick={() => void loadApiReading("preview")} className="rounded-md border border-[#0b1f3a] px-4 py-2.5 text-sm font-bold text-[#0b1f3a] disabled:opacity-50">
            {apiBusy === "preview" ? "Loading preview..." : "Refresh API preview"}
          </button>
          <button type="button" disabled={apiBusy !== null || apiPreview?.date !== reading.date} onClick={() => void loadApiReading("publish")} className="rounded-md bg-[#0b1f3a] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            {apiBusy === "publish" ? "Publishing..." : "Publish API references"}
          </button>
        </div>
        {apiStatus && <p role="status" className="mt-3 text-sm text-slate-600">{apiStatus}</p>}
        {apiPreview && (
          <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-[#0b1f3a]">Preview for {apiPreview.date}</h3>
                <p className="mt-1 text-sm text-slate-600">{[apiPreview.season, getLiturgicalCycles(apiPreview.date).sundayYear, `Weekday cycle ${getLiturgicalCycles(apiPreview.date).weekdayCycle}`, apiPreview.celebration].filter(Boolean).join(" · ") || "No celebration details supplied"}</p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">{apiPreviewPublished ? "Published" : "Preview only"}</span>
            </div>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              {[
                ["First Reading", apiPreview.firstReading],
                ["Responsorial Psalm", apiPreview.psalm],
                ["Second Reading", apiPreview.secondReading],
                ["Gospel", apiPreview.gospel],
              ].filter((entry): entry is [string, string] => Boolean(entry[1]?.trim())).map(([label, reference]) => (
                <div key={label} className="rounded-md bg-white p-3">
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#987a3f]">{label}</dt>
                  <dd className="mt-1 font-semibold text-slate-800">{reference}</dd>
                </div>
              ))}
            </dl>
            {apiPreview.sourceLink && <a href={apiPreview.sourceLink} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-semibold text-[#0b1f3a] underline">Open source reading page</a>}
            <p className="mt-3 text-xs leading-5 text-slate-500">{apiPreview.attribution}</p>
          </div>
        )}
      </section>

      <form onSubmit={saveReading} className="mt-7 grid gap-6 rounded-lg border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-xl font-bold">{editingReadingId ? "Edit Reading" : "Add Manual Reading"}</h2>
          {editingSourceType === "api" && <p className="mt-2 text-sm text-[#80652f]">Saving an edit will mark this entry as a manual correction, protecting it from future API refreshes.</p>}
          {editingSourceType === "manual" && <p className="mt-2 text-sm text-[#80652f]">This manual reading is protected from API refreshes.</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">
            Reading date
            <input required type="date" value={reading.date} onChange={(event) => update("date", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Liturgical season
            <select required value={reading.season} onChange={(event) => update("season", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5">
              <option>Advent</option>
              <option>Christmas</option>
              <option>Ordinary Time</option>
              <option>Lent</option>
              <option>Easter</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Reading content type
            <select required value={reading.contentType} onChange={(event) => update("contentType", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5">
              <option value="text">Full reading text</option>
              <option value="references">Bible references only</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Sunday lectionary year (automatic)
            <input readOnly value={reading.liturgicalYear} className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2.5" />
            {reading.date && <span className="text-xs font-normal text-slate-500">Weekday cycle {getLiturgicalCycles(reading.date).weekdayCycle}; both values update from the selected date.</span>}
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Liturgical colour
            <input maxLength={40} value={reading.liturgicalColor} onChange={(event) => update("liturgicalColor", event.target.value)} placeholder="e.g. Green" className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Celebration, feast, or solemnity
            <input maxLength={160} value={reading.celebration} onChange={(event) => update("celebration", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            First Reading
            <textarea rows={4} maxLength={8000} value={reading.firstReading} onChange={(event) => update("firstReading", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Responsorial Psalm
            <textarea rows={4} maxLength={8000} value={reading.psalm} onChange={(event) => update("psalm", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Second Reading (if applicable)
            <textarea rows={4} maxLength={8000} value={reading.secondReading} onChange={(event) => update("secondReading", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Gospel Acclamation
            <textarea rows={3} maxLength={8000} value={reading.acclamation} onChange={(event) => update("acclamation", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Gospel
            <textarea rows={5} maxLength={12000} value={reading.gospel} onChange={(event) => update("gospel", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Reflection
            <textarea rows={5} maxLength={8000} value={reading.reflection} onChange={(event) => update("reflection", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Saint of the day
            <input maxLength={160} value={reading.saintOfTheDay} onChange={(event) => update("saintOfTheDay", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Source / citation
            <input maxLength={500} value={reading.source} onChange={(event) => update("source", event.target.value)} placeholder="Authorized source and citation" className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Source link (HTTPS)
            <input type="url" maxLength={1000} value={reading.sourceLink} onChange={(event) => update("sourceLink", event.target.value)} placeholder="https://..." className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Attribution
            <input maxLength={500} value={reading.attribution} onChange={(event) => update("attribution", event.target.value)} className="rounded-md border border-slate-300 px-3 py-2.5" />
          </label>
        </div>
        <label className="flex items-center gap-3 text-sm font-medium">
          <input type="checkbox" checked={reading.published} onChange={(event) => update("published", event.target.checked)} className="h-4 w-4 accent-[#0b1f3a]" />
          Publish this reading on the public Daily Readings page
        </label>
        <p className="text-xs leading-5 text-slate-500">The API does not supply full Bible passages. Enter any additional text only from an authorized source, and include required attribution.</p>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="rounded-md bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            {saving ? "Saving..." : editingReadingId ? "Save Manual Correction" : reading.published ? "Publish Manual Reading" : "Save Draft"}
          </button>
          {editingReadingId && <button type="button" disabled={saving} onClick={cancelEditing} className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-bold">Cancel edit</button>}
        </div>
        {status && <p role="status" className="text-sm text-slate-600">{status}</p>}
      </form>

      <section className="mt-10 rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold">Saved Readings</h2>
        <p className="mt-1 text-sm text-slate-500">Manual edits are retained as protected corrections and are never overwritten by the API.</p>
        {listStatus && <p role={savedReadings.length ? "status" : "alert"} className="mt-4 text-sm text-slate-600">{listStatus}</p>}
        {savedReadings.length > 0 && (
          <div className="mt-5 grid gap-3">
            {savedReadings.map((saved) => (
              <article key={saved.id} className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 p-4">
                <div>
                  <p className="font-semibold">{saved.date.slice(0, 10)} · {saved.season}</p>
                  {saved.celebration && <p className="mt-1 text-sm text-slate-500">{saved.celebration}</p>}
                  <p className="mt-1 text-xs text-slate-500">{getLiturgicalCycles(saved.date.slice(0, 10)).sundayYear} · Weekday cycle {getLiturgicalCycles(saved.date.slice(0, 10)).weekdayCycle}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[#80652f]">
                    {saved.sourceType === "api" ? "API references" : "Manual"} · {saved.published ? "Published" : "Draft"}
                  </p>
                </div>
                <button type="button" onClick={() => editSavedReading(saved)} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">Edit Reading</button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
