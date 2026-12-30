import { sql } from "drizzle-orm";
import { boolean, index, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core";

const timestampColumn = (name: string) => timestamp(name, { withTimezone: true, mode: "string" });

export const announcements = pgTable("announcements", {
  id: text().primaryKey().default(sql`gen_random_uuid()::text`),
  title: text().notNull(),
  description: text().notNull(),
  imageUrl: text("image_url"),
  category: text().notNull(),
  priority: text().notNull().default("NORMAL"),
  featured: boolean().notNull().default(false),
  publishAt: timestampColumn("publish_at"),
  expiresAt: timestampColumn("expires_at"),
  status: text().notNull().default("DRAFT"),
  createdAt: timestampColumn("created_at").notNull().defaultNow(),
  updatedAt: timestampColumn("updated_at").notNull().defaultNow(),
});

export const massSchedules = pgTable("mass_schedules", {
  id: text().primaryKey().default(sql`gen_random_uuid()::text`),
  date: timestampColumn("date"),
  days: smallint().array(),
  endDate: timestampColumn("end_date"),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  category: text().notNull(),
  language: text().notNull().default("English"),
  description: text(),
  notes: text(),
  published: boolean().notNull().default(false),
  locationId: text("location_id"),
  priestId: text("priest_id"),
  recurrence: text(),
  createdById: text("created_by_id"),
  createdAt: timestampColumn("created_at").notNull().defaultNow(),
  updatedAt: timestampColumn("updated_at").notNull().defaultNow(),
}, (table) => [
  index("mass_schedules_date_idx").on(table.published, table.date),
  index("mass_schedules_priest_date_idx").on(table.priestId, table.date),
]);

export const contentImports = pgTable("content_imports", {
  name: text().primaryKey(),
});

export const contentAdministrators = pgTable("content_administrators", {
  userId: text("user_id").primaryKey(),
});
