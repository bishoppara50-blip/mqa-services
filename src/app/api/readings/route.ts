import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdminDatabase } from "@/lib/admin-auth";
import { fetchDailyReadings } from "@/lib/daily-readings-api";
import { getLiturgicalCycles, getParishDateInputValue } from "@/lib/dates";
import { createSupabasePublicServer } from "@/lib/supabase";

const optionalText = (maxLength: number) => z.string().trim().max(maxLength).optional().default("");
const optionalHttpsUrl = z.string().trim().max(1000).refine((value) => {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Use a valid secure HTTPS link.").optional().default("");

const readingSchema = z.object({
  date: z.string().date(),
  season: z.string().trim().min(1).max(80),
  liturgicalColor: optionalText(40),
  liturgicalYear: optionalText(40),
  celebration: optionalText(160),
  firstReading: optionalText(8000),
  psalm: optionalText(8000),
  secondReading: optionalText(8000),
  acclamation: optionalText(8000),
  gospel: optionalText(12000),
  reflection: optionalText(8000),
  saintOfTheDay: optionalText(160),
  source: optionalText(500),
  sourceLink: optionalHttpsUrl,
  attribution: optionalText(500),
  contentType: z.enum(["references", "text"]).default("text"),
  published: z.boolean().default(true),
});

const readingUpdateSchema = readingSchema.extend({ id: z.string().trim().min(1).max(100) });
const readingFields = "id,date,season,liturgicalColor,liturgicalYear,celebration,firstReading,psalm,secondReading,acclamation,gospel,reflection,saintOfTheDay,source,sourceLink,attribution,sourceType,contentType,published";

function migrationErrorResponse(code?: string) {
  if (code === "PGRST204" || code === "42703") {
    return NextResponse.json({
      error: "The readings API migration is missing. Run supabase/migrations/014_daily_readings_api.sql in the Supabase SQL Editor.",
    }, { status: 500 });
  }
  if (code === "42501") {
    return NextResponse.json({
      error: "Supabase denied access to readings. Run the readings permissions migration and verify the service-role key.",
    }, { status: 500 });
  }
  return null;
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  if (searchParams.get("list") === "1") {
    const access = await getAuthenticatedAdminDatabase(request);
    if ("response" in access) return access.response;

    const { data, error } = await access.database
      .from("LiturgicalReading")
      .select(readingFields)
      .order("date", { ascending: false })
      .limit(120);

    if (error) {
      console.error("Unable to load saved readings for administration", { code: error.code, message: error.message });
      return migrationErrorResponse(error.code) ?? NextResponse.json({ error: "Unable to load saved readings." }, { status: 500 });
    }

    const readings = (data ?? []).map((reading) => ({
      ...reading,
      liturgicalYear: getLiturgicalCycles(String(reading.date).slice(0, 10)).sundayYear,
    }));
    return NextResponse.json({ readings });
  }

  const requestedDate = searchParams.get("date") ?? getParishDateInputValue();
  const dateValidation = z.string().date().safeParse(requestedDate);
  if (!dateValidation.success) {
    return NextResponse.json({ error: "Provide a valid date in YYYY-MM-DD format." }, { status: 400 });
  }

  const supabase = createSupabasePublicServer();
  const forceRefresh = searchParams.get("refresh") === "1";
  if (supabase) {
    const start = new Date(`${requestedDate}T00:00:00.000Z`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    const { data, error } = await supabase
      .from("LiturgicalReading")
      .select(readingFields)
      .eq("published", true)
      .gte("date", start.toISOString())
      .lt("date", end.toISOString())
      .maybeSingle();

    if (error) {
      console.error("Unable to load saved liturgical reading", { code: error.code, message: error.message });
      return migrationErrorResponse(error.code) ?? NextResponse.json({ error: "Unable to load saved readings." }, { status: 500 });
    }

    if (data) {
      return NextResponse.json({
        reading: {
          ...data,
          liturgicalYear: getLiturgicalCycles(requestedDate).sundayYear,
        },
      }, { headers: { "Cache-Control": "no-store" } });
    }
  }

  try {
    const reading = await fetchDailyReadings(requestedDate, forceRefresh);
    return NextResponse.json({ reading }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.name === "DailyReadingsNotFoundError") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error("Unable to fetch daily readings from the external source", error);
    return NextResponse.json({
      error: "Readings are temporarily unavailable for this date. Please try again or check back later.",
    }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const access = await getAuthenticatedAdminDatabase(request);
  if ("response" in access) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Provide a valid JSON reading." }, { status: 400 });
  }

  const parsed = readingSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.length ? issue.path.join(".") : "reading";
    return NextResponse.json({ error: `Please check ${field}: ${issue.message}` }, { status: 400 });
  }

  const { date, ...reading } = parsed.data;
  const { data, error } = await access.database
    .from("LiturgicalReading")
    .upsert({
      ...reading,
      sourceType: "manual",
      liturgicalYear: getLiturgicalCycles(date).sundayYear,
      date: new Date(`${date}T00:00:00.000Z`).toISOString(),
    }, { onConflict: "date" })
    .select(readingFields)
    .single();

  if (error) {
    console.error("Unable to save liturgical reading", { code: error.code, message: error.message });
    return migrationErrorResponse(error.code) ?? NextResponse.json({ error: `Unable to save reading (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }

  return NextResponse.json({ reading: data });
}

export async function PUT(request: Request) {
  const access = await getAuthenticatedAdminDatabase(request);
  if ("response" in access) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Provide a valid JSON reading." }, { status: 400 });
  }

  const parsed = readingUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.length ? issue.path.join(".") : "reading";
    return NextResponse.json({ error: `Please check ${field}: ${issue.message}` }, { status: 400 });
  }

  const { id, date, ...content } = parsed.data;
  const { data, error } = await access.database
    .from("LiturgicalReading")
    .update({
      ...content,
      sourceType: "manual",
      liturgicalYear: getLiturgicalCycles(date).sundayYear,
      date: new Date(`${date}T00:00:00.000Z`).toISOString(),
      updatedAt: new Date().toISOString(),
    })
    .eq("id", id)
    .select(readingFields)
    .maybeSingle();

  if (error) {
    console.error("Unable to update liturgical reading", { code: error.code, message: error.message });
    if (error.code === "23505") {
      return NextResponse.json({ error: "A reading already exists for the selected date." }, { status: 409 });
    }
    return migrationErrorResponse(error.code) ?? NextResponse.json({ error: `Unable to update reading (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Reading not found." }, { status: 404 });

  return NextResponse.json({ reading: data });
}
