import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

async function getAuthorizedDatabase(request: Request) {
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
    return { response: NextResponse.json({ error: "Your session has expired. Sign in again to view contact messages." }, { status: 401 }) };
  }

  const database = createSupabaseServer();
  if (!database) {
    return { response: NextResponse.json({ error: "Supabase server database access is not configured." }, { status: 503 }) };
  }

  return { database };
}

export async function GET(request: Request) {
  const access = await getAuthorizedDatabase(request);
  if ("response" in access) return access.response;

  const { data, error } = await access.database
    .from("ContactMessage")
    .select("id,name,email,phone,subject,message,read,createdAt")
    .order("createdAt", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Unable to load contact messages", { code: error.code, message: error.message });
    if (error.code === "42501") {
      return NextResponse.json({ error: "Supabase denied access to contact messages. Run supabase/migrations/011_contact_message_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to load contact messages (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }

  return NextResponse.json({ messages: data });
}

export async function PATCH(request: Request) {
  const access = await getAuthorizedDatabase(request);
  if ("response" in access) return access.response;

  const parsed = z.object({
    id: z.string().trim().min(1).max(100),
    read: z.boolean(),
  }).safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid message ID and read status." }, { status: 400 });
  }

  const { data, error } = await access.database
    .from("ContactMessage")
    .update({ read: parsed.data.read })
    .eq("id", parsed.data.id)
    .select("id,read")
    .maybeSingle();

  if (error) {
    console.error("Unable to update contact message read status", { code: error.code, message: error.message });
    if (error.code === "42501") {
      return NextResponse.json({ error: "Supabase denied access to update contact messages. Run supabase/migrations/011_contact_message_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to update message (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Contact message not found." }, { status: 404 });

  return NextResponse.json({ message: data });
}
