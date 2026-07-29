import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'
import { testMasters, sampleTypes } from './tests'
import { referralPartners } from './referrals'

// ─── Patients ──────────────────────────────────────────────────────────────
export const patients = sqliteTable('patients', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  patientId: text('patient_id').notNull(), // Display ID e.g. P-000001
  name: text('name').notNull(),
  age: integer('age'),
  dob: text('dob'),
  gender: text('gender', { enum: ['M', 'F', 'O'] }),
  bloodGroup: text('blood_group'),
  email: text('email'),
  phone: text('phone'),
  mobile: text('mobile'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  pincode: text('pincode'),
  aadhaarNo: text('aadhaar_no'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Visits ────────────────────────────────────────────────────────────────
export const visits = sqliteTable('visits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  patientId: integer('patient_id')
    .notNull()
    .references(() => patients.id, { onDelete: 'cascade' }),
  visitNo: text('visit_no').notNull(),
  visitDate: text('visit_date').notNull().default("(datetime('now'))"),
  referralPartnerId: integer('referral_partner_id').references(() => referralPartners.id),
  doctorName: text('doctor_name'),
  department: text('department'),
  notes: text('notes'),
  status: text('status', {
    enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'],
  }).notNull().default('ACTIVE'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Orders (Registrations) ────────────────────────────────────────────────
export const orders = sqliteTable('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  visitId: integer('visit_id')
    .notNull()
    .references(() => visits.id, { onDelete: 'cascade' }),
  patientId: integer('patient_id')
    .notNull()
    .references(() => patients.id),
  sid: text('sid').notNull().unique(), // e.g. CL26-000001
  orderDate: text('order_date').notNull().default("(datetime('now'))"),
  referralPartnerId: integer('referral_partner_id').references(() => referralPartners.id),
  doctorName: text('doctor_name'),
  department: text('department'),
  sampleTypeId: integer('sample_type_id').references(() => sampleTypes.id),
  billingTotal: real('billing_total').notNull().default(0),
  discountAmount: real('discount_amount').notNull().default(0),
  netAmount: real('net_amount').notNull().default(0),
  paymentStatus: text('payment_status', {
    enum: ['PENDING', 'PAID', 'PARTIAL', 'REFUNDED'],
  }).notNull().default('PENDING'),
  status: text('status', {
    enum: ['PENDING', 'COLLECTED', 'RECEIVED', 'PROCESSING', 'COMPLETED', 'CANCELLED'],
  }).notNull().default('PENDING'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Order Tests ───────────────────────────────────────────────────────────
export const orderTests = sqliteTable('order_tests', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  testMasterId: integer('test_master_id')
    .notNull()
    .references(() => testMasters.id),
  testName: text('test_name').notNull(), // Snapshot
  testCode: text('test_code').notNull(), // Snapshot
  department: text('department'), // Snapshot
  sampleTypeId: integer('sample_type_id'),
  price: real('price').notNull().default(0), // Snapshot
  status: text('status', {
    enum: ['PENDING', 'COLLECTED', 'PROCESSING', 'COMPLETED', 'CANCELLED'],
  }).notNull().default('PENDING'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── SID Sequences ─────────────────────────────────────────────────────────
export const sidSequences = sqliteTable('sid_sequences', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  departmentCode: text('department_code').notNull(), // e.g. CL, BIO, HEM
  prefix: text('prefix').notNull(),
  year: text('year').notNull(),
  lastSequence: integer('last_sequence').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Routing Events ────────────────────────────────────────────────────────
export const routingEvents = sqliteTable('routing_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  orderTestId: integer('order_test_id').references(() => orderTests.id),
  fromDepartment: text('from_department'),
  toDepartment: text('to_department'),
  routedBy: integer('routed_by'),
  routedAt: text('routed_at').notNull().default("(datetime('now'))"),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
})
