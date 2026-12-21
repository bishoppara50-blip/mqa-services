import { z } from "zod";
import { getLiturgicalCycles } from "@/lib/dates";

const API_ROOT = "https://cpbjr.github.io/catholic-readings-api";

const readingResponseSchema = z.object({
  date: z.string().date(),
  season: z.string().trim().min(1),
  readings: z.object({
    firstReading: z.string().trim().min(1).nullable().optional(),
    psalm: z.string().trim().min(1).nullable().optional(),
    secondReading: z.string().trim().min(1).nullable().optional(),
    gospel: z.string().trim().min(1).nullable().optional(),
  }).passthrough(),
  usccbLink: z.string().url().optional(),
  apiEndpoint: z.string().url().optional(),
}).passthrough();

const calendarResponseSchema = z.object({
  date: z.string().date(),
  celebration: z.object({
    name: z.string().trim().min(1).nullable().optional(),
  }).nullable().optional(),
}).passthrough();

export type DailyReadingsData = {
  date: string;
  season: string;
  liturgicalColor: null;
  liturgicalYear: string;
  celebration: string | null;
  firstReading: string | null;
  psalm: string | null;
  secondReading: string | null;
  acclamation: null;
  gospel: string | null;
  reflection: null;
  saintOfTheDay: null;
  source: string;
  sourceLink: string | null;
  attribution: string;
  sourceType: "api";
  contentType: "references";
  published: true;
};

export class DailyReadingsNotFoundError extends Error {
  constructor(date: string) {
    super(`No readings are available from the source for ${date}.`);
    this.name = "DailyReadingsNotFoundError";
  }
}

function isOfficialReadingsLink(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "bible.usccb.org" ? url.toString() : null;
  } catch {
    return null;
  }
}

function getFetchOptions(forceRefresh: boolean): RequestInit & { next?: { revalidate: number } } {
  if (forceRefresh) {
    return { cache: "no-store", signal: AbortSignal.timeout(8_000) };
  }
  return { next: { revalidate: 600 }, signal: AbortSignal.timeout(8_000) };
}

export async function fetchDailyReadings(date: string, forceRefresh = false): Promise<DailyReadingsData> {
  const [year, month, day] = date.split("-");
  const monthDay = `${month}-${day}`;
  const options = getFetchOptions(forceRefresh);
  const [readingsResult, calendarResult] = await Promise.allSettled([
    fetch(`${API_ROOT}/readings/${year}/${monthDay}.json`, options),
    fetch(`${API_ROOT}/liturgical-calendar/${year}/${monthDay}.json`, options),
  ]);

  if (readingsResult.status === "rejected") throw readingsResult.reason;
  const readingsResponse = readingsResult.value;
  if (readingsResponse.status === 404) throw new DailyReadingsNotFoundError(date);
  if (!readingsResponse.ok) {
    throw new Error(`The readings source returned HTTP ${readingsResponse.status}.`);
  }

  const rawReadings: unknown = await readingsResponse.json();
  const parsedReadings = readingResponseSchema.safeParse(rawReadings);
  if (!parsedReadings.success || parsedReadings.data.date !== date) {
    throw new Error("The readings source returned data in an unexpected format.");
  }

  const references = parsedReadings.data.readings;
  if (!references.firstReading && !references.psalm && !references.secondReading && !references.gospel) {
    throw new Error("The readings source did not return any Scripture references.");
  }

  let celebration: string | null = null;
  if (calendarResult.status === "fulfilled" && calendarResult.value.ok) {
    try {
      const rawCalendar: unknown = await calendarResult.value.json();
      const parsedCalendar = calendarResponseSchema.safeParse(rawCalendar);
      if (parsedCalendar.success && parsedCalendar.data.date === date) {
        celebration = parsedCalendar.data.celebration?.name ?? null;
      } else {
        console.warn("The liturgical calendar source returned data in an unexpected format.");
      }
    } catch (error) {
      console.warn("The liturgical calendar source returned unreadable data.", error);
    }
  } else if (calendarResult.status === "rejected") {
    console.warn("The liturgical calendar source could not be reached.", calendarResult.reason);
  } else if (calendarResult.value.status !== 404) {
    console.warn("The liturgical calendar source returned an error.", calendarResult.value.status);
  }

  return {
    date,
    season: parsedReadings.data.season,
    liturgicalColor: null,
    liturgicalYear: getLiturgicalCycles(date).sundayYear,
    celebration,
    firstReading: references.firstReading ?? null,
    psalm: references.psalm ?? null,
    secondReading: references.secondReading ?? null,
    acclamation: null,
    gospel: references.gospel ?? null,
    reflection: null,
    saintOfTheDay: null,
    source: "Catholic Readings API — Scripture references",
    sourceLink: isOfficialReadingsLink(parsedReadings.data.usccbLink),
    attribution: "This source provides Scripture references, not the complete reading text. Verify local feast and solemnity observances with the parish or diocesan calendar.",
    sourceType: "api",
    contentType: "references",
    published: true,
  };
}
