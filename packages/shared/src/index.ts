import { z } from 'zod'

// ─── Enums ──────────────────────────────────────────────────────────────────
export const UserRole = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  TENANT_ADMIN: 'TENANT_ADMIN',
  LAB_MANAGER: 'LAB_MANAGER',
  PATHOLOGIST: 'PATHOLOGIST',
  TECHNICIAN: 'TECHNICIAN',
  PHLEBOTOMIST: 'PHLEBOTOMIST',
  RECEPTIONIST: 'RECEPTIONIST',
  VIEWER: 'VIEWER',
} as const

export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const TenantStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  INACTIVE: 'INACTIVE',
} as const

export type TenantStatus = (typeof TenantStatus)[keyof typeof TenantStatus]

export const UserStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  LOCKED: 'LOCKED',
} as const

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus]

// ─── Schemas ────────────────────────────────────────────────────────────────
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export const createTenantSchema = z.object({
  name: z.string().min(2).max(200),
  code: z.string().min(2).max(20),
})

export const createUserSchema = z.object({
  tenantId: z.number().int().positive(),
  name: z.string().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.nativeEnum(UserRole),
})

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: z.object({
    id: z.number(),
    name: z.string(),
    email: z.string(),
    role: z.nativeEnum(UserRole),
    tenantId: z.number(),
  }),
})

export const refreshSchema = z.object({
  refreshToken: z.string(),
})

// ─── Test Master Schemas ─────────────────────────────────────────────────────
export const testCategorySchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(20),
  description: z.string().optional(),
})

export const testMasterSchema = z.object({
  categoryId: z.number().int().positive().optional(),
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(500),
  department: z.string().max(200).optional(),
  sampleTypeId: z.number().int().positive().optional(),
  methodologyId: z.number().int().positive().optional(),
  tatMinutes: z.number().int().positive().optional(),
  price: z.number().nonnegative().optional(),
  description: z.string().optional(),
})

export const testParameterSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(50),
  unitId: z.number().int().positive().optional(),
  dataType: z.enum(['NUMERIC', 'TEXT', 'SELECT']).default('TEXT'),
  options: z.string().optional(),
  sortOrder: z.number().int().default(0),
})

export const referenceRangeSchema = z.object({
  gender: z.enum(['M', 'F', 'ALL']).default('ALL'),
  ageFrom: z.number().int().nonnegative().optional(),
  ageTo: z.number().int().nonnegative().optional(),
  low: z.string().optional(),
  high: z.string().optional(),
  criticalLow: z.string().optional(),
  criticalHigh: z.string().optional(),
})

export type TestCategoryInput = z.infer<typeof testCategorySchema>
export type TestMasterInput = z.infer<typeof testMasterSchema>
export type TestParameterInput = z.infer<typeof testParameterSchema>
export type ReferenceRangeInput = z.infer<typeof referenceRangeSchema>

export type LoginInput = z.infer<typeof loginSchema>
export type LoginResponse = z.infer<typeof loginResponseSchema>
export type CreateTenantInput = z.infer<typeof createTenantSchema>
export type CreateUserInput = z.infer<typeof createUserSchema>
export type RefreshInput = z.infer<typeof refreshSchema>

// ─── Report Schemas ─────────────────────────────────────────────────────────
export const ReportStatus = {
  DRAFT: 'DRAFT',
  PARTIAL: 'PARTIAL',
  FINAL: 'FINAL',
  DISPATCHED: 'DISPATCHED',
  AMENDED: 'AMENDED',
  CANCELLED: 'CANCELLED',
} as const

export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus]

export const DispatchMode = {
  PRINT: 'PRINT',
  EMAIL: 'EMAIL',
  WHATSAPP: 'WHATSAPP',
  SMS: 'SMS',
  PORTAL: 'PORTAL',
  API: 'API',
} as const

export type DispatchMode = (typeof DispatchMode)[keyof typeof DispatchMode]

// ─── Billing Schemas ─────────────────────────────────────────────────────────
export const PaymentMode = {
  CASH: 'CASH',
  CARD: 'CARD',
  UPI: 'UPI',
  BANK_TRANSFER: 'BANK_TRANSFER',
  CREDIT: 'CREDIT',
  INSURANCE: 'INSURANCE',
  CORPORATE: 'CORPORATE',
} as const

export type PaymentMode = (typeof PaymentMode)[keyof typeof PaymentMode]

export const InvoiceStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  PARTIAL: 'PARTIAL',
  OVERDUE: 'OVERDUE',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
} as const

export type InvoiceStatus = (typeof InvoiceStatus)[keyof typeof InvoiceStatus]

export const RefundMode = {
  CASH: 'CASH',
  CARD: 'CARD',
  UPI: 'UPI',
  BANK_TRANSFER: 'BANK_TRANSFER',
  ADJUSTMENT: 'ADJUSTMENT',
} as const

export type RefundMode = (typeof RefundMode)[keyof typeof RefundMode]
