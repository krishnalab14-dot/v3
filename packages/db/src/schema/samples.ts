import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'
import { orders } from './patients'
import { sampleTypes } from './tests'

// ─── Samples ───────────────────────────────────────────────────────────────
export const samples = sqliteTable('samples', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  sid: text('sid').notNull(), // Denormalized from order for display
  barcode: text('barcode'),
  sampleTypeId: integer('sample_type_id').references(() => sampleTypes.id),
  collectionDate: text('collection_date'),
  collectedBy: integer('collected_by'),
  receivedDate: text('received_date'),
  receivedBy: integer('received_by'),
  acceptedDate: text('accepted_date'),
  acceptedBy: integer('accepted_by'),
  rejectedDate: text('rejected_date'),
  rejectedBy: integer('rejected_by'),
  rejectionReason: text('rejection_reason'),
  status: text('status', {
    enum: ['PENDING_COLLECTION', 'COLLECTED', 'RECEIVED', 'ACCEPTED', 'REJECTED', 'RECOLLECTION_REQUESTED'],
  }).notNull().default('PENDING_COLLECTION'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Sample Events (Timeline) ──────────────────────────────────────────────
export const sampleEvents = sqliteTable('sample_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sampleId: integer('sample_id')
    .notNull()
    .references(() => samples.id, { onDelete: 'cascade' }),
  eventType: text('event_type', {
    enum: [
      'COLLECTED',
      'RECEIVED',
      'ACCEPTED',
      'REJECTED',
      'RECOLLECTION_REQUESTED',
      'RECOLLECTED',
      'NOTE_ADDED',
    ],
  }).notNull(),
  actorId: integer('actor_id'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
})
