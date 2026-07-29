import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireRole } from '../middleware/rbac'

export const billingRouter = t.router({
  // ─── Invoices Worklist ─────────────────────────────────────────────────
  invoiceWorklist: t.procedure
    .use(requireAuth)
    .input(z.object({
      status: z.enum(['PENDING', 'PAID', 'PARTIAL', 'OVERDUE', 'CANCELLED', 'REFUNDED']).optional(),
      search: z.string().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, invoices, orders, patients, eq, and, like, sql, desc } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(invoices.tenantId, ctx.tenantId!)]

      if (input?.status) conditions.push(eq(invoices.status, input.status))
      if (input?.search) {
        conditions.push(
          sql`(${like(invoices.invoiceNo, `%${input.search}%`)} OR ${like(patients.name, `%${input.search}%`)})`
        )
      }

      return db.select({
        id: invoices.id,
        invoiceNo: invoices.invoiceNo,
        status: invoices.status,
        subtotal: invoices.subtotal,
        discountAmount: invoices.discountAmount,
        totalAmount: invoices.totalAmount,
        paidAmount: invoices.paidAmount,
        dueAmount: invoices.dueAmount,
        billingMode: invoices.billingMode,
        dueDate: invoices.dueDate,
        patientName: patients.name,
        patientId: patients.patientId,
        sid: orders.sid,
        createdAt: invoices.createdAt,
      })
        .from(invoices)
        .innerJoin(orders, eq(invoices.orderId, orders.id))
        .innerJoin(patients, eq(orders.patientId, patients.id))
        .where(and(...conditions))
        .orderBy(desc(invoices.createdAt))
        .all()
    }),

  // ─── Get Invoice by ID ────────────────────────────────────────────────
  getInvoice: t.procedure
    .use(requireAuth)
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ input }) => {
      const { getDb, invoices, invoiceItems, payments, refunds, orders, patients, eq, asc, desc } = _r('@v3/db')
      const db = getDb()

      const [invoice] = db.select().from(invoices).where(
        eq(invoices.id, input.id)
      ).all()
      if (!invoice) throw new TRPCError({ code: 'NOT_FOUND', message: 'Invoice not found' })

      const items = db.select().from(invoiceItems).where(
        eq(invoiceItems.invoiceId, invoice.id)
      ).orderBy(asc(invoiceItems.id)).all()

      const paymentsList = db.select().from(payments).where(
        eq(payments.invoiceId, invoice.id)
      ).orderBy(desc(payments.receivedAt)).all()

      const refundsList = db.select().from(refunds).where(
        eq(refunds.invoiceId, invoice.id)
      ).orderBy(desc(refunds.processedAt)).all()

      const [order] = db.select().from(orders).where(eq(orders.id, invoice.orderId)).all()
      const [patient] = db.select().from(patients).where(eq(patients.id, order.patientId)).all()

      return { invoice, items, payments: paymentsList, refunds: refundsList, order, patient }
    }),

  // ─── Create Invoice (from order) ──────────────────────────────────────
  createInvoice: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'RECEPTIONIST'))
    .input(z.object({
      orderId: z.number().int().positive(),
      discountCode: z.string().optional(),
      billingMode: z.enum(['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CREDIT', 'INSURANCE', 'CORPORATE']).optional(),
      dueDate: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, invoices, invoiceItems, orders, orderTests, discounts, eq, and } = _r('@v3/db')
      const db = getDb()

      // Verify order exists
      const [order] = db.select().from(orders).where(eq(orders.id, input.orderId)).all()
      if (!order) throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' })

      // Check for existing invoice
      const [existing] = db.select().from(invoices).where(eq(invoices.orderId, input.orderId)).all()
      if (existing) return { invoice: existing, created: false }

      // Get order tests
      const tests = db.select().from(orderTests).where(
        eq(orderTests.orderId, input.orderId)
      ).all() as Array<{ id: number; testName: string; testCode: string; price: number }>

      // Calculate subtotal
      const subtotal = tests.reduce((sum: number, t: { price: number }) => sum + (t.price || 0), 0)

      // Apply discount if code provided
      let discountAmount = 0
      if (input.discountCode) {
        const [discount] = db.select().from(discounts).where(
          and(eq(discounts.code, input.discountCode), eq(discounts.tenantId, ctx.tenantId!), eq(discounts.isActive, true))
        ).all()
        if (discount) {
          if (discount.type === 'PERCENTAGE') {
            discountAmount = (subtotal * discount.value) / 100
            if (discount.maxAmount) discountAmount = Math.min(discountAmount, discount.maxAmount)
          } else {
            discountAmount = Math.min(discount.value, subtotal)
          }
        }
      }

      const taxPercent = 0 // Configurable via settings
      const taxAmount = (subtotal - discountAmount) * (taxPercent / 100)
      const totalAmount = subtotal - discountAmount + taxAmount

      // Generate invoice number
      const allInvoices = db.select().from(invoices).where(
        eq(invoices.tenantId, ctx.tenantId!)
      ).all()
      const seq = String(allInvoices.length + 1).padStart(6, '0')
      const invoiceNo = `INV-${seq}`

      // Create invoice
      const [invoice] = db.insert(invoices).values({
        tenantId: ctx.tenantId!,
        orderId: input.orderId,
        invoiceNo,
        subtotal,
        discountAmount,
        taxPercent,
        taxAmount,
        totalAmount,
        paidAmount: 0,
        dueAmount: totalAmount,
        status: 'PENDING',
        billingMode: input.billingMode || 'CASH',
        dueDate: input.dueDate || null,
        notes: input.notes || null,
        createdBy: ctx.userId!,
      }).returning().all()

      // Create invoice items from order tests
      for (const test of tests) {
        db.insert(invoiceItems).values({
          invoiceId: invoice.id,
          orderTestId: test.id,
          itemName: test.testName,
          itemCode: test.testCode,
          quantity: 1,
          unitPrice: test.price || 0,
          totalPrice: test.price || 0,
        }).run()
      }

      return { invoice, created: true }
    }),

  // ─── Record Payment ───────────────────────────────────────────────────
  recordPayment: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'RECEPTIONIST'))
    .input(z.object({
      invoiceId: z.number().int().positive(),
      amount: z.number().positive(),
      paymentMode: z.enum(['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CREDIT', 'INSURANCE', 'CORPORATE']),
      referenceNo: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, invoices, payments, eq } = _r('@v3/db')
      const db = getDb()

      const [invoice] = db.select().from(invoices).where(eq(invoices.id, input.invoiceId)).all()
      if (!invoice) throw new TRPCError({ code: 'NOT_FOUND', message: 'Invoice not found' })
      if (invoice.status === 'PAID' || invoice.status === 'REFUNDED' || invoice.status === 'CANCELLED') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invoice is already closed' })
      }

      if (input.amount > invoice.dueAmount) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `Payment amount (${input.amount}) exceeds due amount (${invoice.dueAmount})` })
      }

      // Generate payment number
      const allPayments = db.select().from(payments).where(
        eq(payments.tenantId, ctx.tenantId!)
      ).all()
      const seq = String(allPayments.length + 1).padStart(6, '0')
      const paymentNo = `PAY-${seq}`

      // Record payment
      db.insert(payments).values({
        tenantId: ctx.tenantId!,
        invoiceId: input.invoiceId,
        paymentNo,
        amount: input.amount,
        paymentMode: input.paymentMode,
        referenceNo: input.referenceNo || null,
        notes: input.notes || null,
        receivedBy: ctx.userId!,
      }).run()

      // Update invoice
      const newPaidAmount = Number(invoice.paidAmount) + input.amount
      const newDueAmount = Number(invoice.totalAmount) - newPaidAmount
      const newStatus = newDueAmount <= 0 ? 'PAID' : 'PARTIAL'

      db.update(invoices).set({
        paidAmount: newPaidAmount,
        dueAmount: Math.max(0, newDueAmount),
        status: newStatus,
        billingMode: input.paymentMode,
      }).where(eq(invoices.id, input.invoiceId)).run()

      // Update order payment status
      const { orders, eq: eq2 } = _r('@v3/db')
      db.update(orders).set({
        paymentStatus: newStatus === 'PAID' ? 'PAID' : 'PARTIAL',
      }).where(eq2(orders.id, invoice.orderId)).run()

      return { success: true, paymentNo }
    }),

  // ─── Process Refund ───────────────────────────────────────────────────
  processRefund: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      invoiceId: z.number().int().positive(),
      amount: z.number().positive(),
      reason: z.string().min(1),
      refundMode: z.enum(['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'ADJUSTMENT']),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, invoices, refunds, payments, orders, eq, desc } = _r('@v3/db')
      const db = getDb()

      const [invoice] = db.select().from(invoices).where(eq(invoices.id, input.invoiceId)).all()
      if (!invoice) throw new TRPCError({ code: 'NOT_FOUND', message: 'Invoice not found' })
      if (invoice.paidAmount <= 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'No payments recorded for this invoice' })
      }
      if (input.amount > Number(invoice.paidAmount)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `Refund amount (${input.amount}) exceeds paid amount (${invoice.paidAmount})` })
      }

      // Get the most recent payment for linking
      const [lastPayment] = db.select().from(payments).where(
        eq(payments.invoiceId, input.invoiceId)
      ).orderBy(desc(payments.receivedAt)).all()

      // Generate refund number
      const allRefunds = db.select().from(refunds).where(
        eq(refunds.tenantId, ctx.tenantId!)
      ).all()
      const seq = String(allRefunds.length + 1).padStart(6, '0')
      const refundNo = `RFD-${seq}`

      // Record refund
      db.insert(refunds).values({
        tenantId: ctx.tenantId!,
        invoiceId: input.invoiceId,
        paymentId: lastPayment?.id || null,
        refundNo,
        amount: input.amount,
        reason: input.reason,
        refundMode: input.refundMode,
        processedBy: ctx.userId!,
      }).run()

      // Update invoice
      const newPaidAmount = Number(invoice.paidAmount) - input.amount
      const newDueAmount = Number(invoice.totalAmount) - newPaidAmount

      db.update(invoices).set({
        paidAmount: Math.max(0, newPaidAmount),
        dueAmount: Math.max(0, newDueAmount),
        status: newPaidAmount <= 0 ? 'REFUNDED' : 'PARTIAL',
      }).where(eq(invoices.id, input.invoiceId)).run()

      // Update order
      db.update(orders).set({
        paymentStatus: newPaidAmount <= 0 ? 'REFUNDED' : 'PARTIAL',
      }).where(eq(orders.id, invoice.orderId)).run()

      return { success: true, refundNo }
    }),

  // ─── List Discounts ───────────────────────────────────────────────────
  listDiscounts: t.procedure
    .use(requireAuth)
    .query(({ ctx }) => {
      const { getDb, discounts, eq } = _r('@v3/db')
      const db = getDb()
      return db.select().from(discounts).where(
        eq(discounts.tenantId, ctx.tenantId!)
      ).all()
    }),

  // ─── Create Discount ──────────────────────────────────────────────────
  createDiscount: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      name: z.string().min(1).max(200),
      code: z.string().min(1).max(50),
      type: z.enum(['PERCENTAGE', 'FIXED']),
      value: z.number().nonnegative(),
      maxAmount: z.number().nonnegative().optional(),
      minOrderAmount: z.number().nonnegative().optional(),
      applicableTo: z.enum(['ALL', 'SELF', 'CORPORATE', 'INSURANCE']).default('ALL'),
      requiresApproval: z.boolean().default(false),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, discounts, eq } = _r('@v3/db')
      const db = getDb()

      // Check for duplicate code
      const [existing] = db.select().from(discounts).where(
        eq(discounts.code, input.code)
      ).all()
      if (existing) throw new TRPCError({ code: 'CONFLICT', message: 'Discount code already exists' })

      const [discount] = db.insert(discounts).values({
        tenantId: ctx.tenantId!,
        ...input,
      }).returning().all()

      return discount
    }),
})
