import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

const schema = z.object({
  date: z.string().date(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  category: z.string().trim().min(1),
  language: z.string().trim().max(80).optional().default("English"),
  priestId: z.string().trim().optional().or(z.literal("")),
  locationId: z.string().trim().optional().or(z.literal("")),
  notes: z.string().max(2000).optional().default(""),
  repeatWeekly: z.boolean().default(false),
  days: z.array(z.number().int().min(0).max(6)).optional().default([]),
  endDate: z.string().date().optional(),
  period: z.enum(["morning", "midday"]).optional(),
  published: z.boolean().optional().default(false),
});

const updateSchema = schema.omit({
  priestId: true,
  locationId: true,
  repeatWeekly: true,
  days: true,
  endDate: true,
  period: true,
}).extend({
  id: z.string().trim().min(1).max(100),
});

export async function GET() {
  const supabase = createSupabasePublicServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  const { data, error } = await supabase
    .from("MassSchedule")
    .select("id,date,startTime,endTime,category,language,notes")
    .eq("published", true)
    .order("date", { ascending: true })
    .order("startTime", { ascending: true })
    .limit(100);
  if (error) {
    console.error("Unable to load published Mass schedules", error);
    if (error.code === "42501") {
      return NextResponse.json({ error: "Public read access is missing. Run the SELECT grant for anon in supabase/migrations/002_mass_schedule_service_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: "Unable to load Mass schedules" }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Please complete the required schedule fields" }, { status: 400 });
  if (parsed.data.endTime <= parsed.data.startTime) return NextResponse.json({ error: "End time must be later than start time" }, { status: 400 });

  const { date, endDate, repeatWeekly, days, period } = parsed.data;
  const scheduledDates: string[] = [];
  if (repeatWeekly) {
    if (!endDate || endDate < date) {
      return NextResponse.json({ error: "Choose an end date on or after the first Mass date" }, { status: 400 });
    }
    if ((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86400000 > 366) {
      return NextResponse.json({ error: "Weekly schedules can be created for up to one year at a time" }, { status: 400 });
    }
    if (days.length === 0 || !period) {
      return NextResponse.json({ error: "Choose at least one weekday and a morning or afternoon Mass" }, { status: 400 });
    }

    const selectedDays = new Set(days);
    for (let cursor = new Date(`${date}T00:00:00.000Z`); cursor <= new Date(`${endDate}T00:00:00.000Z`); cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      if (selectedDays.has(cursor.getUTCDay())) scheduledDates.push(cursor.toISOString().slice(0, 10));
    }
    if (scheduledDates.length === 0) {
      return NextResponse.json({ error: "The selected weekdays do not occur in the chosen date range" }, { status: 400 });
    }
  } else {
    scheduledDates.push(date);
  }

  const supabase = createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  if (parsed.data.priestId) {
    const { data: assignments, error: conflictError } = await supabase
      .from("MassSchedule")
      .select("id,date")
      .eq("priestId", parsed.data.priestId)
      .gte("date", `${scheduledDates[0]}T00:00:00.000Z`)
      .lte("date", `${scheduledDates[scheduledDates.length - 1]}T23:59:59.999Z`)
      .lt("startTime", parsed.data.endTime)
      .gt("endTime", parsed.data.startTime);
    if (conflictError) {
      console.error("Unable to check Mass scheduling conflicts", conflictError);
      return NextResponse.json({ error: "Unable to verify priest availability. Please try again." }, { status: 500 });
    }
    const scheduledDateSet = new Set(scheduledDates);
    const hasConflict = assignments?.some((assignment) => scheduledDateSet.has(String(assignment.date).slice(0, 10)));
    if (hasConflict) return NextResponse.json({ error: "Scheduling conflict: this priest is already assigned during the selected time" }, { status: 409 });
  }
  const { priestId, locationId } = parsed.data;
  const category = repeatWeekly
    ? period === "morning" ? "Weekday Morning Mass" : "Weekday Midday Mass"
    : parsed.data.category;
  const rows = scheduledDates.map((scheduledDate) => ({
    startTime: parsed.data.startTime,
    endTime: parsed.data.endTime,
    language: parsed.data.language,
    notes: parsed.data.notes,
    category,
    date: scheduledDate,
    ...(priestId ? { priestId } : {}),
    ...(locationId ? { locationId } : {}),
    published: true,
  }));
  const { error } = await supabase.from("MassSchedule").insert(rows);
  if (error) {
    console.error("Unable to save Mass schedule", error);
    if (error.code === "23503") {
      return NextResponse.json({ error: "The selected priest or location does not exist. Leave optional fields blank or choose a saved record." }, { status: 400 });
    }
    if (error.code === "42501") {
      return NextResponse.json({ error: "Supabase denied permission to save this schedule. Run the SQL in supabase/migrations/002_mass_schedule_service_permissions.sql in your Supabase SQL Editor, then try again." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to save schedule (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  return NextResponse.json({ success: true, created: rows.length });
}

export async function PUT(request: Request) {
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete the required schedule fields" }, { status: 400 });
  }
  if (parsed.data.endTime <= parsed.data.startTime) {
    return NextResponse.json({ error: "End time must be later than start time" }, { status: 400 });
  }

  const supabase = createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });

  const { id, ...schedule } = parsed.data;
  const { data: current, error: currentError } = await supabase
    .from("MassSchedule")
    .select("id,priestId")
    .eq("id", id)
    .maybeSingle();

  if (currentError) {
    console.error("Unable to load Mass schedule for editing", currentError);
    return NextResponse.json({ error: "Unable to load this Mass schedule for editing." }, { status: 500 });
  }
  if (!current) return NextResponse.json({ error: "Mass schedule not found" }, { status: 404 });

  if (current.priestId) {
    const { data: conflicts, error: conflictError } = await supabase
      .from("MassSchedule")
      .select("id")
      .eq("priestId", current.priestId)
      .eq("date", schedule.date)
      .lt("startTime", schedule.endTime)
      .gt("endTime", schedule.startTime)
      .neq("id", id);

    if (conflictError) {
      console.error("Unable to check Mass scheduling conflicts", conflictError);
      return NextResponse.json({ error: "Unable to verify priest availability. Please try again." }, { status: 500 });
    }
    if (conflicts?.length) {
      return NextResponse.json({ error: "Scheduling conflict: this priest is already assigned during the selected time" }, { status: 409 });
    }
  }

  const { data, error } = await supabase
    .from("MassSchedule")
    .update({
      ...schedule,
      date: schedule.date,
      published: true,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Unable to update Mass schedule", error);
    return NextResponse.json({ error: `Unable to update schedule (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Mass schedule not found" }, { status: 404 });

  return NextResponse.json({ success: true });
}
