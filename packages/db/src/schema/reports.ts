import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'
import { orders } from './patients'

// ─── Report Templates ──────────────────────────────────────────────────────
export const reportTemplates = sqliteTable('report_templates', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  description: text('description'),
  headerHtml: text('header_html'),       // Custom header content
  footerHtml: text('footer_html'),       // Custom footer content
  logoUrl: text('logo_url'),             // Lab logo
  showHeader: integer('show_header', { mode: 'boolean' }).notNull().default(true),
  showFooter: integer('show_footer', { mode: 'boolean' }).notNull().default(true),
  showBarcode: integer('show_barcode', { mode: 'boolean' }).notNull().default(true),
  showSignature: integer('show_signature', { mode: 'boolean' }).notNull().default(true),
  paperSize: text('paper_size', { enum: ['A4', 'LETTER', 'THERMAL'] }).notNull().default('A4'),
  orientation: text('orientation', { enum: ['PORTRAIT', 'LANDSCAPE'] }).notNull().default('PORTRAIT'),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Reports ───────────────────────────────────────────────────────────────
export const reports = sqliteTable('reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  reportNo: text('report_no').notNull(),  // Auto-generated like RPT-000001
  templateId: integer('template_id').references(() => reportTemplates.id),
  status: text('status', {
    enum: ['DRAFT', 'PARTIAL', 'FINAL', 'DISPATCHED', 'AMENDED', 'CANCELLED'],
  }).notNull().default('DRAFT'),
  isPartial: integer('is_partial', { mode: 'boolean' }).notNull().default(false),
  generatedBy: integer('generated_by'),
  generatedAt: text('generated_at'),
  finalizedBy: integer('finalized_by'),
  finalizedAt: text('finalized_at'),
  dispatchedBy: integer('dispatched_by'),
  dispatchedAt: text('dispatched_at'),
  amendedBy: integer('amended_by'),
  amendedAt: text('amended_at'),
  amendmentReason: text('amendment_reason'),
  isAmended: integer('is_amended', { mode: 'boolean' }).notNull().default(false),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Report Sections (grouped test categories in the report) ───────────────
export const reportSections = sqliteTable('report_sections', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reportId: integer('report_id')
    .notNull()
    .references(() => reports.id, { onDelete: 'cascade' }),
  sectionName: text('section_name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Report Snapshots (immutable copy at finalization time) ────────────────
export const reportSnapshots = sqliteTable('report_snapshots', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reportId: integer('report_id')
    .notNull()
    .references(() => reports.id, { onDelete: 'cascade' }),
  snapshotType: text('snapshot_type', {
    enum: ['FINAL', 'AMENDED', 'REPRINT'],
  }).notNull(),
  snapshotData: text('snapshot_data').notNull(), // JSON blob of the full report
  version: integer('version').notNull().default(1),
  createdBy: integer('created_by'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Report Dispatches ─────────────────────────────────────────────────────
export const reportDispatches = sqliteTable('report_dispatches', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reportId: integer('report_id')
    .notNull()
    .references(() => reports.id, { onDelete: 'cascade' }),
  dispatchMode: text('dispatch_mode', {
    enum: ['PRINT', 'EMAIL', 'WHATSAPP', 'SMS', 'PORTAL', 'API'],
  }).notNull(),
  recipient: text('recipient'),          // Email address, phone number, etc.
  status: text('status', {
    enum: ['PENDING', 'SENT', 'DELIVERED', 'FAILED', 'RETRY'],
  }).notNull().default('PENDING'),
  sentAt: text('sent_at'),
  deliveredAt: text('delivered_at'),
  errorMessage: text('error_message'),
  referenceId: text('reference_id'),     // External service reference
  createdBy: integer('created_by'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})
