"use client";

import { useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import MassScheduleList, { type MassSchedule } from "@/components/MassScheduleList";

export default function MassManagement() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingMass, setEditingMass] = useState<MassSchedule | null>(null);
  const [saving, setSaving] = useState(false);
  const [repeatWeekly, setRepeatWeekly] = useState(false);

  function openCreateForm() {
    setEditingMass(null);
    setMessage("");
    setRepeatWeekly(false);
    setOpen(true);
  }

  function openEditForm(mass: MassSchedule) {
    setEditingMass(mass);
    setMessage("");
    setRepeatWeekly(false);
    setOpen(true);
  }

  function closeForm() {
    setOpen(false);
    setEditingMass(null);
    setMessage("");
    setRepeatWeekly(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("Saving...");
    const form = new FormData(event.currentTarget);
    const isWeekly = !editingMass && form.get("repeatWeekly") === "on";
    const period = String(form.get("period") ?? "");
    const payload = {
      date: String(form.get("date") ?? ""),
      startTime: String(form.get("startTime") ?? ""),
      endTime: String(form.get("endTime") ?? ""),
      category: isWeekly
        ? period === "morning" ? "Weekday Morning Mass" : "Weekday Midday Mass"
        : String(form.get("category") ?? ""),
      language: String(form.get("language") ?? "English"),
      notes: String(form.get("notes") ?? ""),
      priestId: String(form.get("priestId") ?? ""),
      locationId: String(form.get("locationId") ?? ""),
      repeatWeekly: isWeekly,
      days: isWeekly ? form.getAll("days").map((day) => Number(day)) : [],
      ...(isWeekly ? { endDate: String(form.get("endDate") ?? ""), period } : {}),
      ...(editingMass ? { id: editingMass.id } : {}),
    };

    try {
      const response = await fetch("/api/masses", {
        method: editingMass ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result: { error?: string; created?: number } = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save schedule.");
      const successMessage = editingMass
        ? "Mass schedule updated."
        : isWeekly
          ? `Weekly Mass scheduled for ${result.created ?? 0} dates.`
          : "Mass schedule published.";
      setOpen(false);
      setEditingMass(null);
      setMessage(successMessage);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save schedule.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Liturgical</p>
          <h1 className="mt-2 text-3xl font-bold">Mass Schedule</h1>
        </div>
        <button type="button" onClick={openCreateForm} className="flex items-center gap-2 rounded-md bg-[#0b1f3a] px-4 py-3 text-sm font-bold text-white">
          <Plus size={18} /> Add Mass
        </button>
      </div>
      {message && !open && <p role="status" className="mt-4 text-sm text-slate-600">{message}</p>}
      <div className="mt-8 rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 text-slate-400" size={17} />
            <input placeholder="Search schedules" className="w-full rounded-md border border-slate-200 py-2.5 pl-10 pr-3 text-sm" />
          </div>
          <input type="date" className="rounded-md border border-slate-200 px-3 py-2.5 text-sm" />
          <select className="rounded-md border border-slate-200 px-3 py-2.5 text-sm">
            <option>All categories</option>
            <option>Sunday Mass</option>
            <option>Daily Mass</option>
            <optgroup label="Weekday Mass">
              <option>Weekday Morning Mass</option>
              <option>Weekday Midday Mass</option>
            </optgroup>
            <option>Benediction</option>
            <option>Vigil Mass</option>
          </select>
        </div>
        <div className="p-4">
          <MassScheduleList refreshKey={refreshKey} onEdit={openEditForm} />
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#07162a]/50 p-4">
          <form key={editingMass?.id ?? "new-mass"} onSubmit={submit} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white p-6">
            <div className="flex justify-between">
              <h2 className="text-xl font-bold">{editingMass ? "Edit Mass Schedule" : "Create Mass Schedule"}</h2>
              <button type="button" disabled={saving} onClick={closeForm} aria-label="Close form">×</button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-sm">Date
                <input required name="date" type="date" defaultValue={editingMass?.date.slice(0, 10)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              {!editingMass && (
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <input name="repeatWeekly" type="checkbox" checked={repeatWeekly} onChange={(event) => setRepeatWeekly(event.target.checked)} className="h-4 w-4 accent-[#0b1f3a]" />
                  Repeat weekly on selected days
                </label>
              )}
              {repeatWeekly && !editingMass ? (
                <>
                  <label className="text-sm">Repeat until
                    <input required name="endDate" type="date" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5" />
                  </label>
                  <label className="text-sm">Mass time of day
                    <select required name="period" defaultValue="morning" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5">
                      <option value="morning">Morning Mass</option>
                      <option value="midday">Midday Mass</option>
                    </select>
                  </label>
                  <fieldset className="grid gap-2 sm:col-span-2">
                    <legend className="text-sm font-medium">Select days</legend>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {[["1", "Monday"], ["2", "Tuesday"], ["3", "Wednesday"], ["4", "Thursday"], ["5", "Friday"], ["6", "Saturday"], ["0", "Sunday"]].map(([value, day]) => (
                        <label key={value} className="flex items-center gap-2 text-sm">
                          <input type="checkbox" name="days" value={value} className="h-4 w-4 accent-[#0b1f3a]" />
                          {day}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </>
              ) : (
                <label className="text-sm">Category
                  <select name="category" defaultValue={editingMass?.category ?? "Daily Mass"} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5">
                    <option>Daily Mass</option>
                    <optgroup label="Weekday Mass">
                      <option>Weekday Morning Mass</option>
                      <option>Weekday Midday Mass</option>
                    </optgroup>
                    <option>Benediction</option>
                    <option>Sunday Mass</option>
                    <option>Vigil Mass</option>
                    <option>Wedding Mass</option>
                    <option>Funeral Mass</option>
                    <option>Thanksgiving Mass</option>
                    <option>Special Liturgical Celebration</option>
                  </select>
                </label>
              )}
              <label className="text-sm">Start time
                <input required name="startTime" type="time" defaultValue={editingMass?.startTime.slice(0, 5)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="text-sm">End time
                <input required name="endTime" type="time" defaultValue={editingMass?.endTime.slice(0, 5)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              <label className="text-sm">Language
                <input name="language" maxLength={80} defaultValue={editingMass?.language ?? "English"} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
              {!editingMass && (
                <>
                  <label className="text-sm">Priest ID
                    <input name="priestId" placeholder="Optional" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5" />
                  </label>
                  <label className="text-sm">Location
                    <select name="locationId" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5">
                      <option value="">Main Church</option>
                    </select>
                  </label>
                </>
              )}
              <label className="text-sm sm:col-span-2">Notes
                <textarea name="notes" rows={3} defaultValue={editingMass?.notes ?? ""} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5" />
              </label>
            </div>
            {editingMass && <p className="mt-4 text-xs text-slate-500">The existing priest and location assignments will be kept. Editing a weekly entry changes only this date.</p>}
            {!editingMass && <p className="mt-4 text-xs text-slate-500">{repeatWeekly ? "Each selected day is saved separately. Create a second schedule for another Mass time; leave Saturday unselected for Midday Mass." : "Saving publishes this schedule to the public Mass page."}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" disabled={saving} onClick={closeForm} className="px-4 py-2.5 text-sm">Cancel</button>
              <button disabled={saving} className="rounded-md bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
                {saving ? "Saving..." : editingMass ? "Update Schedule" : "Publish Schedule"}
              </button>
            </div>
            {message && <p role="status" className="mt-3 text-sm">{message}</p>}
          </form>
        </div>
      )}
    </div>
  );
}
