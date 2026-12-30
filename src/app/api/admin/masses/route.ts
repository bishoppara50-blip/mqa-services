import { and, eq, gte, inArray, lt, gt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { massSchedules } from "../../../../../db/schema";
import { requireContentAdmin } from "@/lib/content-admin";
import { getParishContentDatabase, massScheduleFields } from "@/lib/parish-content";
import { createSupabaseServer } from "@/lib/supabase";

const recordId = z.string().trim().min(1).max(100);
const clockTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const weekdays = z.array(z.number().int().min(0).max(6)).max(7);
const details = z.object({
  date: z.iso.date().nullable(),
  startTime: clockTime,
  endTime: clockTime,
  category: z.string().trim().min(1).max(100),
  language: z.string().trim().max(80).default("English"),
  notes: z.string().max(2000).default(""),
  published: z.boolean().default(true),
  days: weekdays.default([]),
});
const createSchedule = details.extend({
  priestId: z.string().trim().max(100).optional(),
  locationId: z.string().trim().max(100).optional(),
  repeatWeekly: z.boolean().default(false),
  endDate: z.iso.date().optional(),
  period: z.enum(["morning", "midday"]).optional(),
});
const editSchedule = details.extend({ id: recordId });

const invalid = (error: string) => Response.json({ error }, { status: 400 });
const notFound = () => Response.json({ error: "Mass schedule not found." }, { status: 404 });
const midnight = (date: string) => `${date}T00:00:00.000Z`;

async function priestIsBooked(db: Awaited<ReturnType<typeof getParishContentDatabase>>, priestId: string, dates: string[], start: string, end: string, id?: string) {
  const lastDay = new Date(dates[dates.length - 1]);
  lastDay.setUTCDate(lastDay.getUTCDate() + 1);
  const dateOnly = sql<string>`(${massSchedules.date} at time zone 'UTC')::date`;
  const [overlap] = await db.select({ id: massSchedules.id }).from(massSchedules).where(and(
    eq(massSchedules.priestId, priestId),
    gte(massSchedules.date, dates[0]),
    lt(massSchedules.date, lastDay.toISOString()),
    inArray(dateOnly, dates.map((date) => date.slice(0, 10))),
    lt(sql`left(${massSchedules.startTime}, 5)`, end),
    gt(sql`left(${massSchedules.endTime}, 5)`, start),
    id ? ne(massSchedules.id, id) : undefined,
  )).limit(1);
  return Boolean(overlap);
}

export async function GET(request: Request) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;
    const db = await getParishContentDatabase();
    const rows = await db.select(massScheduleFields).from(massSchedules)
      .orderBy(sql`${massSchedules.date} asc nulls first`, massSchedules.startTime, massSchedules.id);
    return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Unable to load Mass schedules." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;

    const parsed = createSchedule.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return invalid("Please complete the required schedule fields.");
    const { date, endDate, repeatWeekly, days, period, priestId, locationId, ...fields } = parsed.data;
    if (!date) return invalid("Choose a Mass date.");
    if (fields.endTime <= fields.startTime) return invalid("End time must be later than start time.");

    const dates = [];
    if (repeatWeekly) {
      if (!endDate || endDate < date) return invalid("Choose an end date on or after the first Mass date.");
      if ((Date.parse(endDate) - Date.parse(date)) / 86400000 > 366) return invalid("Weekly schedules can be created for up to one year.");
      if (!days.length || !period) return invalid("Choose at least one day and a morning or midday Mass.");
      for (const cursor = new Date(midnight(date)); cursor <= new Date(midnight(endDate)); cursor.setUTCDate(cursor.getUTCDate() + 1)) {
        if (days.includes(cursor.getUTCDay())) dates.push(cursor.toISOString());
      }
      if (!dates.length) return invalid("The selected days do not occur in the chosen date range.");
      fields.category = period === "morning" ? "Weekday Morning Mass" : "Weekday Midday Mass";
    } else {
      dates.push(midnight(date));
    }

    const db = await getParishContentDatabase();
    if (priestId || locationId) {
      const source = createSupabaseServer();
      if (!source) return Response.json({ error: "Unable to verify priest or location assignments." }, { status: 503 });
      const [priest, location] = await Promise.all([
        priestId ? source.from("Priest").select("id").eq("id", priestId).maybeSingle() : null,
        locationId ? source.from("MassLocation").select("id").eq("id", locationId).maybeSingle() : null,
      ]);
      if (priest?.error || location?.error) throw new Error("Unable to verify Mass assignments.");
      if ((priest && !priest.data) || (location && !location.data)) return invalid("The selected priest or location does not exist.");
    }

    if (priestId && await priestIsBooked(db, priestId, dates, fields.startTime, fields.endTime)) {
      return Response.json({ error: "This priest is already assigned during the selected time." }, { status: 409 });
    }
    await db.insert(massSchedules).values(dates.map((entryDate) => ({
      ...fields, date: entryDate, priestId: priestId || null, locationId: locationId || null,
    })));
    return Response.json({ success: true, created: dates.length }, { status: 201 });
  } catch {
    return Response.json({ error: "Unable to save the Mass schedule." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;
    const parsed = editSchedule.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return invalid("Please complete the required schedule fields.");

    const { id, date, days, ...fields } = parsed.data;
    if (fields.endTime <= fields.startTime) return invalid("End time must be later than start time.");
    const db = await getParishContentDatabase();
    const [current] = await db.select({ date: massSchedules.date, priestId: massSchedules.priestId })
      .from(massSchedules).where(eq(massSchedules.id, id));
    if (!current) return notFound();
    const regular = current.date === null;
    if (regular ? date !== null || !days.length : !date) {
      return invalid(regular ? "Choose at least one day for the regular Mass." : "Choose a Mass date.");
    }
    if (date && current.priestId && await priestIsBooked(db, current.priestId, [midnight(date)], fields.startTime, fields.endTime, id)) {
      return Response.json({ error: "This priest is already assigned during the selected time." }, { status: 409 });
    }
    const [updated] = await db.update(massSchedules).set({
      ...fields,
      date: date ? midnight(date) : null,
      days: regular ? [...new Set(days)].sort() : null,
      updatedAt: new Date().toISOString(),
    }).where(eq(massSchedules.id, id)).returning({ id: massSchedules.id });
    return updated ? Response.json({ success: true }) : notFound();
  } catch {
    return Response.json({ error: "Unable to update the Mass schedule." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;
    const parsed = z.object({ id: recordId }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return invalid("Provide a Mass schedule ID.");
    const db = await getParishContentDatabase();
    const [deleted] = await db.delete(massSchedules).where(eq(massSchedules.id, parsed.data.id))
      .returning({ id: massSchedules.id });
    return deleted ? Response.json({ success: true }) : notFound();
  } catch {
    return Response.json({ error: "Unable to delete the Mass schedule." }, { status: 500 });
  }
}
