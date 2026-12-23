import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const familyAccountsTable = pgTable(
  "family_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    username: text("username").notNull(),
    passwordSalt: text("password_salt").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["admin", "member"] })
      .notNull()
      .default("member"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("family_accounts_username_unique").on(table.username),
    uniqueIndex("family_accounts_single_admin")
      .on(table.role)
      .where(sql`${table.role} = 'admin'`),
    index("family_accounts_role_index").on(table.role),
  ],
);

export const familySessionsTable = pgTable(
  "family_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => familyAccountsTable.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("family_sessions_expiry_index").on(table.expiresAt)],
);

export const familyLoginAttemptsTable = pgTable("family_login_attempts", {
  bucketKey: text("bucket_key").primaryKey(),
  windowStartedAt: timestamp("window_started_at", {
    withTimezone: true,
  }).notNull(),
  failedCount: integer("failed_count").notNull().default(0),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }),
});

export type FamilyAccount = typeof familyAccountsTable.$inferSelect;
export type FamilySession = typeof familySessionsTable.$inferSelect;
