import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireTechnician, requireRole } from '../middleware/rbac'
import { computeFlag } from './service'

export const resultsRouter = t.router({
  // ─── Worklist ─────────────────────────────────────────────────────────
  worklist: t.procedure
    .use(requireAuth)
    .input(z.object({
      status: z.enum(['PENDING', 'IN_PROGRESS', 'ENTERED', 'VERIFIED', 'APPROVED', 'AMENDED']).optional(),
      department: z.string().optional(),
      search: z.string().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, resultHeaders, orderTests, orders, patients, eq, and, like, sql } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(resultHeaders.tenantId, ctx.tenantId!)]

      if (input?.status) conditions.push(eq(resultHeaders.status, input.status))
      if (input?.search) {
        conditions.push(
          sql`(${like(orders.sid, `%${input.search}%`)} OR ${like(patients.name, `%${input.search}%`)})`
        )
      }

      return db.select({
        id: resultHeaders.id,
        status: resultHeaders.status,
        orderTestId: resultHeaders.orderTestId,
        testName: orderTests.testName,
        testCode: orderTests.testCode,
        department: orderTests.department,
        sid: orders.sid,
        patientName: patients.name,
        patientId: patients.patientId,
        enteredBy: resultHeaders.enteredBy,
        enteredAt: resultHeaders.enteredAt,
        verifiedAt: resultHeaders.verifiedAt,
        approvedAt: resultHeaders.approvedAt,
        isAmended: resultHeaders.isAmended,
      })
        .from(resultHeaders)
        .innerJoin(orderTests, eq(resultHeaders.orderTestId, orderTests.id))
        .innerJoin(orders, eq(orderTests.orderId, orders.id))
        .innerJoin(patients, eq(orders.patientId, patients.id))
        .where(and(...conditions))
        .orderBy(resultHeaders.createdAt)
        .all()
    }),

  // ─── Get Result Detail ────────────────────────────────────────────────
  getByOrderTestId: t.procedure
    .use(requireAuth)
    .input(z.object({ orderTestId: z.number() }))
    .query(({ ctx, input }) => {
      const { getDb, resultHeaders, resultParameters, resultEvents, eq, and, asc } = _r('@v3/db')
      const db = getDb()

      const [header] = db.select().from(resultHeaders)
        .where(and(eq(resultHeaders.orderTestId, input.orderTestId), eq(resultHeaders.tenantId, ctx.tenantId!)))
        .all()

      if (!header) {
        // Return null if result not started yet
        return null
      }

      const parameters = db.select().from(resultParameters)
        .where(eq(resultParameters.resultHeaderId, header.id))
        .orderBy(asc(resultParameters.sortOrder))
        .all()

      const events = db.select().from(resultEvents)
        .where(eq(resultEvents.resultHeaderId, header.id))
        .orderBy(asc(resultEvents.createdAt))
        .all()

      return { header, parameters, events }
    }),

  // ─── Init Result (auto-create header + params) ────────────────────────
  init: t.procedure
    .use(requireTechnician)
    .input(z.object({ orderTestId: z.number().int().positive() }))
    .mutation(({ ctx, input }) => {
      const { getDb, resultHeaders, resultParameters, resultEvents, orderTests, testParameters, units, eq, asc } = _r('@v3/db')
      const db = getDb()

      const [orderTest] = db.select().from(orderTests).where(eq(orderTests.id, input.orderTestId)).all()
      if (!orderTest) throw new TRPCError({ code: 'NOT_FOUND', message: 'Order test not found' })

      // Check if already initialized
      const [existing] = db.select().from(resultHeaders)
        .where(eq(resultHeaders.orderTestId, input.orderTestId)).all()
      if (existing) {
        const params = db.select().from(resultParameters)
          .where(eq(resultParameters.resultHeaderId, existing.id))
          .orderBy(asc(resultParameters.sortOrder)).all()
        const events = db.select().from(resultEvents)
          .where(eq(resultEvents.resultHeaderId, existing.id)).all()
        return { header: existing, parameters: params, events }
      }

      // Get test parameters for this test
      const params = db.select({
        id: testParameters.id,
        name: testParameters.name,
        code: testParameters.code,
        dataType: testParameters.dataType,
        options: testParameters.options,
        sortOrder: testParameters.sortOrder,
        unitId: testParameters.unitId,
        unitName: units.name,
        refLow: units.code,
      })
        .from(testParameters)
        .leftJoin(units, eq(testParameters.unitId, units.id))
        .where(eq(testParameters.testMasterId, orderTest.testMasterId))
        .orderBy(asc(testParameters.sortOrder))
        .all() as Array<{ id: number; name: string; code: string; dataType: string; options: string | null; sortOrder: number; unitId: number | null; unitName: string | null; refLow: string | null }>

      // Create result header
      const [header] = db.insert(resultHeaders).values({
        tenantId: ctx.tenantId!,
        orderTestId: input.orderTestId,
        status: 'IN_PROGRESS',
        enteredBy: ctx.userId!,
      }).returning().all()

      // Create result parameters (snapshot from test parameters)
      for (const p of params) {
        db.insert(resultParameters).values({
          resultHeaderId: header.id,
          parameterId: p.id,
          parameterName: p.name,
          parameterCode: p.code,
          dataType: p.dataType as 'NUMERIC' | 'TEXT' | 'SELECT',
          options: p.options,
          unitName: p.unitName || undefined,
          sortOrder: p.sortOrder,
        }).run()
      }

      const createdParams = db.select().from(resultParameters)
        .where(eq(resultParameters.resultHeaderId, header.id))
        .orderBy(asc(resultParameters.sortOrder)).all()

      return { header, parameters: createdParams, events: [] }
    }),

  // ─── Enter Results ────────────────────────────────────────────────────
  enter: t.procedure
    .use(requireTechnician)
    .input(z.object({
      resultHeaderId: z.number().int().positive(),
      parameters: z.array(z.object({
        resultParamId: z.number().int().positive(),
        value: z.string(),
      })),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, resultHeaders, resultParameters, resultEvents, orders, orderTests, patients, eq } = _r('@v3/db')
      const db = getDb()

      const [header] = db.select().from(resultHeaders).where(eq(resultHeaders.id, input.resultHeaderId)).all()
      if (!header) throw new TRPCError({ code: 'NOT_FOUND', message: 'Result not found' })
      if (header.status === 'APPROVED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cannot modify an approved result. Use amendment.' })
      }

      const now = new Date().toISOString()

      // Get patient info for flag computation
      const [orderTest] = db.select().from(orderTests).where(eq(orderTests.id, header.orderTestId)).all() as Array<{ orderId: number }>
      const [order] = db.select().from(orders).where(eq(orders.id, orderTest.orderId)).all()
      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()

      const patientGender = patient?.gender
      const patientAge = patient?.age

      // Update each parameter
      for (const p of input.parameters) {
        const [rp] = (db.select().from(resultParameters).where(eq(resultParameters.id, p.resultParamId)).all()) as Array<{ id: number; parameterId: number; dataType: string }>
        if (!rp) continue

        const flag = computeFlag(rp.parameterId, p.value, rp.dataType, patientGender, patientAge)

        db.update(resultParameters).set({
          value: p.value,
          flag,
          updatedAt: now,
        }).where(eq(resultParameters.id, p.resultParamId)).run()
      }

      // Update header status
      db.update(resultHeaders).set({
        status: 'ENTERED',
        enteredAt: now,
        enteredBy: ctx.userId!,
        notes: input.notes || header.notes,
      }).where(eq(resultHeaders.id, input.resultHeaderId)).run()

      db.insert(resultEvents).values({
        resultHeaderId: input.resultHeaderId,
        eventType: 'ENTERED',
        actorId: ctx.userId!,
        notes: input.notes,
      }).run()

      return { success: true }
    }),

  // ─── Verify ───────────────────────────────────────────────────────────
  verify: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST'))
    .input(z.object({
      resultHeaderId: z.number().int().positive(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, resultHeaders, resultEvents, eq } = _r('@v3/db')
      const db = getDb()

      const [header] = db.select().from(resultHeaders).where(eq(resultHeaders.id, input.resultHeaderId)).all()
      if (!header) throw new TRPCError({ code: 'NOT_FOUND', message: 'Result not found' })
      if (header.status !== 'ENTERED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Result must be in ENTERED status to verify' })
      }

      db.update(resultHeaders).set({
        status: 'VERIFIED',
        verifiedBy: ctx.userId!,
        verifiedAt: new Date().toISOString(),
      }).where(eq(resultHeaders.id, input.resultHeaderId)).run()

      db.insert(resultEvents).values({
        resultHeaderId: input.resultHeaderId,
        eventType: 'VERIFIED',
        actorId: ctx.userId!,
        notes: input.notes,
      }).run()

      return { success: true }
    }),

  // ─── Approve ──────────────────────────────────────────────────────────
  approve: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST'))
    .input(z.object({
      resultHeaderId: z.number().int().positive(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, resultHeaders, resultEvents, orders, orderTests, eq } = _r('@v3/db')
      const db = getDb()

      const [header] = db.select().from(resultHeaders).where(eq(resultHeaders.id, input.resultHeaderId)).all()
      if (!header) throw new TRPCError({ code: 'NOT_FOUND', message: 'Result not found' })
      if (header.status !== 'VERIFIED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Result must be VERIFIED before approval' })
      }

      db.update(resultHeaders).set({
        status: 'APPROVED',
        approvedBy: ctx.userId!,
        approvedAt: new Date().toISOString(),
      }).where(eq(resultHeaders.id, input.resultHeaderId)).run()

      db.insert(resultEvents).values({
        resultHeaderId: input.resultHeaderId,
        eventType: 'APPROVED',
        actorId: ctx.userId!,
        notes: input.notes,
      }).run()

      // Check if all tests for order are approved to mark order completed
      const [orderTest] = db.select().from(orderTests).where(eq(orderTests.id, header.orderTestId)).all() as Array<{ orderId: number }>
      const allTests = db.select().from(orderTests).where(eq(orderTests.orderId, orderTest.orderId)).all() as Array<{ id: number }>
      const allResultHeaders = db.select().from(resultHeaders)
        .where(eq(resultHeaders.tenantId, ctx.tenantId!))
        .all() as Array<{ orderTestId: number; status: string }>

      const approvedTestIds = allResultHeaders
        .filter((rh: { status: string }) => rh.status === 'APPROVED')
        .map((rh: { orderTestId: number }) => rh.orderTestId)

      const allApproved = allTests.every((t: { id: number }) => approvedTestIds.includes(t.id))
      if (allApproved) {
        db.update(orders).set({ status: 'COMPLETED' }).where(eq(orders.id, orderTest.orderId)).run()
      }

      return { success: true }
    }),

  // ─── Amend ────────────────────────────────────────────────────────────
  amend: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST'))
    .input(z.object({
      resultHeaderId: z.number().int().positive(),
      reason: z.string().min(1),
      parameters: z.array(z.object({
        resultParamId: z.number().int().positive(),
        value: z.string(),
      })),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, resultHeaders, resultParameters, resultEvents, orders, orderTests, patients, eq } = _r('@v3/db')
      const db = getDb()

      const [header] = db.select().from(resultHeaders).where(eq(resultHeaders.id, input.resultHeaderId)).all()
      if (!header) throw new TRPCError({ code: 'NOT_FOUND', message: 'Result not found' })
      if (header.status !== 'APPROVED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only approved results can be amended' })
      }

      const now = new Date().toISOString()

      // Get patient info for flag recomputation
      const [orderTest] = db.select().from(orderTests).where(eq(orderTests.id, header.orderTestId)).all() as Array<{ orderId: number }>
      const [order] = db.select().from(orders).where(eq(orders.id, orderTest.orderId)).all()
      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()

      for (const p of input.parameters) {
        const [rp] = db.select().from(resultParameters).where(eq(resultParameters.id, p.resultParamId)).all() as Array<{ parameterId: number; dataType: string }>
        if (!rp) continue
        const flag = computeFlag(rp.parameterId, p.value, rp.dataType, patient?.gender, patient?.age)
        db.update(resultParameters).set({ value: p.value, flag, updatedAt: now })
          .where(eq(resultParameters.id, p.resultParamId)).run()
      }

      db.update(resultHeaders).set({
        status: 'AMENDED',
        amendedBy: ctx.userId!,
        amendedAt: now,
        amendmentReason: input.reason,
        isAmended: true,
        verifiedBy: null,
        verifiedAt: null,
        approvedBy: null,
        approvedAt: null,
      }).where(eq(resultHeaders.id, input.resultHeaderId)).run()

      db.insert(resultEvents).values({
        resultHeaderId: input.resultHeaderId,
        eventType: 'AMENDED',
        actorId: ctx.userId!,
        notes: input.reason,
      }).run()

      return { success: true }
    }),
})
