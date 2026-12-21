import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

const visitSchema = z.object({
  pagePath: z.string().regex(/^\/[a-zA-Z0-9/_-]*$/).max(200),
});

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Sign-in is required to record account visits." }, { status: 401 });

  const authClient = createSupabasePublicServer();
  if (!authClient) return NextResponse.json({ error: "Supabase authentication is not configured." }, { status: 503 });

  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user?.email) {
    return NextResponse.json({ error: "The signed-in user could not be verified." }, { status: 401 });
  }

  const parsed = visitSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Provide a valid page path." }, { status: 400 });

  const database = createSupabaseServer();
  if (!database) return NextResponse.json({ error: "Supabase server database access is not configured." }, { status: 503 });

  const { error } = await database.from("SiteVisit").insert({
    userId: authData.user.id,
    email: authData.user.email,
    pagePath: parsed.data.pagePath,
  });

  if (error) {
    console.error("Unable to save signed-in site visit", { code: error.code, message: error.message });
    if (error.code === "42501" || error.code === "PGRST205") {
      return NextResponse.json({ error: "Site visit storage is not ready. Run supabase/migrations/012_signed_in_site_visits.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to record site visit (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 201 });
}
