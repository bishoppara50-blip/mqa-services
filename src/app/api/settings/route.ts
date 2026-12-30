import { parishTagline } from "@/lib/parish-branding";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase";

const settingsSchema = z.object({
  name: z.string().trim().min(1).max(160),
  logoUrl: z.union([z.string().url().max(2048), z.literal("")]),
  heroImageUrl: z.union([z.string().url().max(2048), z.literal("")]),
  slogan: z.string().trim().max(200),
  diocese: z.string().trim().max(160),
  deanery: z.string().trim().max(160).optional().default(""),
  email: z.preprocess(
    (value) => typeof value === "string" ? value.trim() : value,
    z.union([z.string().email().max(160), z.literal("")]),
  ),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(1000),
  welcomeMessage: z.string().trim().max(5000),
  aboutTitle: z.string().trim().max(160).optional().default("Our Parish"),
  description: z.string().trim().max(5000).optional().default(""),
  history: z.string().trim().max(10000).optional().default(""),
  mission: z.string().trim().max(5000).optional().default(""),
  vision: z.string().trim().max(5000).optional().default(""),
  patronSaint: z.string().trim().max(200).optional().default(""),
  feastDay: z.string().trim().max(200).optional().default(""),
  churchBankName: z.string().trim().max(100).optional().default("Polaris Bank"),
  churchAccountNumber: z.string().trim().max(32).optional().default("1770783871"),
  churchAccountName: z.string().trim().max(160).optional().default("Mary Queen of Angels church"),
  harvestBankName: z.string().trim().max(100).optional().default("Polaris Bank"),
  harvestAccountNumber: z.string().trim().max(32).optional().default("1770783912"),
  harvestAccountName: z.string().trim().max(160).optional().default("Mary Queen of Angels Harvest Account"),
});

const defaults = {
  name: "Mary Queen of Angels' Parish, Akure",
  logoUrl: "",
  heroImageUrl: "",
  slogan: parishTagline,
  diocese: "",
  deanery: "",
  email: "",
  phone: "",
  address: "",
  welcomeMessage: "",
  aboutTitle: "Our Parish",
  description: "",
  history: "",
  mission: "",
  vision: "",
  patronSaint: "",
  feastDay: "",
  churchBankName: "Polaris Bank",
  churchAccountNumber: "1770783871",
  churchAccountName: "Mary Queen of Angels church",
  harvestBankName: "Polaris Bank",
  harvestAccountNumber: "1770783912",
  harvestAccountName: "Mary Queen of Angels Harvest Account",
};

function normalizeSettings(data: Partial<typeof defaults> | null) {
  return {
    ...defaults,
    ...data,
    name: data?.name ?? defaults.name,
    logoUrl: data?.logoUrl ?? "",
    heroImageUrl: data?.heroImageUrl ?? "",
    slogan: parishTagline,
    diocese: data?.diocese ?? "",
    deanery: data?.deanery ?? "",
    email: data?.email ?? "",
    phone: data?.phone ?? "",
    address: data?.address ?? "",
    welcomeMessage: data?.welcomeMessage ?? "",
    aboutTitle: data?.aboutTitle ?? defaults.aboutTitle,
    description: data?.description ?? "",
    history: data?.history ?? "",
    mission: data?.mission ?? "",
    vision: data?.vision ?? "",
    patronSaint: data?.patronSaint ?? "",
    feastDay: data?.feastDay ?? "",
    churchBankName: data?.churchBankName ?? defaults.churchBankName,
    churchAccountNumber: data?.churchAccountNumber ?? defaults.churchAccountNumber,
    churchAccountName: data?.churchAccountName ?? defaults.churchAccountName,
    harvestBankName: data?.harvestBankName ?? defaults.harvestBankName,
    harvestAccountNumber: data?.harvestAccountNumber ?? defaults.harvestAccountNumber,
    harvestAccountName: data?.harvestAccountName ?? defaults.harvestAccountName,
  };
}

export async function GET() {
  const supabase = createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  const { data, error } = await supabase
    .from("ParishSettings")
    .select("name,logoUrl,heroImageUrl,slogan,diocese,deanery,email,phone,address,welcomeMessage,aboutTitle,description,history,mission,vision,patronSaint,feastDay,churchBankName,churchAccountNumber,churchAccountName,harvestBankName,harvestAccountNumber,harvestAccountName")
    .eq("id", "parish")
    .maybeSingle();
  if (error) {
    console.error("Unable to load parish settings", error);
    if (error.code === "PGRST204" || error.code === "42703") {
      return NextResponse.json({ error: "A parish settings migration is missing. Run supabase/migrations/010_about_page_content.sql and 013_parish_branding_and_accounts.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: "Unable to load parish settings" }, { status: 500 });
  }
  return NextResponse.json(normalizeSettings(data));
}

export async function PUT(request: Request) {
  const parsed = settingsSchema.safeParse(await request.json());
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.length ? issue.path.join(".") : "settings";
    return NextResponse.json({ error: `Please check ${field}: ${issue.message}` }, { status: 400 });
  }
  const supabase = createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  const { data, error } = await supabase
    .from("ParishSettings")
    .upsert({ id: "parish", ...parsed.data, slogan: parishTagline, updatedAt: new Date().toISOString() }, { onConflict: "id" })
    .select("name,logoUrl,heroImageUrl,slogan,diocese,deanery,email,phone,address,welcomeMessage,aboutTitle,description,history,mission,vision,patronSaint,feastDay,churchBankName,churchAccountNumber,churchAccountName,harvestBankName,harvestAccountNumber,harvestAccountName")
    .single();
  if (error) {
    console.error("Unable to save parish settings", error);
    if (error.code === "PGRST204" || error.code === "42703") {
      return NextResponse.json({ error: "A parish settings migration is missing. Run supabase/migrations/010_about_page_content.sql and 013_parish_branding_and_accounts.sql." }, { status: 500 });
    }
    if (error.code === "42501") {
      return NextResponse.json({ error: "Supabase denied permission. Run the SQL in supabase/migrations/003_parish_settings_permissions.sql." }, { status: 500 });
    }
    return NextResponse.json({ error: `Unable to save settings (database error ${error.code ?? "unknown"}).` }, { status: 500 });
  }
  return NextResponse.json({ settings: normalizeSettings(data) });
}
