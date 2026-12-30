import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { announcements } from "../../../../../db/schema";
import { requireContentAdmin } from "@/lib/content-admin";
import { announcementFields, getParishContentDatabase } from "@/lib/parish-content";

const recordId = z.string().trim().min(1).max(100);
const announcementSchema = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(10000),
  category: z.string().trim().min(1).max(100),
  featured: z.boolean(),
  publishAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime().nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
});

export async function GET(request: Request) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;
    const db = await getParishContentDatabase();
    const rows = await db.select(announcementFields).from(announcements)
      .orderBy(sql`${announcements.publishAt} desc nulls last`, announcements.id);
    return Response.json({ announcements: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Unable to load announcements." }, { status: 500 });
  }
}

async function saveAnnouncement(request: Request, isEdit: boolean) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;
    const schema = isEdit ? announcementSchema.extend({ id: recordId }) : announcementSchema;
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Check the announcement details and try again." }, { status: 400 });

    const { id, ...fields } = parsed.data as z.infer<typeof announcementSchema> & { id?: string };
    if (fields.publishAt && fields.expiresAt && fields.expiresAt <= fields.publishAt) {
      return Response.json({ error: "The expiry must be after the publish date." }, { status: 400 });
    }

    const db = await getParishContentDatabase();
    const [announcement] = id
      ? await db.update(announcements).set({ ...fields, updatedAt: new Date().toISOString() })
        .where(eq(announcements.id, id)).returning(announcementFields)
      : await db.insert(announcements).values({ status: "PUBLISHED", ...fields }).returning(announcementFields);
    if (!announcement) return Response.json({ error: "Announcement not found." }, { status: 404 });
    return Response.json({ announcement }, { status: id ? 200 : 201 });
  } catch {
    return Response.json({ error: "Unable to save the announcement." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return saveAnnouncement(request, false);
}

export async function PATCH(request: Request) {
  return saveAnnouncement(request, true);
}

export async function DELETE(request: Request) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;
    const parsed = z.object({ id: recordId }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Provide an announcement ID." }, { status: 400 });
    const db = await getParishContentDatabase();
    const [deleted] = await db.delete(announcements).where(eq(announcements.id, parsed.data.id))
      .returning({ id: announcements.id });
    if (!deleted) return Response.json({ error: "Announcement not found." }, { status: 404 });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Unable to delete the announcement." }, { status: 500 });
  }
}
