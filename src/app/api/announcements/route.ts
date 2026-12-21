import { NextResponse } from "next/server";
import { createSupabasePublicServer } from "@/lib/supabase";

const announcementFields = "id,title,description,imageUrl,category,priority,featured,publishAt,expiresAt,status,createdAt";

export async function GET() {
  const supabase = createSupabasePublicServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });

  const { data, error } = await supabase
    .from("Announcement")
    .select(announcementFields)
    .eq("status", "PUBLISHED")
    .order("publishAt", { ascending: false, nullsFirst: false })
    .limit(100);

  if (error) {
    console.error("Unable to load published announcements", error);
    if (error.code === "42501") {
      return NextResponse.json({ error: "Public announcement access is missing. Run supabase/migrations/008_announcements_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: "Unable to load announcements" }, { status: 500 });
  }

  const now = Date.now();
  const announcements = (data ?? []).filter((announcement) => {
    const publishTime = announcement.publishAt ? new Date(announcement.publishAt).getTime() : 0;
    const expiryTime = announcement.expiresAt ? new Date(announcement.expiresAt).getTime() : null;
    return publishTime <= now && (expiryTime === null || expiryTime >= now);
  });

  return NextResponse.json({ announcements });
}
