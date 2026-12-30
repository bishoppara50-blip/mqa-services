import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "../../db";
import { contentAdministrators } from "../../db/schema";
import { createSupabasePublicServer } from "@/lib/supabase";

export async function requireContentAdmin(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return Response.json({ error: "Administrator sign-in is required." }, { status: 401 });

  const auth = createSupabasePublicServer();
  if (!auth) return Response.json({ error: "Administrator sign-in is unavailable." }, { status: 503 });

  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user) return Response.json({ error: "Your session has expired. Sign in again." }, { status: 401 });

  // Supabase app metadata can only be set by a trusted administrator.
  if (["SUPER_ADMIN", "CONTENT_ADMIN", "admin"].includes(user.app_metadata.role)) return null;

  const [administrator] = await getDb().select().from(contentAdministrators)
    .where(eq(contentAdministrators.userId, user.id));
  return administrator ? null : Response.json({ error: "Administrator access is required." }, { status: 403 });
}
