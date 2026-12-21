import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicServer, createSupabaseServer } from "@/lib/supabase";

const optionalText = (maxLength: number) => z.string().trim().max(maxLength).optional().default("");

const priestSchema = z.object({
  fullName: z.string().trim().min(1).max(160),
  title: optionalText(80),
  position: z.string().trim().min(1).max(100),
  photoUrl: z.union([z.string().url().max(2048), z.literal("")]),
  biography: optionalText(5000),
  responsibilities: optionalText(2000),
  publicEmail: z.preprocess(
    (value) => typeof value === "string" ? value.trim() : value,
    z.union([z.string().email().max(160), z.literal("")]),
  ),
  publicPhone: optionalText(40),
});

const priestUpdateSchema = priestSchema.extend({ id: z.string().trim().min(1).max(100) });
const priestFields = "id,fullName,title,position,photoUrl,biography,responsibilities,publicEmail,publicPhone,available,active";

export async function GET() {
  const supabase = createSupabasePublicServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });

  const { data, error } = await supabase
    .from("Priest")
    .select(priestFields)
    .eq("active", true)
    .order("fullName", { ascending: true });

  if (error) {
    console.error("Unable to load public priest profiles", error);
    if (error.code === "42501") {
      return NextResponse.json({ error: "Public priest access is missing. Run supabase/migrations/007_priest_photo_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: "Unable to load priest profiles" }, { status: 500 });
  }

  return NextResponse.json({ priests: data });
}

export async function POST(request: Request) {
  const parsed = priestSchema.safeParse(await request.json());
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.length ? issue.path.join(".") : "priest";
    return NextResponse.json({ error: `Please check ${field}: ${issue.message}` }, { status: 400 });
  }

  const supabase = createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });

  const dataToSave = {
    ...parsed.data,
    id: randomUUID(),
    photoUrl: parsed.data.photoUrl || null,
    biography: parsed.data.biography || null,
    title: parsed.data.title || null,
    responsibilities: parsed.data.responsibilities || null,
    publicEmail: parsed.data.publicEmail || null,
    publicPhone: parsed.data.publicPhone || null,
    active: true,
    available: true,
  };

  const { data, error } = await supabase
    .from("Priest")
    .insert(dataToSave)
    .select(priestFields)
    .single();

  if (error) {
    console.error("Unable to save priest profile", error);
    if (error.code === "42501") {
      return NextResponse.json({ error: "Supabase denied permission. Run supabase/migrations/007_priest_photo_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to save priest profile (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }

  return NextResponse.json({ priest: data }, { status: 201 });
}

export async function PUT(request: Request) {
  const parsed = priestUpdateSchema.safeParse(await request.json());
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.length ? issue.path.join(".") : "priest";
    return NextResponse.json({ error: `Please check ${field}: ${issue.message}` }, { status: 400 });
  }

  const supabase = createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });

  const { id, ...profile } = parsed.data;
  const { data, error } = await supabase
    .from("Priest")
    .update({
      ...profile,
      photoUrl: profile.photoUrl || null,
      biography: profile.biography || null,
      title: profile.title || null,
      responsibilities: profile.responsibilities || null,
      publicEmail: profile.publicEmail || null,
      publicPhone: profile.publicPhone || null,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", id)
    .select(priestFields)
    .maybeSingle();

  if (error) {
    console.error("Unable to update priest profile", error);
    if (error.code === "42501") {
      return NextResponse.json({ error: "Supabase denied permission. Run supabase/migrations/007_priest_photo_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to update priest profile (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Priest profile not found" }, { status: 404 });

  return NextResponse.json({ priest: data });
}
