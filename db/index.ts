import { drizzle } from "drizzle-orm/netlify-db";
import * as schema from "./schema";

function connect() {
  return drizzle({ schema });
}

let database: ReturnType<typeof connect> | undefined;

export function getDb() {
  return database ??= connect();
}
