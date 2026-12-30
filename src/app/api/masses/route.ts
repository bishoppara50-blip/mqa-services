import { asc, eq, sql } from "drizzle-orm";
import { massSchedules } from "../../../../db/schema";
import { getParishContentDatabase, massScheduleFields } from "@/lib/parish-content";

export async function GET() {
  try {
    const db = await getParishContentDatabase();
    const rows = await db.select(massScheduleFields).from(massSchedules)
      .where(eq(massSchedules.published, true))
      .orderBy(sql`${massSchedules.date} asc nulls first`, asc(massSchedules.startTime), massSchedules.id);
    return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Unable to load Mass schedules." }, { status: 500 });
  }
}
