import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'

// ─── Sample Types ──────────────────────────────────────────────────────────
export const sampleTypes = sqliteTable('sample_types', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Units of Measure ──────────────────────────────────────────────────────
export const units = sqliteTable('units', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Test Methodologies ────────────────────────────────────────────────────
export const testMethodologies = sqliteTable('test_methodologies', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Test Categories ───────────────────────────────────────────────────────
export const testCategories = sqliteTable('test_categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Test Masters ──────────────────────────────────────────────────────────
export const testMasters = sqliteTable('test_masters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  categoryId: integer('category_id').references(() => testCategories.id),
  code: text('code').notNull(),
  name: text('name').notNull(),
  department: text('department'),
  sampleTypeId: integer('sample_type_id').references(() => sampleTypes.id),
  methodologyId: integer('methodology_id').references(() => testMethodologies.id),
  tatMinutes: integer('tat_minutes'),
  price: real('price'),
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Test Parameters ───────────────────────────────────────────────────────
export const testParameters = sqliteTable('test_parameters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  testMasterId: integer('test_master_id')
    .notNull()
    .references(() => testMasters.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  unitId: integer('unit_id').references(() => units.id),
  dataType: text('data_type', { enum: ['NUMERIC', 'TEXT', 'SELECT'] })
    .notNull()
    .default('TEXT'),
  options: text('options'), // JSON string for SELECT type
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Reference Ranges ──────────────────────────────────────────────────────
export const referenceRanges = sqliteTable('reference_ranges', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  parameterId: integer('parameter_id')
    .notNull()
    .references(() => testParameters.id, { onDelete: 'cascade' }),
  gender: text('gender', { enum: ['M', 'F', 'ALL'] }).notNull().default('ALL'),
  ageFrom: integer('age_from'),
  ageTo: integer('age_to'),
  low: text('low'),
  high: text('high'),
  criticalLow: text('critical_low'),
  criticalHigh: text('critical_high'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})
