import { and, arrayContains, count, eq, gte, isNull, lt, or } from "drizzle-orm";
import { announcements, massSchedules } from "../../../../../db/schema";
import { getParishContentDatabase, publishedAnnouncement } from "@/lib/parish-content";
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

  const weekday = dayStart.getUTCDay();
  const parishDb = await getParishContentDatabase().catch(() => null);
  if (!parishDb) return NextResponse.json({ error: "Unable to load parish content." }, { status: 500 });
  const publishedMass = eq(massSchedules.published, true);
  const parishCounts = Promise.all([
    parishDb.select({ count: count() }).from(massSchedules).where(publishedMass),
    parishDb.select({ count: count() }).from(massSchedules).where(and(publishedMass, or(
      and(gte(massSchedules.date, dayStart.toISOString()), lt(massSchedules.date, nextDay.toISOString())),
      and(isNull(massSchedules.date), arrayContains(massSchedules.days, [weekday])),
    ))),
    parishDb.select({ count: count() }).from(announcements).where(publishedAnnouncement(now)),
    Promise.all(months.map((month) => parishDb.select({ count: count() }).from(massSchedules)
      .where(and(publishedMass, gte(massSchedules.date, month.start), lt(massSchedules.date, month.end))))),
  ]).catch(() => null);

  const [
    countsFromParish,
    priestsResult,
    upcomingEventsResult,
    readingsResult,
    messagesResult,
    activityResult,
  ] = await Promise.all([
    parishCounts,
    database.from("Priest").select("id", { count: "exact", head: true }).eq("active", true),
    database.from("Event").select("id", { count: "exact", head: true }).eq("status", "PUBLISHED").gte("startDate", now),
    database.from("LiturgicalReading").select("id", { count: "exact", head: true }).eq("published", true).eq("sourceType", "manual"),
    database.from("ContactMessage").select("id", { count: "exact", head: true }).eq("read", false),
    database.from("AuditLog").select("id,action,entity,entityId,createdAt").order("createdAt", { ascending: false }).limit(5),
  ]);

  if (!countsFromParish) return NextResponse.json({ error: "Unable to load parish content counts." }, { status: 500 });
  const [[scheduledMasses], [todaysMasses], [publishedAnnouncements], monthlyMasses] = countsFromParish;

  const results = [priestsResult, upcomingEventsResult, readingsResult, messagesResult, activityResult];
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

  const counts = [priestsResult.count, upcomingEventsResult.count, readingsResult.count, messagesResult.count];
  if (counts.some((count) => count === null)) {
    console.error("Dashboard count query did not return exact counts");
    return NextResponse.json({ error: "Supabase did not return complete dashboard counts." }, { status: 500 });
  }

  return NextResponse.json({
    statistics: {
      scheduledMasses: scheduledMasses.count,
      todaysMasses: todaysMasses.count,
      registeredPriests: priestsResult.count,
      upcomingEvents: upcomingEventsResult.count,
      publishedAnnouncements: publishedAnnouncements.count,
      publishedReadings: readingsResult.count,
      pendingMessages: messagesResult.count,
    },
    monthlyMasses: months.map((month, index) => ({
      label: month.label,
      count: monthlyMasses[index][0].count,
    })),
    recentActivity: activityResult.data,
  });
}
