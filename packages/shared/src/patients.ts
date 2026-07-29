import { z } from 'zod'

export const patientSchema = z.object({
  name: z.string().min(1).max(500),
  age: z.number().int().nonnegative().optional(),
  dob: z.string().optional(),
  gender: z.enum(['M', 'F', 'O']).optional(),
  bloodGroup: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  aadhaarNo: z.string().optional(),
  notes: z.string().optional(),
})

export const registrationSchema = z.object({
  patientId: z.number().int().positive(),
  referralPartnerId: z.number().int().positive().optional(),
  doctorName: z.string().optional(),
  department: z.string().optional(),
  notes: z.string().optional(),
  testIds: z.array(z.number().int().positive()).min(1, 'At least one test must be selected'),
  discountAmount: z.number().nonnegative().default(0),
})

export const newPatientRegistrationSchema = z.object({
  patient: patientSchema,
  registration: z.object({
    referralPartnerId: z.number().int().positive().optional(),
    doctorName: z.string().optional(),
    department: z.string().optional(),
    notes: z.string().optional(),
    testIds: z.array(z.number().int().positive()).min(1, 'At least one test must be selected'),
    discountAmount: z.number().nonnegative().default(0),
  }),
})

export type PatientInput = z.infer<typeof patientSchema>
export type RegistrationInput = z.infer<typeof registrationSchema>
export type NewPatientRegistrationInput = z.infer<typeof newPatientRegistrationSchema>
