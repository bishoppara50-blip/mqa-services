import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().max(160),
  phone: z.string().max(30).optional().or(z.literal("")),
  subject: z.string().max(160).optional().or(z.literal("")),
  message: z.string().trim().min(10).max(5000),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  const supabase = createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured. Check the Supabase URL and server service-role key in .env.local, then restart the local server." }, { status: 503 });
  const { error } = await supabase.from("ContactMessage").insert(parsed.data);
  if (error) {
    console.error("Unable to store contact message", { code: error.code, message: error.message });
    if (error.code === "42501") {
      return NextResponse.json({ error: "Supabase denied access to store contact messages. Run supabase/migrations/011_contact_message_permissions.sql in the Supabase SQL Editor." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to store message (database error ${error.code ?? error.message}).` }, { status: 500 });
  }
  await supabase.from("Notification").insert({ type: "CONTACT", title: "New contact message", message: `A message was received from ${parsed.data.name}` });
  return NextResponse.json({ success: true });
}
