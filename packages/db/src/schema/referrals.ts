import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { tenants } from './tenants'

// ─── Referral Partners ─────────────────────────────────────────────────────
export const referralPartners = sqliteTable('referral_partners', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  type: text('type', {
    enum: ['HOSPITAL', 'DOCTOR', 'LAB', 'CORPORATE', 'INSURANCE'],
  }).notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  mobile: text('mobile'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  pincode: text('pincode'),
  gstNo: text('gst_no'),
  panNo: text('pan_no'),
  licenseNo: text('license_no'),
  specialization: text('specialization'),
  commissionPercent: real('commission_percent'),
  discountPercent: real('discount_percent'),
  creditLimit: real('credit_limit'),
  paymentTerms: text('payment_terms'),
  notes: text('notes'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Referral Contacts ─────────────────────────────────────────────────────
export const referralContacts = sqliteTable('referral_contacts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  partnerId: integer('partner_id')
    .notNull()
    .references(() => referralPartners.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  designation: text('designation'),
  email: text('email'),
  phone: text('phone'),
  mobile: text('mobile'),
  isPrimary: integer('is_primary', { mode: 'boolean' }).notNull().default(false),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Referral Contracts ────────────────────────────────────────────────────
export const referralContracts = sqliteTable('referral_contracts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  partnerId: integer('partner_id')
    .notNull()
    .references(() => referralPartners.id, { onDelete: 'cascade' }),
  contractNo: text('contract_no').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  commissionPercent: real('commission_percent'),
  discountPercent: real('discount_percent'),
  terms: text('terms'),
  status: text('status', { enum: ['ACTIVE', 'EXPIRED', 'TERMINATED'] })
    .notNull()
    .default('ACTIVE'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Insurance Payers (extension) ──────────────────────────────────────────
export const insurancePayers = sqliteTable('insurance_payers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  partnerId: integer('partner_id')
    .notNull()
    .references(() => referralPartners.id, { onDelete: 'cascade' }),
  providerName: text('provider_name').notNull(),
  policyNo: text('policy_no'),
  tpaName: text('tpa_name'),
  tpaCode: text('tpa_code'),
  coveragePercent: real('coverage_percent'),
  claimProcess: text('claim_process'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})

// ─── Corporate Clients (extension) ─────────────────────────────────────────
export const corporateClients = sqliteTable('corporate_clients', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  partnerId: integer('partner_id')
    .notNull()
    .references(() => referralPartners.id, { onDelete: 'cascade' }),
  companyName: text('company_name').notNull(),
  employeeCount: integer('employee_count'),
  contractType: text('contract_type'),
  billingCycle: text('billing_cycle'),
  creditDays: integer('credit_days'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .default("(datetime('now'))"),
  updatedAt: text('updated_at')
    .notNull()
    .default("(datetime('now'))"),
})
