import { z } from "zod";
import { requireContentAdmin } from "@/lib/content-admin";
import { createSupabaseServer } from "@/lib/supabase";

export const revalidate = 0;

const sloganSchema = z.strictObject({ slogan: z.string() });

async function handleSlogan(request: Request, update: boolean) {
  try {
    const denied = await requireContentAdmin(request);
    if (denied) return denied;

    const database = createSupabaseServer();
    if (!database) return Response.json({ error: "Parish settings are unavailable." }, { status: 503 });

    const parsed = update ? sloganSchema.safeParse(await request.json().catch(() => null)) : null;
    if (parsed && !parsed.success) {
      return Response.json({ error: "Provide the slogan as text." }, { status: 400 });
    }

    const settings = database.from("ParishSettings");
    const { data, error } = parsed
      ? await settings.update(parsed.data).eq("id", "parish").select("slogan").maybeSingle<{ slogan: string }>()
      : await settings.select("slogan").eq("id", "parish").maybeSingle<{ slogan: string | null }>();
    if (error) throw error;
    if (!data) return Response.json({ error: "Parish settings were not found." }, { status: 404 });

    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    const error = update ? "Unable to save the homepage slogan." : "Unable to load the homepage slogan.";
    return Response.json({ error }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handleSlogan(request, false);
}

export async function PATCH(request: Request) {
  return handleSlogan(request, true);
}
