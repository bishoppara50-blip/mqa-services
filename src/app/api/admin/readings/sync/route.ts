import { z } from "zod";
import { fetchDailyReadings, DailyReadingsNotFoundError } from "@/lib/daily-readings-api";
import { getAuthenticatedAdminDatabase } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const access = await getAuthenticatedAdminDatabase(request);
  if ("response" in access) return access.response;

  const parsed = z.object({ date: z.iso.date() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Provide a valid date." }, { status: 400 });
  try {
    const reading = await fetchDailyReadings(parsed.data.date, true);
    return Response.json({ reading });
  } catch (error) {
    if (error instanceof DailyReadingsNotFoundError) return Response.json({ error: error.message }, { status: 404 });
    return Response.json({ error: "Unable to load readings from Universalis. Please try again." }, { status: 502 });
  }
}
