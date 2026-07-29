import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireRole } from '../middleware/rbac'

export const reportsRouter = t.router({
  // ─── Worklist ─────────────────────────────────────────────────────────
  worklist: t.procedure
    .use(requireAuth)
    .input(z.object({
      status: z.enum(['DRAFT', 'PARTIAL', 'FINAL', 'DISPATCHED', 'AMENDED', 'CANCELLED']).optional(),
      search: z.string().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, reports, orders, patients, eq, and, like, sql, desc } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(reports.tenantId, ctx.tenantId!)]

      if (input?.status) conditions.push(eq(reports.status, input.status))
      if (input?.search) {
        conditions.push(
          sql`(${like(reports.reportNo, `%${input.search}%`)} OR ${like(patients.name, `%${input.search}%`)})`
        )
      }

      return db.select({
        id: reports.id,
        reportNo: reports.reportNo,
        status: reports.status,
        isPartial: reports.isPartial,
        isAmended: reports.isAmended,
        patientName: patients.name,
        patientId: patients.patientId,
        sid: orders.sid,
        generatedBy: reports.generatedBy,
        generatedAt: reports.generatedAt,
        finalizedAt: reports.finalizedAt,
        dispatchedAt: reports.dispatchedAt,
        createdAt: reports.createdAt,
      })
        .from(reports)
        .innerJoin(orders, eq(reports.orderId, orders.id))
        .innerJoin(patients, eq(orders.patientId, patients.id))
        .where(and(...conditions))
        .orderBy(desc(reports.createdAt))
        .all()
    }),

  // ─── Get by ID ────────────────────────────────────────────────────────
  getById: t.procedure
    .use(requireAuth)
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ input }) => {
      const { getDb, reports, orders, patients, visits, eq } = _r('@v3/db')
      const db = getDb()

      const [report] = db.select().from(reports).where(
        eq(reports.id, input.id)
      ).all()
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' })

      const [order] = db.select().from(orders).where(eq(orders.id, report.orderId)).all()
      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()
      const [visit] = db.select().from(visits).where(eq(visits.orderId, order.id)).all()

      return { report, order, patient, visit }
    }),

  // ─── Get by SID ───────────────────────────────────────────────────────
  getBySid: t.procedure
    .use(requireAuth)
    .input(z.object({ sid: z.string() }))
    .query(({ input }) => {
      const { getDb, reports, orders, patients, visits, eq } = _r('@v3/db')
      const db = getDb()

      const [order] = db.select().from(orders).where(
        eq(orders.sid, input.sid)
      ).all()
      if (!order) throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' })

      const [report] = db.select().from(reports).where(
        eq(reports.orderId, order.id)
      ).all()
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found for this order' })

      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()
      const [visit] = db.select().from(visits).where(eq(visits.orderId, order.id)).all()

      return { report, order, patient, visit }
    }),

  // ─── Generate Report ──────────────────────────────────────────────────
  generate: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST'))
    .input(z.object({
      orderId: z.number().int().positive(),
      templateId: z.number().int().positive().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, reports, orders, orderTests, resultHeaders, eq, and, reportTemplates } = _r('@v3/db')
      const db = getDb()

      // Verify order exists
      const [order] = db.select().from(orders).where(eq(orders.id, input.orderId)).all()
      if (!order) throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' })

      // Check for existing report
      const [existing] = db.select().from(reports).where(eq(reports.orderId, input.orderId)).all()
      if (existing) {
        // Return existing report if it's already generated
        return { report: existing, regenerated: false }
      }

      // Get all approved result headers for this order
      const orderTestList = db.select().from(orderTests).where(
        eq(orderTests.orderId, input.orderId)
      ).all() as Array<{ id: number; testName: string; department: string; status: string }>

      // Find approved result headers
      const approvedTestIds: number[] = []
      for (const ot of orderTestList) {
        const [rh] = db.select().from(resultHeaders).where(
          and(eq(resultHeaders.orderTestId, ot.id), eq(resultHeaders.status, 'APPROVED'))
        ).all()
        if (rh) approvedTestIds.push(ot.id)
      }

      if (approvedTestIds.length === 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'No approved results available for this order. Approve at least one result first.' })
      }

      const isPartial = approvedTestIds.length < orderTestList.length

      // Generate report number
      const year = new Date().getFullYear().toString().slice(-2)
      const allReports = db.select().from(reports).where(
        eq(reports.tenantId, ctx.tenantId!)
      ).all()
      const seq = String(allReports.length + 1).padStart(6, '0')
      const reportNo = `RPT${year}-${seq}`

      // Get default template if none specified
      let templateId = input.templateId
      if (!templateId) {
        const [defaultTemplate] = db.select().from(reportTemplates).where(
          and(eq(reportTemplates.tenantId, ctx.tenantId!), eq(reportTemplates.isDefault, true))
        ).all()
        if (defaultTemplate) templateId = defaultTemplate.id
      }

      // Create report
      const [report] = db.insert(reports).values({
        tenantId: ctx.tenantId!,
        orderId: input.orderId,
        reportNo,
        templateId: templateId || null,
        status: 'DRAFT',
        isPartial,
        generatedBy: ctx.userId!,
        generatedAt: new Date().toISOString(),
      }).returning().all()

      return { report, regenerated: false }
    }),

  // ─── Preview Report (build report data from approved results) ─────────
  preview: t.procedure
    .use(requireAuth)
    .input(z.object({ reportId: z.number().int().positive() }))
    .query(({ ctx, input }) => {
      const { getDb, reports, orders, patients, visits, orderTests, resultHeaders, resultParameters, eq, and, asc } = _r('@v3/db')
      const db = getDb()

      const [report] = db.select().from(reports).where(
        and(eq(reports.id, input.reportId), eq(reports.tenantId, ctx.tenantId!))
      ).all()
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' })

      const [order] = db.select().from(orders).where(eq(orders.id, report.orderId)).all()
      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()
      const [visit] = db.select().from(visits).where(eq(visits.orderId, order.id)).all()

      // Get order tests with their approved results
      const orderTestList = db.select().from(orderTests).where(
        eq(orderTests.orderId, order.id)
      ).all() as Array<{ id: number; testName: string; testCode: string; department: string }>

      const testResults: Array<{
        testName: string
        testCode: string
        department: string
        status: string
        parameters: Array<Record<string, unknown>>
      }> = []

      for (const ot of orderTestList) {
        const [rh] = db.select().from(resultHeaders).where(
          eq(resultHeaders.orderTestId, ot.id)
        ).all()
        if (!rh) continue

        const params = db.select().from(resultParameters).where(
          eq(resultParameters.resultHeaderId, rh.id)
        ).orderBy(asc(resultParameters.sortOrder)).all()

        testResults.push({
          testName: ot.testName,
          testCode: ot.testCode,
          department: ot.department,
          status: rh.status,
          parameters: params as Array<Record<string, unknown>>,
        })
      }

      return {
        report,
        order,
        patient,
        visit,
        testResults,
      }
    }),

  // ─── Finalize Report (create immutable snapshot) ──────────────────────
  finalize: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST'))
    .input(z.object({
      reportId: z.number().int().positive(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, reports, reportSnapshots, orders, patients, visits, orderTests, resultHeaders, resultParameters, eq, and, asc } = _r('@v3/db')
      const db = getDb()

      const [report] = db.select().from(reports).where(
        and(eq(reports.id, input.reportId), eq(reports.tenantId, ctx.tenantId!))
      ).all()
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' })
      if (report.status === 'FINAL' || report.status === 'DISPATCHED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Report is already finalized' })
      }

      const now = new Date().toISOString()

      // Build snapshot data from current state
      const [order] = db.select().from(orders).where(eq(orders.id, report.orderId)).all()
      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()
      const [visit] = db.select().from(visits).where(eq(visits.orderId, order.id)).all()

      const orderTestList = db.select().from(orderTests).where(
        eq(orderTests.orderId, order.id)
      ).all() as Array<{ id: number; testName: string; testCode: string; department: string }>

      const testResults: Array<Record<string, unknown>> = []
      for (const ot of orderTestList) {
        const [rh] = db.select().from(resultHeaders).where(
          eq(resultHeaders.orderTestId, ot.id)
        ).all()
        if (!rh) continue
        const params = db.select().from(resultParameters).where(
          eq(resultParameters.resultHeaderId, rh.id)
        ).orderBy(asc(resultParameters.sortOrder)).all()
        testResults.push({
          testName: ot.testName,
          testCode: ot.testCode,
          department: ot.department,
          status: rh.status,
          enteredBy: rh.enteredBy,
          verifiedBy: rh.verifiedBy,
          approvedBy: rh.approvedBy,
          enteredAt: rh.enteredAt,
          verifiedAt: rh.verifiedAt,
          approvedAt: rh.approvedAt,
          parameters: params as Array<Record<string, unknown>>,
        })
      }

      const snapshot = {
        reportNo: report.reportNo,
        generatedAt: now,
        patient,
        order,
        visit,
        testResults,
        notes: input.notes || null,
      }

      // Get next version number
      const existingSnapshots = db.select().from(reportSnapshots).where(
        eq(reportSnapshots.reportId, report.id)
      ).all()
      const version = existingSnapshots.length + 1

      // Create snapshot
      db.insert(reportSnapshots).values({
        reportId: report.id,
        snapshotType: report.isAmended ? 'AMENDED' : 'FINAL',
        snapshotData: JSON.stringify(snapshot),
        version,
        createdBy: ctx.userId!,
      }).run()

      // Update report status
      db.update(reports).set({
        status: 'FINAL',
        finalizedBy: ctx.userId!,
        finalizedAt: now,
        notes: input.notes || report.notes,
      }).where(eq(reports.id, report.id)).run()

      return { success: true, version }
    }),

  // ─── Dispatch Report ──────────────────────────────────────────────────
  dispatch: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'RECEPTIONIST'))
    .input(z.object({
      reportId: z.number().int().positive(),
      dispatchMode: z.enum(['PRINT', 'EMAIL', 'WHATSAPP', 'SMS', 'PORTAL', 'API']),
      recipient: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, reports, reportDispatches, eq } = _r('@v3/db')
      const db = getDb()

      const [report] = db.select().from(reports).where(
        eq(reports.id, input.reportId)
      ).all()
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' })
      if (report.status === 'DRAFT') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cannot dispatch a draft report. Finalize it first.' })
      }

      const now = new Date().toISOString()

      // Create dispatch record
      db.insert(reportDispatches).values({
        reportId: input.reportId,
        dispatchMode: input.dispatchMode,
        recipient: input.recipient || null,
        status: input.dispatchMode === 'PRINT' ? 'SENT' : 'PENDING',
        sentAt: input.dispatchMode === 'PRINT' ? now : null,
        createdBy: ctx.userId!,
      }).run()

      // If printing, update report status to DISPATCHED
      if (input.dispatchMode === 'PRINT') {
        db.update(reports).set({
          status: 'DISPATCHED',
          dispatchedBy: ctx.userId!,
          dispatchedAt: now,
        }).where(eq(reports.id, input.reportId)).run()
      }

      return { success: true }
    }),

  // ─── Amend Report ─────────────────────────────────────────────────────
  amend: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST'))
    .input(z.object({
      reportId: z.number().int().positive(),
      reason: z.string().min(1),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, reports, eq } = _r('@v3/db')
      const db = getDb()

      const [report] = db.select().from(reports).where(
        eq(reports.id, input.reportId)
      ).all()
      if (!report) throw new TRPCError({ code: 'NOT_FOUND', message: 'Report not found' })
      if (report.status !== 'DISPATCHED' && report.status !== 'FINAL') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only finalized or dispatched reports can be amended' })
      }

      db.update(reports).set({
        status: 'AMENDED',
        isAmended: true,
        amendedBy: ctx.userId!,
        amendedAt: new Date().toISOString(),
        amendmentReason: input.reason,
      }).where(eq(reports.id, input.reportId)).run()

      return { success: true }
    }),
})
