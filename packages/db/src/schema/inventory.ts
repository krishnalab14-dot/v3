import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'

// ─── Vendors ──────────────────────────────────────────────────────────────
export const vendors = sqliteTable('vendors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  contactPerson: text('contact_person'),
  email: text('email'),
  phone: text('phone'),
  address: text('address'),
  gstNo: text('gst_no'),
  paymentTerms: text('payment_terms'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Inventory Items ─────────────────────────────────────────────────────
export const inventoryItems = sqliteTable('inventory_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  category: text('category', {
    enum: ['REAGENT', 'CONSUMABLE', 'STATIONERY', 'EQUIPMENT', 'OTHER'],
  }).notNull().default('REAGENT'),
  unit: text('unit').notNull().default('NOS'), // mL, pack, box, etc.
  unitCost: real('unit_cost').notNull().default(0),
  currentStock: real('current_stock').notNull().default(0),
  minStockLevel: real('min_stock_level').default(0),
  maxStockLevel: real('max_stock_level'),
  storageCondition: text('storage_condition'),
  department: text('department'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Inventory Batches ────────────────────────────────────────────────────
export const inventoryBatches = sqliteTable('inventory_batches', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  itemId: integer('item_id').notNull().references(() => inventoryItems.id, { onDelete: 'cascade' }),
  batchNo: text('batch_no').notNull(),
  mfgDate: text('mfg_date'),
  expDate: text('exp_date'),
  quantity: real('quantity').notNull().default(0),
  remainingQty: real('remaining_qty').notNull().default(0),
  unitCost: real('unit_cost').notNull().default(0),
  receivedDate: text('received_date'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Stock Movements ─────────────────────────────────────────────────────
export const stockMovements = sqliteTable('stock_movements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  itemId: integer('item_id').notNull().references(() => inventoryItems.id, { onDelete: 'cascade' }),
  batchId: integer('batch_id').references(() => inventoryBatches.id),
  type: text('type', { enum: ['IN', 'OUT', 'ADJUSTMENT', 'RETURN', 'EXPIRED', 'TRANSFER'] }).notNull(),
  quantity: real('quantity').notNull(),
  balanceBefore: real('balance_before').notNull().default(0),
  balanceAfter: real('balance_after').notNull().default(0),
  referenceType: text('reference_type'),
  referenceId: integer('reference_id'),
  notes: text('notes'),
  createdBy: integer('created_by'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Purchase Orders ─────────────────────────────────────────────────────
export const purchaseOrders = sqliteTable('purchase_orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  poNo: text('po_no').notNull(),
  vendorId: integer('vendor_id').references(() => vendors.id),
  orderDate: text('order_date').notNull().default("(datetime('now'))"),
  expectedDelivery: text('expected_delivery'),
  status: text('status', {
    enum: ['DRAFT', 'ORDERED', 'PARTIAL', 'RECEIVED', 'CANCELLED'],
  }).notNull().default('DRAFT'),
  totalAmount: real('total_amount').notNull().default(0),
  notes: text('notes'),
  createdBy: integer('created_by'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
  updatedAt: text('updated_at').notNull().default("(datetime('now'))"),
})

// ─── Purchase Order Items ─────────────────────────────────────────────────
export const purchaseOrderItems = sqliteTable('purchase_order_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  poId: integer('po_id').notNull().references(() => purchaseOrders.id, { onDelete: 'cascade' }),
  itemId: integer('item_id').notNull().references(() => inventoryItems.id),
  quantity: real('quantity').notNull().default(0),
  unitCost: real('unit_cost').notNull().default(0),
  totalCost: real('total_cost').notNull().default(0),
  receivedQty: real('received_qty').notNull().default(0),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Goods Receipts ──────────────────────────────────────────────────────
export const goodsReceipts = sqliteTable('goods_receipts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  poId: integer('po_id').references(() => purchaseOrders.id),
  receiptNo: text('receipt_no').notNull(),
  receiptDate: text('receipt_date').notNull().default("(datetime('now'))"),
  notes: text('notes'),
  receivedBy: integer('received_by'),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})

// ─── Goods Receipt Items ─────────────────────────────────────────────────
export const goodsReceiptItems = sqliteTable('goods_receipt_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  receiptId: integer('receipt_id').notNull().references(() => goodsReceipts.id, { onDelete: 'cascade' }),
  poItemId: integer('po_item_id').references(() => purchaseOrderItems.id),
  itemId: integer('item_id').notNull().references(() => inventoryItems.id),
  batchNo: text('batch_no'),
  mfgDate: text('mfg_date'),
  expDate: text('exp_date'),
  quantity: real('quantity').notNull(),
  unitCost: real('unit_cost').notNull().default(0),
  totalCost: real('total_cost').notNull().default(0),
  createdAt: text('created_at').notNull().default("(datetime('now'))"),
})
