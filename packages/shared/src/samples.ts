import { z } from 'zod'

export const collectSampleSchema = z.object({
  sampleId: z.number().int().positive(),
  barcode: z.string().optional(),
  notes: z.string().optional(),
})

export const receiveSampleSchema = z.object({
  sampleId: z.number().int().positive(),
  notes: z.string().optional(),
})

export const acceptSampleSchema = z.object({
  sampleId: z.number().int().positive(),
  notes: z.string().optional(),
})

export const rejectSampleSchema = z.object({
  sampleId: z.number().int().positive(),
  reason: z.string().min(1, 'Rejection reason is required'),
  notes: z.string().optional(),
})

export const recollectSampleSchema = z.object({
  sampleId: z.number().int().positive(),
  notes: z.string().optional(),
})

export type CollectSampleInput = z.infer<typeof collectSampleSchema>
export type ReceiveSampleInput = z.infer<typeof receiveSampleSchema>
export type AcceptSampleInput = z.infer<typeof acceptSampleSchema>
export type RejectSampleInput = z.infer<typeof rejectSampleSchema>
export type RecollectSampleInput = z.infer<typeof recollectSampleSchema>
