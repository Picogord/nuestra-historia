import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid, date } from "drizzle-orm/pg-core";
import { familyAccountsTable } from "./family";

export const familyPeopleTable = pgTable("family_people", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  birthDate: date("birth_date"),
  deathDate: date("death_date"),
  notes: text("notes"),
  createdByAccountId: uuid("created_by_account_id").references(() => familyAccountsTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("family_people_name_idx").on(table.fullName)]);

export const familyRelationshipsTable = pgTable("family_relationships", {
  id: uuid("id").defaultRandom().primaryKey(),
  personId: uuid("person_id").notNull().references(() => familyPeopleTable.id, { onDelete: "cascade" }),
  relatedPersonId: uuid("related_person_id").notNull().references(() => familyPeopleTable.id, { onDelete: "cascade" }),
  relationshipType: text("relationship_type", { enum: ["parent", "child", "spouse", "sibling"] }).notNull(),
  createdByAccountId: uuid("created_by_account_id").references(() => familyAccountsTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("family_relationships_unique").on(table.personId, table.relatedPersonId, table.relationshipType)]);

export const familyStoriesTable = pgTable("family_stories", {
  id: uuid("id").defaultRandom().primaryKey(), title: text("title").notNull(), body: text("body").notNull(),
  eventDate: date("event_date"), authorAccountId: uuid("author_account_id").references(() => familyAccountsTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("family_stories_created_idx").on(table.createdAt)]);

export const familyEventsTable = pgTable("family_events", {
  id: uuid("id").defaultRandom().primaryKey(), title: text("title").notNull(), description: text("description"),
  eventDate: date("event_date").notNull(), eventType: text("event_type", { enum: ["birthday", "anniversary", "memorial", "other"] }).notNull().default("other"),
  createdByAccountId: uuid("created_by_account_id").references(() => familyAccountsTable.id, { onDelete: "set null" }), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("family_events_date_idx").on(table.eventDate)]);

export const familyPhotosTable = pgTable("family_photos", {
  id: uuid("id").defaultRandom().primaryKey(), title: text("title").notNull(), description: text("description"),
  storagePath: text("storage_path").notNull().unique(), mimeType: text("mime_type").notNull(), fileSize: integer("file_size").notNull(),
  uploadedByAccountId: uuid("uploaded_by_account_id").references(() => familyAccountsTable.id, { onDelete: "set null" }), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("family_photos_created_idx").on(table.createdAt)]);
