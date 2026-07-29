import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'
import { orders } from './patients'

// ─── Discounts (admin-approved discount tiers) ─────────────────────────────
export const discounts = sqliteTable('discounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  type: text('type', { enum: ['PERCENTAGE', 'FIXED'] }).notNull().default('PERCENTAGE'),
  value: real('value').notNull().default(0),
  maxAmount: real('max_amount'),                    // Cap for percentage discounts
  minOrderAmount: real('min_order_amount'),
  applicableTo: text('applicable_to', { enum: ['ALL', 'SELF', 'CORPORATE', 'INSURANCE'] }).notNull().default('ALL'),
  requiresApproval: integer('requires_approval', { mode: 'boolean' }).notNull().default(false),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Invoices ──────────────────────────────────────────────────────────────
export const invoices = sqliteTable('invoices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' })
    .unique(),
  invoiceNo: text('invoice_no').notNull(),           // Auto e.g. INV-000001
  subtotal: real('subtotal').notNull().default(0),   // Sum of test prices
  discountId: integer('discount_id').references(() => discounts.id),
  discountType: text('discount_type', { enum: ['PERCENTAGE', 'FIXED'] }),
  discountValue: real('discount_value'),
  discountAmount: real('discount_amount').notNull().default(0),
  taxPercent: real('tax_percent').notNull().default(0),
  taxAmount: real('tax_amount').notNull().default(0),
  totalAmount: real('total_amount').notNull().default(0),
  paidAmount: real('paid_amount').notNull().default(0),
  dueAmount: real('due_amount').notNull().default(0),
  status: text('status', {
    enum: ['PENDING', 'PAID', 'PARTIAL', 'OVERDUE', 'CANCELLED', 'REFUNDED'],
  }).notNull().default('PENDING'),
  billingMode: text('billing_mode', {
    enum: ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CREDIT', 'INSURANCE', 'CORPORATE'],
  }).default('CASH'),
  dueDate: text('due_date'),
  notes: text('notes'),
  createdBy: integer('created_by'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Invoice Items ─────────────────────────────────────────────────────────
export const invoiceItems = sqliteTable('invoice_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  invoiceId: integer('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  orderTestId: integer('order_test_id'),
  itemName: text('item_name').notNull(),             // Snapshot of test name
  itemCode: text('item_code').notNull(),             // Snapshot of test code
  quantity: integer('quantity').notNull().default(1),
  unitPrice: real('unit_price').notNull().default(0),
  totalPrice: real('total_price').notNull().default(0),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Payments ──────────────────────────────────────────────────────────────
export const payments = sqliteTable('payments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  invoiceId: integer('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  paymentNo: text('payment_no').notNull(),           // Auto e.g. PAY-000001
  amount: real('amount').notNull().default(0),
  paymentMode: text('payment_mode', {
    enum: ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CREDIT', 'INSURANCE', 'CORPORATE'],
  }).notNull().default('CASH'),
  referenceNo: text('reference_no'),                 // Transaction ID, cheque no, etc.
  notes: text('notes'),
  receivedBy: integer('received_by'),
  receivedAt: text('received_at').notNull().default("(datetime('now'))"),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Refunds ───────────────────────────────────────────────────────────────
export const refunds = sqliteTable('refunds', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  invoiceId: integer('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  paymentId: integer('payment_id').references(() => payments.id),
  refundNo: text('refund_no').notNull(),             // Auto e.g. RFD-000001
  amount: real('amount').notNull().default(0),
  reason: text('reason').notNull(),
  refundMode: text('refund_mode', {
    enum: ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'ADJUSTMENT'],
  }).notNull().default('CASH'),
  processedBy: integer('processed_by'),
  processedAt: text('processed_at').notNull().default("(datetime('now'))"),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Billing Adjustments ───────────────────────────────────────────────────
export const billingAdjustments = sqliteTable('billing_adjustments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  invoiceId: integer('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['DISCOUNT', 'SURCHARGE', 'TAX_ADJUSTMENT', 'ROUNDING', 'CORRECTION'] }).notNull(),
  amount: real('amount').notNull().default(0),
  reason: text('reason').notNull(),
  approvedBy: integer('approved_by'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})
