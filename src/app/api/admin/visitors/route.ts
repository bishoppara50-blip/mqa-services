import { NextResponse } from "next/server";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Administrator sign-in is required." }, { status: 401 });

  const authClient = createSupabasePublicServer();
  if (!authClient) return NextResponse.json({ error: "Supabase authentication is not configured." }, { status: 503 });

  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Your session has expired. Sign in again to view site visitors." }, { status: 401 });
  }

  const database = createSupabaseServer();
  if (!database) return NextResponse.json({ error: "Supabase server database access is not configured." }, { status: 503 });

  const { data, error } = await database
    .from("SiteVisit")
    .select("id,userId,email,pagePath,visitedAt")
    .order("visitedAt", { ascending: false })
    .limit(500);

  if (error) {
    console.error("Unable to load signed-in site visitors", { code: error.code, message: error.message });
    if (error.code === "42501" || error.code === "PGRST205") {
      return NextResponse.json({ error: "Site visit storage is not ready. Run supabase/migrations/012_signed_in_site_visits.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to load site visitors (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }

  const visits = data ?? [];
  return NextResponse.json({
    visits,
    visitorCount: new Set(visits.map((visit) => visit.userId)).size,
  });
}
