import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireReceptionist } from '../middleware/rbac'
import { generateSid, generatePatientId, generateVisitNo } from './service'

export const patientsRouter = t.router({
  // ─── Patient Search / List ────────────────────────────────────────────
  search: t.procedure
    .use(requireAuth)
    .input(z.object({
      search: z.string().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, patients, eq, like, and, sql } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(patients.tenantId, ctx.tenantId!)]

      if (input?.search) {
        conditions.push(
          sql`(${like(patients.name, `%${input.search}%`)} OR ${like(patients.patientId, `%${input.search}%`)} OR ${like(patients.mobile, `%${input.search}%`)})`
        )
      }

      return db.select().from(patients)
        .where(and(...conditions))
        .orderBy(patients.createdAt)
        .limit(50)
        .all()
    }),

  getById: t.procedure
    .use(requireAuth)
    .input(z.object({ id: z.number() }))
    .query(({ ctx, input }) => {
      const { getDb, patients, eq, and } = _r('@v3/db')
      const db = getDb()
      const [patient] = db.select().from(patients)
        .where(and(eq(patients.id, input.id), eq(patients.tenantId, ctx.tenantId!)))
        .all()
      if (!patient) throw new TRPCError({ code: 'NOT_FOUND', message: 'Patient not found' })
      return patient
    }),

  create: t.procedure
    .use(requireReceptionist)
    .input(z.object({
      name: z.string().min(1).max(500),
      age: z.number().int().nonnegative().optional(),
      dob: z.string().optional(),
      gender: z.enum(['M', 'F', 'O']).optional(),
      bloodGroup: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
      mobile: z.string().optional(),
      address: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      pincode: z.string().optional(),
      aadhaarNo: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, patients, auditLogs } = _r('@v3/db')
      const db = getDb()
      const patientId = generatePatientId(ctx.tenantId!)
      const [patient] = db.insert(patients).values({
        tenantId: ctx.tenantId!,
        patientId,
        ...input,
      }).returning().all()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'patient',
        entityId: patient.id,
        action: 'CREATE',
        after: JSON.stringify(patient),
      }).run()

      return patient
    }),

  // ─── Full Registration (new patient + order) ──────────────────────────
  register: t.procedure
    .use(requireReceptionist)
    .input(z.object({
      patient: z.object({
        name: z.string().min(1).max(500),
        age: z.number().int().nonnegative().optional(),
        dob: z.string().optional(),
        gender: z.enum(['M', 'F', 'O']).optional(),
        bloodGroup: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        mobile: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        pincode: z.string().optional(),
        aadhaarNo: z.string().optional(),
        notes: z.string().optional(),
      }),
      registration: z.object({
        referralPartnerId: z.number().int().positive().optional(),
        doctorName: z.string().optional(),
        department: z.string().optional(),
        notes: z.string().optional(),
        testIds: z.array(z.number().int().positive()).min(1),
        discountAmount: z.number().nonnegative().default(0),
      }),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, patients, visits, orders, orderTests, testMasters, auditLogs, eq } = _r('@v3/db')
      const db = getDb()
      const tenantId = ctx.tenantId!

      // 1. Create patient
      const patientIdStr = generatePatientId(tenantId)
      const [patient] = db.insert(patients).values({
        tenantId,
        patientId: patientIdStr,
        ...input.patient,
      }).returning().all()

      // 2. Create visit
      const visitNo = generateVisitNo(tenantId)
      const [visit] = db.insert(visits).values({
        tenantId,
        patientId: patient.id,
        visitNo,
        referralPartnerId: input.registration.referralPartnerId,
        doctorName: input.registration.doctorName,
        department: input.registration.department,
        notes: input.registration.notes,
      }).returning().all()

      // 3. Get test master data for snapshot pricing
      const testMastersList = db.select().from(testMasters)
        .where(eq(testMasters.tenantId, tenantId))
        .all() as Array<{ id: number; name: string; code: string; department: string | null; sampleTypeId: number | null; price: number | null }>

      const testMap = new Map(testMastersList.map((t) => [t.id, t]))

      // Determine SID prefix from first test's dept or default
      const firstTest = testMap.get(input.registration.testIds[0])
      const deptCode = (firstTest?.department ?? '').slice(0, 3).toUpperCase() || 'LAB'
      const sid = generateSid(tenantId, deptCode)

      // 4. Create order
      const selectedTests = input.registration.testIds.map(id => testMap.get(id)).filter(Boolean) as Array<{ id: number; name: string; code: string; price?: number; department?: string; sampleTypeId?: number }>
      const billingTotal = selectedTests.reduce((sum, t) => sum + (t.price || 0), 0)
      const discountAmount = input.registration.discountAmount
      const netAmount = Math.max(0, billingTotal - discountAmount)

      const [order] = db.insert(orders).values({
        tenantId,
        visitId: visit.id,
        patientId: patient.id,
        sid,
        referralPartnerId: input.registration.referralPartnerId,
        doctorName: input.registration.doctorName,
        department: input.registration.department,
        billingTotal,
        discountAmount,
        netAmount,
      }).returning().all()

      // 5. Create order tests with price snapshots
      for (const test of selectedTests) {
        db.insert(orderTests).values({
          orderId: order.id,
          testMasterId: test.id,
          testName: test.name,
          testCode: test.code,
          department: test.department,
          sampleTypeId: test.sampleTypeId,
          price: test.price || 0,
        }).run()
      }

      // Audit
      db.insert(auditLogs).values({
        tenantId,
        actorUserId: ctx.userId!,
        entityType: 'registration',
        entityId: order.id,
        action: 'CREATE',
        after: JSON.stringify({ sid, testCount: selectedTests.length, billingTotal, netAmount }),
      }).run()

      return {
        patient,
        visit,
        order: { ...order, sid },
        billing: { total: billingTotal, discount: discountAmount, net: netAmount },
      }
    }),

  // ─── Registration Worklist ────────────────────────────────────────────
  worklist: t.procedure
    .use(requireAuth)
    .input(z.object({
      status: z.enum(['PENDING', 'COLLECTED', 'RECEIVED', 'PROCESSING', 'COMPLETED', 'CANCELLED']).optional(),
      search: z.string().optional(),
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, orders, patients, eq, and, like, sql } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(orders.tenantId, ctx.tenantId!)]

      if (input?.status) {
        conditions.push(eq(orders.status, input.status))
      }
      if (input?.search) {
        conditions.push(
          sql`(${like(orders.sid, `%${input.search}%`)} OR ${like(patients.name, `%${input.search}%`)})`
        )
      }

      return db.select({
        id: orders.id,
        sid: orders.sid,
        orderDate: orders.orderDate,
        patientName: patients.name,
        patientId: patients.patientId,
        status: orders.status,
        billingTotal: orders.billingTotal,
        paymentStatus: orders.paymentStatus,
        netAmount: orders.netAmount,
      })
        .from(orders)
        .leftJoin(patients, eq(orders.patientId, patients.id))
        .where(and(...conditions))
        .orderBy(orders.createdAt)
        .all()
    }),

  getRegistrationBySid: t.procedure
    .use(requireAuth)
    .input(z.object({ sid: z.string() }))
    .query(({ ctx, input }) => {
      const { getDb, orders, patients, visits, orderTests, eq, and } = _r('@v3/db')
      const db = getDb()

      const [order] = db.select().from(orders)
        .where(and(eq(orders.sid, input.sid), eq(orders.tenantId, ctx.tenantId!)))
        .all()
      if (!order) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' })

      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()
      const [visit] = db.select().from(visits).where(eq(visits.id, order.visitId)).all()
      const tests = db.select({
        id: orderTests.id,
        testName: orderTests.testName,
        testCode: orderTests.testCode,
        price: orderTests.price,
        status: orderTests.status,
        department: orderTests.department,
      }).from(orderTests).where(eq(orderTests.orderId, order.id)).all()

      return { order, patient, visit, tests }
    }),
})
