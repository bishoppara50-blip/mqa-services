import { connection } from "next/server";
import ReadingBrowser from "./ReadingBrowser";
import { getParishDateInputValue } from "@/lib/dates";

export default async function ReadingsPage() {
  await connection();
  return <ReadingBrowser initialDate={getParishDateInputValue()} />;
}
