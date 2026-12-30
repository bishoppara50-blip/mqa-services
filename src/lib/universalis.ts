export function universalisMassUrl(date: string) {
  return `https://universalis.com/africa.nigeria/${date.replaceAll("-", "")}/mass.htm`;
}

export type ReadingSection = {
  title: string;
  reference: string;
  subtitle: string;
  alternative: boolean;
  paragraphs: string[];
};

export type UniversalisReadings = {
  date: string;
  celebration: string;
  liturgy: string;
  services: { name: string; sections: ReadingSection[] }[];
  attribution: string;
};
