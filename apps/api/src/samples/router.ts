import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireLabManager, requireTechnician } from '../middleware/rbac'

export const samplesRouter = t.router({
  // ─── Collection Worklist ──────────────────────────────────────────────
  worklist: t.procedure
    .use(requireAuth)
    .input(z.object({
      status: z.enum(['PENDING_COLLECTION', 'COLLECTED', 'RECEIVED', 'ACCEPTED', 'REJECTED']).optional(),
      search: z.string().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, samples, orders, patients, sampleTypes, eq, and, like, sql } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(samples.tenantId, ctx.tenantId!)]

      if (input?.status) {
        conditions.push(eq(samples.status, input.status))
      }
      if (input?.search) {
        conditions.push(
          sql`(${like(samples.sid, `%${input.search}%`)} OR ${like(patients.name, `%${input.search}%`)})`
        )
      }

      return db.select({
        id: samples.id,
        sid: samples.sid,
        barcode: samples.barcode,
        status: samples.status,
        collectionDate: samples.collectionDate,
        receivedDate: samples.receivedDate,
        acceptedDate: samples.acceptedDate,
        rejectedDate: samples.rejectedDate,
        rejectionReason: samples.rejectionReason,
        sampleTypeName: sampleTypes.name,
        patientName: patients.name,
        patientId: patients.patientId,
        orderDate: orders.orderDate,
      })
        .from(samples)
        .leftJoin(sampleTypes, eq(samples.sampleTypeId, sampleTypes.id))
        .innerJoin(orders, eq(samples.orderId, orders.id))
        .innerJoin(patients, eq(orders.patientId, patients.id))
        .where(and(...conditions))
        .orderBy(samples.createdAt)
        .all()
    }),

  // ─── Get Sample Detail ────────────────────────────────────────────────
  getById: t.procedure
    .use(requireAuth)
    .input(z.object({ id: z.number() }))
    .query(({ ctx, input }) => {
      const { getDb, samples, sampleEvents, eq, and, asc } = _r('@v3/db')
      const db = getDb()

      const [sample] = db.select().from(samples)
        .where(and(eq(samples.id, input.id), eq(samples.tenantId, ctx.tenantId!)))
        .all()
      if (!sample) throw new TRPCError({ code: 'NOT_FOUND', message: 'Sample not found' })

      const events = db.select().from(sampleEvents)
        .where(eq(sampleEvents.sampleId, input.id))
        .orderBy(asc(sampleEvents.createdAt))
        .all()

      return { sample, events }
    }),

  // ─── Bulk Create Samples from Order ───────────────────────────────────
  createFromOrder: t.procedure
    .use(requireTechnician)
    .input(z.object({
      orderId: z.number().int().positive(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, samples, orders, orderTests, eq } = _r('@v3/db')
      const db = getDb()

      const [order] = db.select().from(orders)
        .where(eq(orders.id, input.orderId))
        .all()
      if (!order) throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' })

      // Get unique sample types from order tests
      const tests = db.select().from(orderTests)
        .where(eq(orderTests.orderId, input.orderId))
        .all() as Array<{ sampleTypeId: number | null }>

      const uniqueSampleTypeIds = [...new Set(tests.map(t => t.sampleTypeId).filter(Boolean))] as number[]

      if (uniqueSampleTypeIds.length === 0) {
        // Create a single sample with no specific type
        const [sample] = db.insert(samples).values({
          tenantId: ctx.tenantId!,
          orderId: input.orderId,
          sid: order.sid,
        }).returning().all()
        return { created: 1, samples: [sample] }
      }

      const created = []
      for (const stId of uniqueSampleTypeIds) {
        const [sample] = db.insert(samples).values({
          tenantId: ctx.tenantId!,
          orderId: input.orderId,
          sid: order.sid,
          sampleTypeId: stId,
        }).returning().all()
        created.push(sample)
      }

      return { created: created.length, samples: created }
    }),

  // ─── Collect ──────────────────────────────────────────────────────────
  collect: t.procedure
    .use(requireTechnician)
    .input(z.object({
      sampleId: z.number().int().positive(),
      barcode: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, samples, sampleEvents, auditLogs, eq } = _r('@v3/db')
      const db = getDb()

      const [sample] = db.select().from(samples).where(eq(samples.id, input.sampleId)).all()
      if (!sample) throw new TRPCError({ code: 'NOT_FOUND', message: 'Sample not found' })
      if (sample.status !== 'PENDING_COLLECTION') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Sample already collected or processed' })
      }

      const now = new Date().toISOString()
      const barcode = input.barcode || sample.sid

      db.update(samples).set({
        status: 'COLLECTED',
        collectionDate: now,
        collectedBy: ctx.userId!,
        barcode,
      }).where(eq(samples.id, input.sampleId)).run()

      // Add event
      db.insert(sampleEvents).values({
        sampleId: input.sampleId,
        eventType: 'COLLECTED',
        actorId: ctx.userId!,
        notes: input.notes,
      }).run()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'sample',
        entityId: input.sampleId,
        action: 'COLLECTED',
        after: JSON.stringify({ barcode }),
      }).run()

      return { success: true }
    }),

  // ─── Bulk Collect ─────────────────────────────────────────────────────
  bulkCollect: t.procedure
    .use(requireTechnician)
    .input(z.object({
      sampleIds: z.array(z.number().int().positive()),
    }))
    .mutation(async ({ ctx, input }) => {
      for (const sampleId of input.sampleIds) {
        const { getDb, samples, eq } = _r('@v3/db')
        const db = getDb()
        const [sample] = db.select().from(samples).where(eq(samples.id, sampleId)).all()
        if (sample && sample.status === 'PENDING_COLLECTION') {
          const now = new Date().toISOString()
          db.update(samples).set({
            status: 'COLLECTED',
            collectionDate: now,
            collectedBy: ctx.userId!,
          }).where(eq(samples.id, sampleId)).run()
        }
      }
      return { success: true, count: input.sampleIds.length }
    }),

  // ─── Receive ──────────────────────────────────────────────────────────
  receive: t.procedure
    .use(requireTechnician)
    .input(z.object({ sampleId: z.number().int().positive(), notes: z.string().optional() }))
    .mutation(({ ctx, input }) => {
      const { getDb, samples, sampleEvents, eq } = _r('@v3/db')
      const db = getDb()
      const [sample] = db.select().from(samples).where(eq(samples.id, input.sampleId)).all()
      if (!sample) throw new TRPCError({ code: 'NOT_FOUND', message: 'Sample not found' })
      if (sample.status !== 'COLLECTED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Sample must be collected before receiving' })
      }

      db.update(samples).set({
        status: 'RECEIVED',
        receivedDate: new Date().toISOString(),
        receivedBy: ctx.userId!,
      }).where(eq(samples.id, input.sampleId)).run()

      db.insert(sampleEvents).values({
        sampleId: input.sampleId,
        eventType: 'RECEIVED',
        actorId: ctx.userId!,
        notes: input.notes,
      }).run()

      return { success: true }
    }),

  // ─── Accept ───────────────────────────────────────────────────────────
  accept: t.procedure
    .use(requireTechnician)
    .input(z.object({ sampleId: z.number().int().positive(), notes: z.string().optional() }))
    .mutation(({ ctx, input }) => {
      const { getDb, samples, sampleEvents, orders, eq } = _r('@v3/db')
      const db = getDb()
      const [sample] = db.select().from(samples).where(eq(samples.id, input.sampleId)).all()
      if (!sample) throw new TRPCError({ code: 'NOT_FOUND', message: 'Sample not found' })
      if (sample.status !== 'RECEIVED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Sample must be received before accepting' })
      }

      db.update(samples).set({
        status: 'ACCEPTED',
        acceptedDate: new Date().toISOString(),
        acceptedBy: ctx.userId!,
      }).where(eq(samples.id, input.sampleId)).run()

      // Update order to PROCESSING if accepted
      db.update(orders).set({ status: 'PROCESSING' }).where(eq(orders.id, sample.orderId)).run()

      db.insert(sampleEvents).values({
        sampleId: input.sampleId,
        eventType: 'ACCEPTED',
        actorId: ctx.userId!,
        notes: input.notes,
      }).run()

      return { success: true }
    }),

  // ─── Reject ───────────────────────────────────────────────────────────
  reject: t.procedure
    .use(requireLabManager)
    .input(z.object({
      sampleId: z.number().int().positive(),
      reason: z.string().min(1),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, samples, sampleEvents, eq } = _r('@v3/db')
      const db = getDb()
      const [sample] = db.select().from(samples).where(eq(samples.id, input.sampleId)).all()
      if (!sample) throw new TRPCError({ code: 'NOT_FOUND', message: 'Sample not found' })

      db.update(samples).set({
        status: 'REJECTED',
        rejectedDate: new Date().toISOString(),
        rejectedBy: ctx.userId!,
        rejectionReason: input.reason,
      }).where(eq(samples.id, input.sampleId)).run()

      db.insert(sampleEvents).values({
        sampleId: input.sampleId,
        eventType: 'REJECTED',
        actorId: ctx.userId!,
        notes: `${input.reason}${input.notes ? ` — ${input.notes}` : ''}`,
      }).run()

      return { success: true }
    }),

  // ─── Recollection Request ─────────────────────────────────────────────
  recollect: t.procedure
    .use(requireLabManager)
    .input(z.object({ sampleId: z.number().int().positive(), notes: z.string().optional() }))
    .mutation(({ ctx, input }) => {
      const { getDb, samples, sampleEvents, eq } = _r('@v3/db')
      const db = getDb()
      const [sample] = db.select().from(samples).where(eq(samples.id, input.sampleId)).all()
      if (!sample) throw new TRPCError({ code: 'NOT_FOUND', message: 'Sample not found' })

      db.update(samples).set({
        status: 'RECOLLECTION_REQUESTED',
      }).where(eq(samples.id, input.sampleId)).run()

      db.insert(sampleEvents).values({
        sampleId: input.sampleId,
        eventType: 'RECOLLECTION_REQUESTED',
        actorId: ctx.userId!,
        notes: input.notes,
      }).run()

      return { success: true }
    }),
})
