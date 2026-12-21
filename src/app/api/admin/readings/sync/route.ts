import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdminDatabase } from "@/lib/admin-auth";
import { DailyReadingsNotFoundError, fetchDailyReadings } from "@/lib/daily-readings-api";

const syncSchema = z.object({
  date: z.string().date(),
  action: z.enum(["preview", "publish"]),
});

const readingFields = "id,date,season,liturgicalColor,liturgicalYear,celebration,firstReading,psalm,secondReading,acclamation,gospel,reflection,saintOfTheDay,source,sourceLink,attribution,sourceType,contentType,published";

export async function POST(request: Request) {
  const access = await getAuthenticatedAdminDatabase(request);
  if ("response" in access) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Provide a valid readings request." }, { status: 400 });
  }

  const parsed = syncSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid date and readings action." }, { status: 400 });
  }

  let apiReading;
  try {
    apiReading = await fetchDailyReadings(parsed.data.date, true);
  } catch (error) {
    if (error instanceof DailyReadingsNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error("Unable to refresh readings from the external source", error);
    return NextResponse.json({ error: "The readings source is temporarily unavailable. Please try again later." }, { status: 502 });
  }

  if (parsed.data.action === "preview") {
    return NextResponse.json({ reading: apiReading, action: "preview" });
  }

  const date = new Date(`${parsed.data.date}T00:00:00.000Z`).toISOString();
  const { data: existing, error: existingError } = await access.database
    .from("LiturgicalReading")
    .select("id,sourceType")
    .eq("date", date)
    .maybeSingle();

  if (existingError) {
    console.error("Unable to check for a manual reading override", { code: existingError.code, message: existingError.message });
    if (existingError.code === "PGRST204" || existingError.code === "42703") {
      return NextResponse.json({ error: "Run supabase/migrations/014_daily_readings_api.sql before importing API readings." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to check the saved reading (database error ${existingError.code ?? "unknown"}).` }, { status: 500 });
  }

  if (existing?.sourceType === "manual") {
    return NextResponse.json({
      error: "A manual reading or correction already exists for this date. It was kept unchanged; edit it in the form if you want to replace it.",
      manualOverride: true,
    }, { status: 409 });
  }

  const apiRow = {
    ...apiReading,
    date,
    published: true,
    updatedAt: new Date().toISOString(),
  };
  let writeResult = existing
    ? await access.database
      .from("LiturgicalReading")
      .update(apiRow)
      .eq("id", existing.id)
      .eq("sourceType", "api")
      .select(readingFields)
      .maybeSingle()
    : await access.database
      .from("LiturgicalReading")
      .insert(apiRow)
      .select(readingFields)
      .maybeSingle();

  if (!existing && writeResult.error?.code === "23505") {
    writeResult = await access.database
      .from("LiturgicalReading")
      .update(apiRow)
      .eq("date", date)
      .eq("sourceType", "api")
      .select(readingFields)
      .maybeSingle();
  }

  const { data, error } = writeResult;

  if (error) {
    console.error("Unable to save API reading references", { code: error.code, message: error.message });
    if (error.code === "PGRST204" || error.code === "42703") {
      return NextResponse.json({ error: "Run supabase/migrations/014_daily_readings_api.sql before importing API readings." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to save API reading (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({
      error: "A manual reading or correction was saved for this date while the API refresh was running. It was kept unchanged.",
      manualOverride: true,
    }, { status: 409 });
  }

  return NextResponse.json({ reading: data, action: "published" });
}
