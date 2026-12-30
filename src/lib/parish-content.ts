import "server-only";
import { and, eq, gte, isNull, lte, or } from "drizzle-orm";
import { getDb } from "../../db";
import { announcements, contentImports, massSchedules } from "../../db/schema";
import { createSupabaseServer } from "@/lib/supabase";

const legacyImport = "supabase-parish-content";

async function readLegacyRows(table: "Announcement" | "MassSchedule") {
  const source = createSupabaseServer();
  if (!source) throw new Error("The legacy parish content source is unavailable.");

  const rows = [];
  const pageSize = 500;
  for (let start = 0; ; start += pageSize) {
    const { data, error, count } = await source.from(table).select("*", { count: "exact" })
      .order("id").range(start, start + pageSize - 1);
    if (error) throw new Error(`Unable to import ${table} records (${error.code}).`);
    rows.push(...data);
    if (data.length === 0 || (count !== null && rows.length >= count)) return rows;
  }
}

export async function getParishContentDatabase() {
  const db = getDb();
  const [imported] = await db.select().from(contentImports).where(eq(contentImports.name, legacyImport));
  if (imported) return db;

  const [legacyAnnouncements, legacyMasses] = await Promise.all([
    readLegacyRows("Announcement"),
    readLegacyRows("MassSchedule"),
  ]);

  await db.transaction(async (transaction) => {
    const [claimed] = await transaction.insert(contentImports).values({ name: legacyImport })
      .onConflictDoNothing().returning();
    if (!claimed) return;

    const batchSize = 200;
    for (let start = 0; start < legacyAnnouncements.length; start += batchSize) {
      await transaction.insert(announcements).values(legacyAnnouncements.slice(start, start + batchSize))
        .onConflictDoNothing();
    }
    for (let start = 0; start < legacyMasses.length; start += batchSize) {
      await transaction.insert(massSchedules).values(legacyMasses.slice(start, start + batchSize))
        .onConflictDoNothing();
    }
  });
  return db;
}

export function publishedAnnouncement(now: string) {
  return and(
    eq(announcements.status, "PUBLISHED"),
    or(isNull(announcements.publishAt), lte(announcements.publishAt, now)),
    or(isNull(announcements.expiresAt), gte(announcements.expiresAt, now)),
  );
}

export const announcementFields = {
  id: announcements.id,
  title: announcements.title,
  description: announcements.description,
  category: announcements.category,
  imageUrl: announcements.imageUrl,
  featured: announcements.featured,
  priority: announcements.priority,
  status: announcements.status,
  publishAt: announcements.publishAt,
  expiresAt: announcements.expiresAt,
  createdAt: announcements.createdAt,
};

export const massScheduleFields = {
  id: massSchedules.id,
  date: massSchedules.date,
  days: massSchedules.days,
  startTime: massSchedules.startTime,
  endTime: massSchedules.endTime,
  category: massSchedules.category,
  language: massSchedules.language,
  notes: massSchedules.notes,
  published: massSchedules.published,
};
