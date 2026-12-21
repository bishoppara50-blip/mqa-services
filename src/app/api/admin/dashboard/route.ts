import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

const dateSchema = z.string().date();

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Administrator sign-in is required." }, { status: 401 });

  const publicSupabase = createSupabasePublicServer();
  if (!publicSupabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });

  const { data: authData, error: authError } = await publicSupabase.auth.getUser(token);
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Your administrator session has expired. Please sign in again." }, { status: 401 });
  }

  const database = createSupabaseServer();
  if (!database) return NextResponse.json({ error: "Supabase database access is not configured on the server." }, { status: 503 });

  const requestedDate = new URL(request.url).searchParams.get("date");
  const dateValidation = dateSchema.safeParse(requestedDate);
  if (!dateValidation.success) {
    return NextResponse.json({ error: "Provide the dashboard date in YYYY-MM-DD format." }, { status: 400 });
  }

  const dayStart = new Date(`${requestedDate}T00:00:00.000Z`);
  const nextDay = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const now = new Date().toISOString();
  const months = Array.from({ length: 6 }, (_, index) => {
    const monthStart = new Date(Date.UTC(dayStart.getUTCFullYear(), dayStart.getUTCMonth() - 5 + index, 1));
    const monthEnd = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1));
    return {
      label: monthStart.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      start: monthStart.toISOString(),
      end: monthEnd.toISOString(),
    };
  });

  const [
    scheduledMassesResult,
    todaysMassesResult,
    priestsResult,
    upcomingEventsResult,
    announcementsResult,
    readingsResult,
    messagesResult,
    monthlyMassResults,
    activityResult,
  ] = await Promise.all([
    database.from("MassSchedule").select("id", { count: "exact", head: true }).eq("published", true),
    database.from("MassSchedule").select("id", { count: "exact", head: true }).eq("published", true).gte("date", dayStart.toISOString()).lt("date", nextDay.toISOString()),
    database.from("Priest").select("id", { count: "exact", head: true }).eq("active", true),
    database.from("Event").select("id", { count: "exact", head: true }).eq("status", "PUBLISHED").gte("startDate", now),
    database.from("Announcement").select("id", { count: "exact", head: true }).eq("status", "PUBLISHED").or(`publishAt.is.null,publishAt.lte.${now}`).or(`expiresAt.is.null,expiresAt.gte.${now}`),
    database.from("LiturgicalReading").select("id", { count: "exact", head: true }).eq("published", true),
    database.from("ContactMessage").select("id", { count: "exact", head: true }).eq("read", false),
    Promise.all(months.map((month) =>
      database.from("MassSchedule")
        .select("id", { count: "exact", head: true })
        .eq("published", true)
        .gte("date", month.start)
        .lt("date", month.end),
    )),
    database.from("AuditLog").select("id,action,entity,entityId,createdAt").order("createdAt", { ascending: false }).limit(5),
  ]);

  const results = [
    scheduledMassesResult,
    todaysMassesResult,
    priestsResult,
    upcomingEventsResult,
    announcementsResult,
    readingsResult,
    messagesResult,
    ...monthlyMassResults,
    activityResult,
  ];
  const failedResult = results.find((result) => result.error);
  if (failedResult?.error) {
    console.error("Unable to load dashboard data", {
      code: failedResult.error.code,
      message: failedResult.error.message,
      details: failedResult.error.details,
    });
    if (failedResult.error.code === "42501") {
      return NextResponse.json({
        error: "Supabase denied dashboard read access. Run supabase/migrations/009_dashboard_read_permissions.sql in the Supabase SQL Editor.",
      }, { status: 500 });
    }
    return NextResponse.json({
      error: `Unable to load dashboard data (database error ${failedResult.error.code ?? failedResult.error.message ?? "unknown"}). Check that all Supabase migrations have been applied.`,
    }, { status: 500 });
  }

  const counts = [
    scheduledMassesResult.count,
    todaysMassesResult.count,
    priestsResult.count,
    upcomingEventsResult.count,
    announcementsResult.count,
    readingsResult.count,
    messagesResult.count,
    ...monthlyMassResults.map((result) => result.count),
  ];
  if (counts.some((count) => count === null)) {
    console.error("Dashboard count query did not return exact counts");
    return NextResponse.json({ error: "Supabase did not return complete dashboard counts." }, { status: 500 });
  }

  return NextResponse.json({
    statistics: {
      scheduledMasses: scheduledMassesResult.count,
      todaysMasses: todaysMassesResult.count,
      registeredPriests: priestsResult.count,
      upcomingEvents: upcomingEventsResult.count,
      publishedAnnouncements: announcementsResult.count,
      publishedReadings: readingsResult.count,
      pendingMessages: messagesResult.count,
    },
    monthlyMasses: months.map((month, index) => ({
      label: month.label,
      count: monthlyMassResults[index].count,
    })),
    recentActivity: activityResult.data,
  });
}
