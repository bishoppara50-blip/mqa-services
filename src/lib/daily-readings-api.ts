import "server-only";
import { load } from "cheerio";
import { universalisMassUrl, type ReadingSection, type UniversalisReadings } from "@/lib/universalis";

const readingTitles = new Map([
  ["first reading", "First Reading"],
  ["responsorial psalm", "Responsorial Psalm"],
  ["psalm", "Responsorial Psalm"],
  ["second reading", "Second Reading"],
  ["gospel acclamation", "Gospel Acclamation"],
  ["gospel", "Gospel"],
]);

export class DailyReadingsNotFoundError extends Error {
  constructor() {
    super("Universalis does not offer readings for this date on its website.");
    this.name = "DailyReadingsNotFoundError";
  }
}

function normalize(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function parseReadings(html: string, date: string): UniversalisReadings {
  const $ = load(html);
  if ($("base").attr("href") !== universalisMassUrl(date)) {
    throw new Error("Universalis returned a different calendar or date.");
  }

  const body = $("#innertexst");
  const services: UniversalisReadings["services"] = [];
  let service: UniversalisReadings["services"][number] = { name: "", sections: [] };
  let section: ReadingSection | undefined;
  let verse: string[] = [];

  function finishVerse() {
    if (section && verse.length) section.paragraphs.push(verse.join("\n"));
    verse = [];
  }

  function finishService() {
    finishVerse();
    if (service.sections.length) services.push(service);
    section = undefined;
  }

  body.children().each((_, node) => {
    const element = $(node);
    if (element.is("p.rubric[id^=j]")) {
      finishService();
      service = { name: normalize(element.text()), sections: [] };
      return;
    }
    if (element.is("table.each")) {
      finishVerse();
      const headers = element.find("th");
      const label = normalize(headers.first().text()).toLowerCase();
      const alternative = label === "or:";
      const title = alternative ? section?.title : readingTitles.get(label);
      section = title ? {
        title,
        reference: normalize(headers.slice(1).text()),
        subtitle: "",
        alternative,
        paragraphs: [],
      } : undefined;
      if (section) service.sections.push(section);
      return;
    }
    if (!section) return;

    if (element.is("h4")) {
      section.subtitle = normalize(element.text());
    } else if (element.is("div.v, div.vi")) {
      if (element.hasClass("gb")) finishVerse();
      verse.push(normalize(element.text()));
    } else if (element.is("div.p, div.pi, p.p")) {
      finishVerse();
      element.find("br").replaceWith("\n");
      const text = element.text().split("\n").map(normalize).join("\n").trim();
      if (text) section.paragraphs.push(text);
    }
  });
  finishService();

  const readable = services.filter(({ sections }) => sections.some(({ title, paragraphs }) => title === "Gospel" && paragraphs.length));
  if (readable.length === 0) throw new Error("Universalis did not return the Mass readings in the expected format.");

  return {
    date,
    celebration: normalize($("#feastname strong").first().text()),
    liturgy: normalize(body.children("p.rubric").filter((_, node) => $(node).text().includes("Liturgical Colour")).first().text()),
    services: readable,
    attribution: normalize($('a[name="copyright"]').next().text()),
  };
}

export async function fetchDailyReadings(date: string, forceRefresh = false) {
  const response = await fetch(universalisMassUrl(date), {
    ...(forceRefresh ? { cache: "no-store" } : { next: { revalidate: 600 } }),
    signal: AbortSignal.timeout(8_000),
    redirect: "error",
  });
  if (response.status === 404 || response.status === 410) throw new DailyReadingsNotFoundError();
  if (!response.ok) throw new Error(`Universalis returned HTTP ${response.status}.`);
  return parseReadings(await response.text(), date);
}
