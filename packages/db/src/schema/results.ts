import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'
import { orderTests } from './patients'
import { testParameters } from './tests'

// ─── Result Headers ────────────────────────────────────────────────────────
export const resultHeaders = sqliteTable('result_headers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  orderTestId: integer('order_test_id')
    .notNull()
    .references(() => orderTests.id, { onDelete: 'cascade' })
    .unique(),
  status: text('status', {
    enum: ['PENDING', 'IN_PROGRESS', 'ENTERED', 'VERIFIED', 'APPROVED', 'AMENDED', 'CANCELLED'],
  }).notNull().default('PENDING'),
  enteredBy: integer('entered_by'),
  enteredAt: text('entered_at'),
  verifiedBy: integer('verified_by'),
  verifiedAt: text('verified_at'),
  approvedBy: integer('approved_by'),
  approvedAt: text('approved_at'),
  amendedBy: integer('amended_by'),
  amendedAt: text('amended_at'),
  amendmentReason: text('amendment_reason'),
  isAmended: integer('is_amended', { mode: 'boolean' }).notNull().default(false),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Result Parameters ─────────────────────────────────────────────────────
export const resultParameters = sqliteTable('result_parameters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  resultHeaderId: integer('result_header_id')
    .notNull()
    .references(() => resultHeaders.id, { onDelete: 'cascade' }),
  parameterId: integer('parameter_id')
    .notNull()
    .references(() => testParameters.id),
  parameterName: text('parameter_name').notNull(), // Snapshot
  parameterCode: text('parameter_code').notNull(), // Snapshot
  dataType: text('data_type', { enum: ['NUMERIC', 'TEXT', 'SELECT'] }).notNull(),
  value: text('value'),
  unitName: text('unit_name'),
  refLow: text('ref_low'), // Snapshot from reference_range
  refHigh: text('ref_high'),
  criticalLow: text('critical_low'),
  criticalHigh: text('critical_high'),
  flag: text('flag', {
    enum: ['NORMAL', 'ABNORMAL', 'HIGH', 'LOW', 'CRITICAL_HIGH', 'CRITICAL_LOW', 'PENDING'],
  }).notNull().default('PENDING'),
  options: text('options'), // Snapshot for SELECT type
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Result Events ─────────────────────────────────────────────────────────
export const resultEvents = sqliteTable('result_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  resultHeaderId: integer('result_header_id')
    .notNull()
    .references(() => resultHeaders.id, { onDelete: 'cascade' }),
  eventType: text('event_type', {
    enum: ['ENTERED', 'VERIFIED', 'APPROVED', 'AMENDED', 'CANCELLED', 'NOTE_ADDED'],
  }).notNull(),
  actorId: integer('actor_id'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
})
