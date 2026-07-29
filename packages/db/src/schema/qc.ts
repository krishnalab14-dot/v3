import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'
import { testMasters } from './tests'
import { inventoryBatches } from './inventory'

// ─── QC Materials (control samples) ──────────────────────────────────────
export const qcMaterials = sqliteTable('qc_materials', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  lotNo: text('lot_no').notNull(),
  testMasterId: integer('test_master_id').references(() => testMasters.id),
  level: text('level', { enum: ['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LOW', 'NORMAL', 'HIGH'] }).notNull().default('NORMAL'),
  mean: real('mean'),
  sd: real('sd'),                              // Standard deviation
  cv: real('cv'),                              // Coefficient of variation
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  expiryDate: text('expiry_date'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── QC Rules (Westgard rules configuration) ─────────────────────────────
export const qcRules = sqliteTable('qc_rules', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  ruleCode: text('rule_code', {
    enum: ['1_2S', '1_3S', '2_2S', 'R_4S', '4_1S', '10_X', '8_X', '12_X'],
  }).notNull(),
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── QC Runs ─────────────────────────────────────────────────────────────
export const qcRuns = sqliteTable('qc_runs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  materialId: integer('material_id').notNull().references(() => qcMaterials.id, { onDelete: 'cascade' }),
  batchId: integer('batch_id').references(() => inventoryBatches.id),
  runNo: text('run_no').notNull(),
  runDate: text('run_date').notNull().default("(datetime('now'))"),
  performedBy: integer('performed_by'),
  status: text('status', { enum: ['IN_CONTROL', 'OUT_OF_CONTROL', 'WARNING', 'FAILED'] }).notNull().default('IN_CONTROL'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── QC Results (individual parameter results per run) ───────────────────
export const qcResults = sqliteTable('qc_results', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  runId: integer('run_id').notNull().references(() => qcRuns.id, { onDelete: 'cascade' }),
  parameterName: text('parameter_name').notNull(),
  value: real('value').notNull(),
  mean: real('mean').notNull(),
  sd: real('sd').notNull(),
  deviation: real('deviation').notNull(),         // How many SD from mean
  violatedRule: text('violated_rule'),
  isOutlier: integer('is_outlier', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── QC Failures ────────────────────────────────────────────────────────
export const qcFailures = sqliteTable('qc_failures', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  runId: integer('run_id').notNull().references(() => qcRuns.id, { onDelete: 'cascade' }),
  ruleViolated: text('rule_violated').notNull(),
  description: text('description').notNull(),
  correctiveAction: text('corrective_action'),
  resolvedBy: integer('resolved_by'),
  resolvedAt: text('resolved_at'),
  status: text('status', { enum: ['OPEN', 'RESOLVED', 'ESCALATED'] }).notNull().default('OPEN'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})
