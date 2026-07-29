import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar
} from "drizzle-orm/pg-core";

export const tenantStatusEnum = pgEnum("tenant_status", ["ACTIVE", "INACTIVE"]);
export const userRoleEnum = pgEnum("user_role", [
  "SUPER_ADMIN",
  "TENANT_ADMIN",
  "LAB_MANAGER",
  "PATHOLOGIST",
  "TECHNICIAN",
  "PHLEBOTOMIST",
  "RECEPTIONIST",
  "VIEWER"
]);
export const userStatusEnum = pgEnum("user_status", ["ACTIVE", "INACTIVE", "LOCKED"]);
export const sessionStatusEnum = pgEnum("session_status", ["ACTIVE", "REVOKED", "EXPIRED"]);
export const auditActionEnum = pgEnum("audit_action", [
  "CREATE",
  "UPDATE",
  "DELETE",
  "LOGIN",
  "LOGOUT",
  "REFRESH",
  "VERIFY",
  "APPROVE",
  "AMEND"
]);

export const tenants = pgTable(
  "tenants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    code: varchar("code", { length: 32 }).notNull(),
    status: tenantStatusEnum("status").notNull().default("ACTIVE"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    codeUnique: uniqueIndex("tenants_code_unique").on(table.code),
    statusIdx: index("tenants_status_idx").on(table.status)
  })
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: userRoleEnum("role").notNull(),
    status: userStatusEnum("status").notNull().default("ACTIVE"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    tenantEmailUnique: uniqueIndex("users_tenant_email_unique").on(table.tenantId, table.email),
    tenantRoleIdx: index("users_tenant_role_idx").on(table.tenantId, table.role),
    tenantStatusIdx: index("users_tenant_status_idx").on(table.tenantId, table.status)
  })
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    refreshTokenHash: varchar("refresh_token_hash", { length: 128 }).notNull(),
    status: sessionStatusEnum("status").notNull().default("ACTIVE"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    refreshHashUnique: uniqueIndex("sessions_refresh_hash_unique").on(table.refreshTokenHash),
    tenantUserIdx: index("sessions_tenant_user_idx").on(table.tenantId, table.userId),
    statusIdx: index("sessions_status_idx").on(table.status, table.expiresAt)
  })
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    entityType: varchar("entity_type", { length: 80 }).notNull(),
    entityId: uuid("entity_id"),
    action: auditActionEnum("action").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    tenantEntityIdx: index("audit_logs_tenant_entity_idx").on(table.tenantId, table.entityType, table.entityId),
    actorIdx: index("audit_logs_actor_idx").on(table.actorUserId),
    createdIdx: index("audit_logs_created_idx").on(table.createdAt)
  })
);

export type Tenant = typeof tenants.$inferSelect;
export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
