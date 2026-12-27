import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

const announcementUpdateSchema = z.object({
  id: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(10000),
  category: z.string().trim().min(1).max(100),
  featured: z.boolean(),
  publishAt: z.string().datetime(),
});

export async function PATCH(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) {
    return NextResponse.json({ error: "Administrator sign-in is required." }, { status: 401 });
  }

  const authClient = createSupabasePublicServer();
  if (!authClient) {
    return NextResponse.json({ error: "Supabase authentication is not configured." }, { status: 503 });
  }

  const { data: userData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Your session has expired. Sign in again to edit announcements." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Provide valid announcement details." }, { status: 400 });
  }

  const parsed = announcementUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.length ? issue.path.join(".") : "announcement";
    return NextResponse.json({ error: `Please check ${field}: ${issue.message}` }, { status: 400 });
  }

  const database = createSupabaseServer();
  if (!database) {
    return NextResponse.json({ error: "Supabase server database access is not configured." }, { status: 503 });
  }

  const { id, ...announcement } = parsed.data;
  const { data, error } = await database
    .from("Announcement")
    .update({ ...announcement, updatedAt: new Date().toISOString() })
    .eq("id", id)
    .select("id,title,description,category,featured,publishAt")
    .maybeSingle();

  if (error) {
    console.error("Unable to update announcement", { code: error.code, message: error.message });
    return NextResponse.json({ error: `Unable to update announcement (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
  }

  return NextResponse.json({ announcement: data });
}
