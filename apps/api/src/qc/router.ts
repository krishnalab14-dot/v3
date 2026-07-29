import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireRole } from '../middleware/rbac'

// Simulated Westgard rule evaluation
function evaluateWestgardRules(value: number, mean: number, sd: number): { violated: boolean; rule: string; description: string }[] {
  const violations: { violated: boolean; rule: string; description: string }[] = []
  const z = Math.abs(value - mean) / sd

  // 1-2S Warning rule (1 value exceeds 2 SD)
  if (z > 2) violations.push({ violated: true, rule: '1_2S', description: '1 value exceeds 2 SD (warning)' })

  // 1-3S Rejection rule (1 value exceeds 3 SD)
  if (z > 3) violations.push({ violated: true, rule: '1_3S', description: '1 value exceeds 3 SD (reject)' })

  return violations
}

export const qcRouter = t.router({
  // ─── Materials ───────────────────────────────────────────────────
  listMaterials: t.procedure
    .use(requireAuth)
    .input(z.object({ isActive: z.boolean().optional() }).optional())
    .query(({ ctx, input }) => {
      const { getDb, qcMaterials, eq, and, asc } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(qcMaterials.tenantId, ctx.tenantId!)]
      if (input?.isActive !== undefined) conditions.push(eq(qcMaterials.isActive, input.isActive))
      return db.select().from(qcMaterials).where(and(...conditions)).orderBy(asc(qcMaterials.name)).all()
    }),

  createMaterial: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      name: z.string().min(1),
      code: z.string().min(1),
      lotNo: z.string().min(1),
      testMasterId: z.number().int().positive().optional(),
      level: z.enum(['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LOW', 'NORMAL', 'HIGH']).default('NORMAL'),
      mean: z.number().optional(),
      sd: z.number().optional(),
      cv: z.number().optional(),
      expiryDate: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, qcMaterials } = _r('@v3/db')
      const db = getDb()
      const [m] = db.insert(qcMaterials).values({ tenantId: ctx.tenantId!, ...input }).returning().all()
      return m
    }),

  updateMaterial: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      id: z.number().int().positive(),
      mean: z.number().optional(),
      sd: z.number().optional(),
      cv: z.number().optional(),
      isActive: z.boolean().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ input }) => {
      const { getDb, qcMaterials, eq } = _r('@v3/db')
      const db = getDb()
      const { id, ...updates } = input
      db.update(qcMaterials).set({ ...updates, updatedAt: new Date().toISOString() }).where(eq(qcMaterials.id, id)).run()
      return { success: true }
    }),

  // ─── QC Runs ────────────────────────────────────────────────────
  listRuns: t.procedure
    .use(requireAuth)
    .input(z.object({
      materialId: z.number().int().positive().optional(),
      status: z.enum(['IN_CONTROL', 'OUT_OF_CONTROL', 'WARNING', 'FAILED']).optional(),
      limit: z.number().int().positive().default(50),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, qcRuns, qcMaterials, eq, and, desc } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(qcRuns.tenantId, ctx.tenantId!)]
      if (input?.materialId) conditions.push(eq(qcRuns.materialId, input.materialId))
      if (input?.status) conditions.push(eq(qcRuns.status, input.status))
      const limitVal = input?.limit || 50

      return db.select({
        id: qcRuns.id,
        runNo: qcRuns.runNo,
        runDate: qcRuns.runDate,
        materialName: qcMaterials.name,
        materialCode: qcMaterials.code,
        status: qcRuns.status,
        notes: qcRuns.notes,
        createdAt: qcRuns.createdAt,
        performedBy: qcRuns.performedBy,
      }).from(qcRuns)
        .innerJoin(qcMaterials, eq(qcRuns.materialId, qcMaterials.id))
        .where(and(...conditions))
        .orderBy(desc(qcRuns.createdAt))
        .limit(limitVal).all()
    }),

  getRun: t.procedure
    .use(requireAuth)
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ input }) => {
      const { getDb, qcRuns, qcResults, qcMaterials, qcFailures, eq, asc } = _r('@v3/db')
      const db = getDb()
      const [run] = db.select().from(qcRuns).where(eq(qcRuns.id, input.id)).all()
      if (!run) throw new TRPCError({ code: 'NOT_FOUND', message: 'QC run not found' })

      const results = db.select().from(qcResults).where(eq(qcResults.runId, run.id)).orderBy(asc(qcResults.createdAt)).all()
      const failures = db.select().from(qcFailures).where(eq(qcFailures.runId, run.id)).all()
      const [material] = db.select().from(qcMaterials).where(eq(qcMaterials.id, run.materialId)).all()
      return { run, results, failures, material }
    }),

  createRun: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST', 'TECHNICIAN'))
    .input(z.object({
      materialId: z.number().int().positive(),
      batchId: z.number().int().positive().optional(),
      notes: z.string().optional(),
      results: z.array(z.object({
        parameterName: z.string().min(1),
        value: z.number(),
      })),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, qcMaterials, qcRuns, qcResults, qcFailures, eq } = _r('@v3/db')
      const db = getDb()

      const [material] = db.select().from(qcMaterials).where(eq(qcMaterials.id, input.materialId)).all()
      if (!material) throw new TRPCError({ code: 'NOT_FOUND', message: 'QC material not found' })

      const allRuns = db.select().from(qcRuns).where(eq(qcRuns.tenantId, ctx.tenantId!)).all()
      const seq = String(allRuns.length + 1).padStart(4, '0')
      const runNo = `QC-${seq}`

      let worstStatus: string = 'IN_CONTROL'
      const failedResults: { parameterName: string; violations: { rule: string; description: string }[] }[] = []

      // Evaluate each result against Westgard rules
      const mean = Number(material.mean || 0)
      const sd = Number(material.sd || 1)

      for (const r of input.results) {
        const violations = evaluateWestgardRules(r.value, mean, sd)
        const hasViolation = violations.some(v => v.violated)
        if (hasViolation) {
          worstStatus = 'OUT_OF_CONTROL'
          failedResults.push({ parameterName: r.parameterName, violations: violations.filter(v => v.violated) })
        }
      }

      // Create run
      const [run] = db.insert(qcRuns).values({
        tenantId: ctx.tenantId!,
        materialId: input.materialId,
        batchId: input.batchId || null,
        runNo,
        status: worstStatus === 'OUT_OF_CONTROL' ? 'OUT_OF_CONTROL' : 'IN_CONTROL',
        performedBy: ctx.userId!,
        notes: input.notes || null,
      }).returning().all()

      // Create results
      for (const r of input.results) {
        const deviation = sd > 0 ? Math.abs(r.value - mean) / sd : 0
        db.insert(qcResults).values({
          runId: run.id,
          parameterName: r.parameterName,
          value: r.value,
          mean,
          sd,
          deviation,
          isOutlier: deviation > 3,
        }).run()
      }

      // Create failure records
      for (const fr of failedResults) {
        for (const v of fr.violations) {
          db.insert(qcFailures).values({
            tenantId: ctx.tenantId!,
            runId: run.id,
            ruleViolated: v.rule,
            description: `${fr.parameterName}: ${v.description}`,
            status: 'OPEN',
          }).run()
        }
      }

      return { run, worstStatus, failureCount: failedResults.length }
    }),

  resolveFailure: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      failureId: z.number().int().positive(),
      correctiveAction: z.string().min(1),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, qcFailures, eq } = _r('@v3/db')
      const db = getDb()
      db.update(qcFailures).set({
        status: 'RESOLVED',
        correctiveAction: input.correctiveAction,
        resolvedBy: ctx.userId!,
        resolvedAt: new Date().toISOString(),
      }).where(eq(qcFailures.id, input.failureId)).run()
      return { success: true }
    }),

  // ─── Rules ──────────────────────────────────────────────────────
  listRules: t.procedure
    .use(requireAuth)
    .query(({ ctx }) => {
      const { getDb, qcRules, eq, asc } = _r('@v3/db')
      const db = getDb()
      return db.select().from(qcRules).where(eq(qcRules.tenantId, ctx.tenantId!)).orderBy(asc(qcRules.name)).all()
    }),

  // ─── Levey-Jennings Data ────────────────────────────────────────
  leveyJenningsData: t.procedure
    .use(requireAuth)
    .input(z.object({ materialId: z.number().int().positive(), limit: z.number().int().positive().default(30) }))
    .query(({ ctx, input }) => {
      const { getDb, qcRuns, qcResults, qcMaterials, eq, and, desc } = _r('@v3/db')
      const db = getDb()

      const [material] = db.select().from(qcMaterials).where(and(
        eq(qcMaterials.id, input.materialId),
        eq(qcMaterials.tenantId, ctx.tenantId!)
      )).all()

      if (!material) throw new TRPCError({ code: 'NOT_FOUND', message: 'QC material not found' })

      const runs = db.select({
        runNo: qcRuns.runNo,
        runDate: qcRuns.runDate,
        parameterName: qcResults.parameterName,
        value: qcResults.value,
        mean: qcResults.mean,
        sd: qcResults.sd,
        deviation: qcResults.deviation,
      }).from(qcRuns)
        .innerJoin(qcResults, eq(qcRuns.id, qcResults.runId))
        .where(eq(qcRuns.materialId, input.materialId))
        .orderBy(desc(qcRuns.runDate))
        .limit(input.limit).all()

      return {
        mean: Number(material.mean || 0),
        sd: Number(material.sd || 1),
        cv: Number(material.cv || 0),
        dataPoints: runs.reverse(),
      }
    }),
})
