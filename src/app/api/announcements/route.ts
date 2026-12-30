import { sql } from "drizzle-orm";
import { announcements } from "../../../../db/schema";
import { announcementFields, getParishContentDatabase, publishedAnnouncement } from "@/lib/parish-content";

export async function GET() {
  try {
    const db = await getParishContentDatabase();
    const rows = await db.select(announcementFields).from(announcements)
      .where(publishedAnnouncement(new Date().toISOString()))
      .orderBy(sql`${announcements.publishAt} desc nulls last`, announcements.id);
    return Response.json({ announcements: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Unable to load announcements." }, { status: 500 });
  }
}
