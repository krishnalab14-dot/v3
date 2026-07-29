import { z } from 'zod'

export const ReferralType = {
  HOSPITAL: 'HOSPITAL',
  DOCTOR: 'DOCTOR',
  LAB: 'LAB',
  CORPORATE: 'CORPORATE',
  INSURANCE: 'INSURANCE',
} as const

export type ReferralType = (typeof ReferralType)[keyof typeof ReferralType]

export const referralPartnerSchema = z.object({
  type: z.enum(['HOSPITAL', 'DOCTOR', 'LAB', 'CORPORATE', 'INSURANCE']),
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(500),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  gstNo: z.string().optional(),
  panNo: z.string().optional(),
  licenseNo: z.string().optional(),
  specialization: z.string().optional(),
  commissionPercent: z.number().nonnegative().optional(),
  discountPercent: z.number().nonnegative().optional(),
  creditLimit: z.number().nonnegative().optional(),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
})

export const referralContactSchema = z.object({
  name: z.string().min(1).max(200),
  designation: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  isPrimary: z.boolean().default(false),
})

export const referralContractSchema = z.object({
  contractNo: z.string().min(1).max(100),
  startDate: z.string(),
  endDate: z.string().optional(),
  commissionPercent: z.number().nonnegative().optional(),
  discountPercent: z.number().nonnegative().optional(),
  terms: z.string().optional(),
})

export const insurancePayerSchema = z.object({
  providerName: z.string().min(1).max(200),
  policyNo: z.string().optional(),
  tpaName: z.string().optional(),
  tpaCode: z.string().optional(),
  coveragePercent: z.number().nonnegative().optional(),
  claimProcess: z.string().optional(),
})

export const corporateClientSchema = z.object({
  companyName: z.string().min(1).max(200),
  employeeCount: z.number().int().positive().optional(),
  contractType: z.string().optional(),
  billingCycle: z.string().optional(),
  creditDays: z.number().int().positive().optional(),
})

export type ReferralPartnerInput = z.infer<typeof referralPartnerSchema>
export type ReferralContactInput = z.infer<typeof referralContactSchema>
export type ReferralContractInput = z.infer<typeof referralContractSchema>
