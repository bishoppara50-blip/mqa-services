"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createSupabaseBrowser } from "@/lib/supabase-browser";
import { getLiturgicalCycles, getParishDateInputValue } from "@/lib/dates";

import { universalisMassUrl, type UniversalisReadings } from "@/lib/universalis";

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
  contentType: "references" | "text";
  published: boolean;
};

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
  const [apiPreview, setApiPreview] = useState<UniversalisReadings | null>(null);
  const [apiStatus, setApiStatus] = useState("");
  const [apiBusy, setApiBusy] = useState(false);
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
      setReading(createEmptyReading(getParishDateInputValue()));
      setListRefreshKey((key) => key + 1);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to save reading.");
    } finally {
      setSaving(false);
    }
  }

  async function loadApiReading() {
    if (!reading.date) return;
    setApiBusy(true);
    setApiPreview(null);
    setApiStatus("Loading the Universalis preview…");
    try {
      const authorization = await getAdminAuthorization();
      const response = await fetch("/api/admin/readings/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: authorization },
        body: JSON.stringify({ date: reading.date }),
      });
      const result: { reading?: UniversalisReadings; error?: string } = await response.json();
      if (!response.ok || !result.reading) throw new Error(result.error || "Unable to load the Universalis preview.");
      setApiPreview(result.reading);
      setApiStatus("");
    } catch (error) {
      setApiStatus(error instanceof Error ? error.message : "Unable to load the Universalis preview.");
    } finally {
      setApiBusy(false);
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
    setStatus(`Editing the reading for ${saved.date.slice(0, 10)}.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setReading(createEmptyReading(getParishDateInputValue()));
    setEditingReadingId(null);
    setStatus("");
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Liturgical</p>
      <h1 className="mt-2 text-3xl font-bold">Daily Readings</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
        The public page loads the readings for the selected date from Universalis Africa–Nigeria. Published parish reflections appear with the readings.
      </p>

      <section className="mt-7 rounded-lg border border-[#d7b56d]/50 bg-white p-5 sm:p-6">
        <h2 className="text-xl font-bold text-[#0b1f3a]">Universalis preview</h2>
        <p className="mt-1 text-sm text-slate-600">Preview the Scripture references for the date selected in the form below.</p>
        <button type="button" disabled={apiBusy || !reading.date} onClick={loadApiReading} className="mt-4 rounded-md border border-[#0b1f3a] px-4 py-2.5 text-sm font-bold text-[#0b1f3a] disabled:opacity-50">
          {apiBusy ? "Loading preview…" : "Refresh preview"}
        </button>
        {apiStatus && <p role="status" className="mt-3 text-sm text-slate-600">{apiStatus}</p>}
        {apiPreview?.date === reading.date && (
          <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
            <h3 className="font-semibold text-[#0b1f3a]">{apiPreview.celebration || apiPreview.date}</h3>
            {apiPreview.services.map(({ name, sections }, index) => (
              <div key={index} className="mt-3">
                {name && <p className="text-sm font-medium text-slate-600">{name}</p>}
                <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                  {sections.filter(({ reference }) => reference).map(({ title, reference }, sectionIndex) => (
                    <div key={sectionIndex} className="rounded-md bg-white p-3">
                      <dt className="text-xs font-bold uppercase tracking-wide text-[#987a3f]">{title}</dt>
                      <dd className="mt-1 font-semibold text-slate-800">{reference}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            <a href={universalisMassUrl(apiPreview.date)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-[#0b1f3a] underline">Open on Universalis</a>
          </div>
        )}
      </section>

      <form onSubmit={saveReading} className="mt-7 grid gap-6 rounded-lg border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-xl font-bold">{editingReadingId ? "Edit Reading" : "Add Manual Reading"}</h2>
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
        <p className="text-xs leading-5 text-slate-500">Manual Scripture entries are kept in the parish archive. The reflection is the only field from this form displayed on the public readings page.</p>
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
        <p className="mt-1 text-sm text-slate-500">Saved parish entries and reflections.</p>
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
                    {saved.published ? "Published" : "Draft"}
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
