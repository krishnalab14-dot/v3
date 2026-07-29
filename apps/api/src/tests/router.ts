import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireLabManager } from '../middleware/rbac'

export const testsRouter = t.router({
  // ─── Categories ────────────────────────────────────────────────────────
  listCategories: t.procedure
    .use(requireAuth)
    .query(({ ctx }) => {
      const { getDb, testCategories, eq } = _r('@v3/db')
      const db = getDb()
      return db
        .select()
        .from(testCategories)
        .where(eq(testCategories.tenantId, ctx.tenantId!))
        .orderBy(testCategories.name)
        .all()
    }),

  createCategory: t.procedure
    .use(requireLabManager)
    .input(z.object({
      name: z.string().min(1).max(200),
      code: z.string().min(1).max(20),
      description: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, testCategories } = _r('@v3/db')
      const db = getDb()
      const [cat] = db.insert(testCategories).values({
        tenantId: ctx.tenantId!,
        name: input.name,
        code: input.code,
        description: input.description,
      }).returning().all()
      return cat
    }),

  // ─── Lookup Data ──────────────────────────────────────────────────────
  listSampleTypes: t.procedure
    .use(requireAuth)
    .query(({ ctx }) => {
      const { getDb, sampleTypes, eq } = _r('@v3/db')
      const db = getDb()
      return db.select().from(sampleTypes).where(eq(sampleTypes.tenantId, ctx.tenantId!)).all()
    }),

  listUnits: t.procedure
    .use(requireAuth)
    .query(() => {
      const { getDb, units } = _r('@v3/db')
      const db = getDb()
      return db.select().from(units).all()
    }),

  listMethodologies: t.procedure
    .use(requireAuth)
    .query(() => {
      const { getDb, testMethodologies } = _r('@v3/db')
      const db = getDb()
      return db.select().from(testMethodologies).all()
    }),

  // ─── Test Masters ─────────────────────────────────────────────────────
  list: t.procedure
    .use(requireAuth)
    .input(z.object({
      search: z.string().optional(),
      categoryId: z.number().optional(),
      isActive: z.boolean().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, testMasters, testCategories, eq, like, and, sql } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(testMasters.tenantId, ctx.tenantId!)]

      if (input?.search) {
        conditions.push(
          sql`(${like(testMasters.name, `%${input.search}%`)} OR ${like(testMasters.code, `%${input.search}%`)})`
        )
      }
      if (input?.categoryId) {
        conditions.push(eq(testMasters.categoryId, input.categoryId))
      }
      if (input?.isActive !== undefined) {
        conditions.push(eq(testMasters.isActive, input.isActive))
      }

      return db
        .select({
          id: testMasters.id,
          code: testMasters.code,
          name: testMasters.name,
          department: testMasters.department,
          tatMinutes: testMasters.tatMinutes,
          price: testMasters.price,
          isActive: testMasters.isActive,
          categoryName: testCategories.name,
          categoryId: testMasters.categoryId,
          createdAt: testMasters.createdAt,
        })
        .from(testMasters)
        .leftJoin(testCategories, eq(testMasters.categoryId, testCategories.id))
        .where(and(...conditions))
        .orderBy(testMasters.name)
        .all()
    }),

  getById: t.procedure
    .use(requireAuth)
    .input(z.object({ id: z.number() }))
    .query(({ ctx, input }) => {
      const { getDb, testMasters, eq, and } = _r('@v3/db')
      const db = getDb()
      const [master] = db
        .select()
        .from(testMasters)
        .where(and(eq(testMasters.id, input.id), eq(testMasters.tenantId, ctx.tenantId!)))
        .all()
      if (!master) throw new TRPCError({ code: 'NOT_FOUND', message: 'Test not found' })
      return master
    }),

  create: t.procedure
    .use(requireLabManager)
    .input(z.object({
      categoryId: z.number().int().positive().optional(),
      code: z.string().min(1).max(50),
      name: z.string().min(1).max(500),
      department: z.string().max(200).optional(),
      sampleTypeId: z.number().int().positive().optional(),
      methodologyId: z.number().int().positive().optional(),
      tatMinutes: z.number().int().positive().optional(),
      price: z.number().nonnegative().optional(),
      description: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, testMasters, auditLogs } = _r('@v3/db')
      const db = getDb()
      const [master] = db.insert(testMasters).values({
        tenantId: ctx.tenantId!,
        ...input,
      }).returning().all()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'test_master',
        entityId: master.id,
        action: 'CREATE',
        after: JSON.stringify(master),
      }).run()

      return master
    }),

  update: t.procedure
    .use(requireLabManager)
    .input(z.object({
      id: z.number(),
      data: z.object({
        categoryId: z.number().int().positive().optional(),
        code: z.string().min(1).max(50).optional(),
        name: z.string().min(1).max(500).optional(),
        department: z.string().max(200).optional(),
        sampleTypeId: z.number().int().positive().optional(),
        methodologyId: z.number().int().positive().optional(),
        tatMinutes: z.number().int().positive().optional(),
        price: z.number().nonnegative().optional(),
        description: z.string().optional(),
        isActive: z.boolean().optional(),
      }),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, testMasters, auditLogs, eq, and } = _r('@v3/db')
      const db = getDb()

      const [before] = db.select().from(testMasters)
        .where(and(eq(testMasters.id, input.id), eq(testMasters.tenantId, ctx.tenantId!)))
        .all()
      if (!before) throw new TRPCError({ code: 'NOT_FOUND', message: 'Test not found' })

      db.update(testMasters)
        .set({ ...input.data, updatedAt: new Date().toISOString() })
        .where(eq(testMasters.id, input.id))
        .run()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'test_master',
        entityId: input.id,
        action: 'UPDATE',
        before: JSON.stringify(before),
        after: JSON.stringify(input.data),
      }).run()

      return { success: true }
    }),

  delete: t.procedure
    .use(requireLabManager)
    .input(z.object({ id: z.number() }))
    .mutation(({ ctx, input }) => {
      const { getDb, testMasters, auditLogs, eq, and } = _r('@v3/db')
      const db = getDb()

      const [before] = db.select().from(testMasters)
        .where(and(eq(testMasters.id, input.id), eq(testMasters.tenantId, ctx.tenantId!)))
        .all()
      if (!before) throw new TRPCError({ code: 'NOT_FOUND', message: 'Test not found' })

      db.delete(testMasters).where(eq(testMasters.id, input.id)).run()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'test_master',
        entityId: input.id,
        action: 'DELETE',
        before: JSON.stringify(before),
      }).run()

      return { success: true }
    }),

  // ─── Parameters ───────────────────────────────────────────────────────
  listParameters: t.procedure
    .use(requireAuth)
    .input(z.object({ testMasterId: z.number() }))
    .query(({ input }) => {
      const { getDb, testParameters, units, eq, asc } = _r('@v3/db')
      const db = getDb()
      return db
        .select({
          id: testParameters.id,
          name: testParameters.name,
          code: testParameters.code,
          dataType: testParameters.dataType,
          options: testParameters.options,
          sortOrder: testParameters.sortOrder,
          isActive: testParameters.isActive,
          unitId: testParameters.unitId,
          unitName: units.name,
          unitCode: units.code,
        })
        .from(testParameters)
        .leftJoin(units, eq(testParameters.unitId, units.id))
        .where(eq(testParameters.testMasterId, input.testMasterId))
        .orderBy(asc(testParameters.sortOrder))
        .all()
    }),

  createParameter: t.procedure
    .use(requireLabManager)
    .input(z.object({
      testMasterId: z.number(),
      name: z.string().min(1).max(200),
      code: z.string().min(1).max(50),
      unitId: z.number().int().positive().optional(),
      dataType: z.enum(['NUMERIC', 'TEXT', 'SELECT']).default('TEXT'),
      options: z.string().optional(),
      sortOrder: z.number().int().default(0),
    }))
    .mutation(({ input }) => {
      const { getDb, testParameters } = _r('@v3/db')
      const db = getDb()
      const [param] = db.insert(testParameters).values(input).returning().all()
      return param
    }),

  deleteParameter: t.procedure
    .use(requireLabManager)
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => {
      const { getDb, testParameters, eq } = _r('@v3/db')
      const db = getDb()
      db.delete(testParameters).where(eq(testParameters.id, input.id)).run()
      return { success: true }
    }),

  // ─── Reference Ranges ─────────────────────────────────────────────────
  listReferenceRanges: t.procedure
    .use(requireAuth)
    .input(z.object({ parameterId: z.number() }))
    .query(({ input }) => {
      const { getDb, referenceRanges, eq } = _r('@v3/db')
      const db = getDb()
      return db
        .select()
        .from(referenceRanges)
        .where(eq(referenceRanges.parameterId, input.parameterId))
        .all()
    }),

  createReferenceRange: t.procedure
    .use(requireLabManager)
    .input(z.object({
      parameterId: z.number(),
      gender: z.enum(['M', 'F', 'ALL']).default('ALL'),
      ageFrom: z.number().int().nonnegative().optional(),
      ageTo: z.number().int().nonnegative().optional(),
      low: z.string().optional(),
      high: z.string().optional(),
      criticalLow: z.string().optional(),
      criticalHigh: z.string().optional(),
    }))
    .mutation(({ input }) => {
      const { getDb, referenceRanges } = _r('@v3/db')
      const db = getDb()
      const [range] = db.insert(referenceRanges).values(input).returning().all()
      return range
    }),

  deleteReferenceRange: t.procedure
    .use(requireLabManager)
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => {
      const { getDb, referenceRanges, eq } = _r('@v3/db')
      const db = getDb()
      db.delete(referenceRanges).where(eq(referenceRanges.id, input.id)).run()
      return { success: true }
    }),
})
