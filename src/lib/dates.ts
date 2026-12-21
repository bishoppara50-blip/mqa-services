export function getLocalDateInputValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function getParishDateInputValue(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function getLiturgicalCycles(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new RangeError("Provide a date in YYYY-MM-DD format.");

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const selectedDate = new Date(Date.UTC(year, month - 1, day));
  if (
    selectedDate.getUTCFullYear() !== year ||
    selectedDate.getUTCMonth() !== month - 1 ||
    selectedDate.getUTCDate() !== day
  ) {
    throw new RangeError("Provide a valid calendar date.");
  }

  const decemberThird = new Date(Date.UTC(year, 11, 3));
  const firstSundayOfAdvent = new Date(Date.UTC(year, 11, 3 - decemberThird.getUTCDay()));
  const liturgicalYearStart = selectedDate >= firstSundayOfAdvent ? year : year - 1;
  const sundayCycleIndex = ((liturgicalYearStart - 2025) % 3 + 3) % 3;
  const sundayYear = `Year ${["A", "B", "C"][sundayCycleIndex]}`;
  const weekdayCycle = year % 2 === 0 ? "II" : "I";

  return { sundayYear, weekdayCycle };
}
