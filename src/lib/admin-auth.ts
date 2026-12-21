import { NextResponse } from "next/server";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

export async function getAuthenticatedAdminDatabase(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) {
    return { response: NextResponse.json({ error: "Administrator sign-in is required." }, { status: 401 }) };
  }

  const authClient = createSupabasePublicServer();
  if (!authClient) {
    return { response: NextResponse.json({ error: "Supabase authentication is not configured." }, { status: 503 }) };
  }

  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) {
    return { response: NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 }) };
  }

  const database = createSupabaseServer();
  if (!database) {
    return { response: NextResponse.json({ error: "Supabase server database access is not configured." }, { status: 503 }) };
  }

  return { database };
}
