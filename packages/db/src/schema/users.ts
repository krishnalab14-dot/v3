import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', {
    enum: [
      'SUPER_ADMIN',
      'TENANT_ADMIN',
      'LAB_MANAGER',
      'PATHOLOGIST',
      'TECHNICIAN',
      'PHLEBOTOMIST',
      'RECEPTIONIST',
      'VIEWER',
    ],
  }).notNull().default('VIEWER'),
  status: text('status', { enum: ['ACTIVE', 'INACTIVE', 'LOCKED'] })
    .notNull()
    .default('ACTIVE'),
  lastLoginAt: text('last_login_at'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})
