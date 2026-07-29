import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireLabManager } from '../middleware/rbac'

export const referralsRouter = t.router({
  // ─── List ──────────────────────────────────────────────────────────────
  list: t.procedure
    .use(requireAuth)
    .input(z.object({
      search: z.string().optional(),
      type: z.enum(['HOSPITAL', 'DOCTOR', 'LAB', 'CORPORATE', 'INSURANCE']).optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, referralPartners, eq, like, and, sql } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(referralPartners.tenantId, ctx.tenantId!)]

      if (input?.search) {
        conditions.push(
          sql`(${like(referralPartners.name, `%${input.search}%`)} OR ${like(referralPartners.code, `%${input.search}%`)} OR ${like(referralPartners.mobile, `%${input.search}%`)})`
        )
      }
      if (input?.type) {
        conditions.push(eq(referralPartners.type, input.type))
      }

      return db
        .select()
        .from(referralPartners)
        .where(and(...conditions))
        .orderBy(referralPartners.name)
        .all()
    }),

  // ─── Get By ID ─────────────────────────────────────────────────────────
  getById: t.procedure
    .use(requireAuth)
    .input(z.object({ id: z.number() }))
    .query(({ ctx, input }) => {
      const { getDb, referralPartners, and, eq } = _r('@v3/db')
      const db = getDb()
      const [partner] = db
        .select()
        .from(referralPartners)
        .where(and(eq(referralPartners.id, input.id), eq(referralPartners.tenantId, ctx.tenantId!)))
        .all()
      if (!partner) throw new TRPCError({ code: 'NOT_FOUND', message: 'Referral not found' })
      return partner
    }),

  // ─── Create ────────────────────────────────────────────────────────────
  create: t.procedure
    .use(requireLabManager)
    .input(z.object({
      type: z.enum(['HOSPITAL', 'DOCTOR', 'LAB', 'CORPORATE', 'INSURANCE']),
      code: z.string().min(1).max(50),
      name: z.string().min(1).max(500),
      email: z.string().optional(),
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
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, referralPartners, auditLogs } = _r('@v3/db')
      const db = getDb()
      const [partner] = db.insert(referralPartners).values({
        tenantId: ctx.tenantId!,
        ...input,
      }).returning().all()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'referral_partner',
        entityId: partner.id,
        action: 'CREATE',
        after: JSON.stringify(partner),
      }).run()

      return partner
    }),

  // ─── Update ────────────────────────────────────────────────────────────
  update: t.procedure
    .use(requireLabManager)
    .input(z.object({
      id: z.number(),
      data: z.object({
        code: z.string().min(1).max(50).optional(),
        name: z.string().min(1).max(500).optional(),
        email: z.string().optional(),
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
        isActive: z.boolean().optional(),
      }),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, referralPartners, auditLogs, and, eq } = _r('@v3/db')
      const db = getDb()

      const [before] = db.select().from(referralPartners)
        .where(and(eq(referralPartners.id, input.id), eq(referralPartners.tenantId, ctx.tenantId!)))
        .all()
      if (!before) throw new TRPCError({ code: 'NOT_FOUND', message: 'Referral not found' })

      db.update(referralPartners)
        .set({ ...input.data, updatedAt: new Date().toISOString() })
        .where(eq(referralPartners.id, input.id))
        .run()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'referral_partner',
        entityId: input.id,
        action: 'UPDATE',
        before: JSON.stringify(before),
        after: JSON.stringify(input.data),
      }).run()

      return { success: true }
    }),

  // ─── Delete ────────────────────────────────────────────────────────────
  delete: t.procedure
    .use(requireLabManager)
    .input(z.object({ id: z.number() }))
    .mutation(({ ctx, input }) => {
      const { getDb, referralPartners, auditLogs, and, eq } = _r('@v3/db')
      const db = getDb()

      const [before] = db.select().from(referralPartners)
        .where(and(eq(referralPartners.id, input.id), eq(referralPartners.tenantId, ctx.tenantId!)))
        .all()
      if (!before) throw new TRPCError({ code: 'NOT_FOUND', message: 'Referral not found' })

      db.delete(referralPartners).where(eq(referralPartners.id, input.id)).run()

      db.insert(auditLogs).values({
        tenantId: ctx.tenantId!,
        actorUserId: ctx.userId!,
        entityType: 'referral_partner',
        entityId: input.id,
        action: 'DELETE',
        before: JSON.stringify(before),
      }).run()

      return { success: true }
    }),

  // ─── Contacts ──────────────────────────────────────────────────────────
  listContacts: t.procedure
    .use(requireAuth)
    .input(z.object({ partnerId: z.number() }))
    .query(({ input }) => {
      const { getDb, referralContacts, eq, asc } = _r('@v3/db')
      const db = getDb()
      return db.select().from(referralContacts)
        .where(eq(referralContacts.partnerId, input.partnerId))
        .orderBy(asc(referralContacts.isPrimary))
        .all()
    }),

  createContact: t.procedure
    .use(requireLabManager)
    .input(z.object({
      partnerId: z.number(),
      name: z.string().min(1).max(200),
      designation: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
      mobile: z.string().optional(),
      isPrimary: z.boolean().default(false),
    }))
    .mutation(({ input }) => {
      const { getDb, referralContacts } = _r('@v3/db')
      const db = getDb()
      const [contact] = db.insert(referralContacts).values(input).returning().all()
      return contact
    }),

  deleteContact: t.procedure
    .use(requireLabManager)
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => {
      const { getDb, referralContacts, eq } = _r('@v3/db')
      const db = getDb()
      db.delete(referralContacts).where(eq(referralContacts.id, input.id)).run()
      return { success: true }
    }),

  // ─── Contracts ─────────────────────────────────────────────────────────
  listContracts: t.procedure
    .use(requireAuth)
    .input(z.object({ partnerId: z.number() }))
    .query(({ input }) => {
      const { getDb, referralContracts, eq } = _r('@v3/db')
      const db = getDb()
      return db.select().from(referralContracts)
        .where(eq(referralContracts.partnerId, input.partnerId))
        .all()
    }),

  createContract: t.procedure
    .use(requireLabManager)
    .input(z.object({
      partnerId: z.number(),
      contractNo: z.string().min(1).max(100),
      startDate: z.string(),
      endDate: z.string().optional(),
      commissionPercent: z.number().nonnegative().optional(),
      discountPercent: z.number().nonnegative().optional(),
      terms: z.string().optional(),
    }))
    .mutation(({ input }) => {
      const { getDb, referralContracts } = _r('@v3/db')
      const db = getDb()
      const [contract] = db.insert(referralContracts).values(input).returning().all()
      return contract
    }),
})
