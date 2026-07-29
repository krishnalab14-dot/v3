import { z } from 'zod'

export const enterResultSchema = z.object({
  orderTestId: z.number().int().positive(),
  parameters: z.array(z.object({
    parameterId: z.number().int().positive(),
    value: z.string(),
  })).min(1),
  notes: z.string().optional(),
})

export const verifyResultSchema = z.object({
  resultHeaderId: z.number().int().positive(),
  notes: z.string().optional(),
})

export const approveResultSchema = z.object({
  resultHeaderId: z.number().int().positive(),
  notes: z.string().optional(),
})

export const amendResultSchema = z.object({
  resultHeaderId: z.number().int().positive(),
  reason: z.string().min(1, 'Amendment reason is required'),
  parameters: z.array(z.object({
    parameterId: z.number().int().positive(),
    value: z.string(),
  })).min(1),
})

export const cancelResultSchema = z.object({
  resultHeaderId: z.number().int().positive(),
  reason: z.string().min(1),
})

export type EnterResultInput = z.infer<typeof enterResultSchema>
export type VerifyResultInput = z.infer<typeof verifyResultSchema>
export type ApproveResultInput = z.infer<typeof approveResultSchema>
export type AmendResultInput = z.infer<typeof amendResultSchema>
export type CancelResultInput = z.infer<typeof cancelResultSchema>
