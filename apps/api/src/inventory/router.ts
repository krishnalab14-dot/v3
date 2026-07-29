import { createRequire } from 'module';
const _r = createRequire(import.meta.url);

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import { requireAuth, requireRole } from '../middleware/rbac'

export const inventoryRouter = t.router({
  // ─── Items ─────────────────────────────────────────────────────────
  listItems: t.procedure
    .use(requireAuth)
    .input(z.object({
      search: z.string().optional(),
      category: z.enum(['REAGENT', 'CONSUMABLE', 'STATIONERY', 'EQUIPMENT', 'OTHER']).optional(),
      lowStock: z.boolean().optional(),
    }).optional())
    .query(({ ctx, input }) => {
      const { getDb, inventoryItems, eq, and, like, sql, asc } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(inventoryItems.tenantId, ctx.tenantId!)]

      if (input?.search) {
        conditions.push(sql`(${like(inventoryItems.name, `%${input.search}%`)} OR ${like(inventoryItems.code, `%${input.search}%`)})`)
      }
      if (input?.category) conditions.push(eq(inventoryItems.category, input.category))
      if (input?.lowStock) {
        conditions.push(sql`${inventoryItems.currentStock} <= ${inventoryItems.minStockLevel}`)
      }

      return db.select().from(inventoryItems).where(and(...conditions)).orderBy(asc(inventoryItems.name)).all()
    }),

  createItem: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      name: z.string().min(1),
      code: z.string().min(1),
      category: z.enum(['REAGENT', 'CONSUMABLE', 'STATIONERY', 'EQUIPMENT', 'OTHER']).default('REAGENT'),
      unit: z.string().default('NOS'),
      unitCost: z.number().nonnegative().default(0),
      minStockLevel: z.number().nonnegative().optional(),
      maxStockLevel: z.number().nonnegative().optional(),
      storageCondition: z.string().optional(),
      department: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, inventoryItems } = _r('@v3/db')
      const db = getDb()
      const [item] = db.insert(inventoryItems).values({ tenantId: ctx.tenantId!, ...input }).returning().all()
      return item
    }),

  updateItem: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      id: z.number().int().positive(),
      name: z.string().optional(),
      unit: z.string().optional(),
      unitCost: z.number().nonnegative().optional(),
      minStockLevel: z.number().nonnegative().optional(),
      maxStockLevel: z.number().nonnegative().optional(),
      storageCondition: z.string().optional(),
      isActive: z.boolean().optional(),
      notes: z.string().optional(),
    }))
    .mutation(({ input }) => {
      const { getDb, inventoryItems, eq } = _r('@v3/db')
      const db = getDb()
      const { id, ...updates } = input
      db.update(inventoryItems).set({ ...updates, updatedAt: new Date().toISOString() }).where(eq(inventoryItems.id, id)).run()
      return { success: true }
    }),

  // ─── Batches ───────────────────────────────────────────────────────
  listBatches: t.procedure
    .use(requireAuth)
    .input(z.object({ itemId: z.number().int().positive() }))
    .query(({ input }) => {
      const { getDb, inventoryBatches, eq, desc } = _r('@v3/db')
      const db = getDb()
      return db.select().from(inventoryBatches)
        .where(eq(inventoryBatches.itemId, input.itemId))
        .orderBy(desc(inventoryBatches.createdAt))
        .all()
    }),

  // ─── Stock Movements ──────────────────────────────────────────────
  stockMovements: t.procedure
    .use(requireAuth)
    .input(z.object({
      itemId: z.number().int().positive().optional(),
      limit: z.number().int().positive().default(50),
    }))
    .query(({ ctx, input }) => {
      const { getDb, stockMovements, eq, desc } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(stockMovements.tenantId, ctx.tenantId!)]
      if (input.itemId) conditions.push(eq(stockMovements.itemId, input.itemId))
      return db.select().from(stockMovements).where(...conditions).orderBy(desc(stockMovements.createdAt)).limit(input.limit).all()
    }),

  adjustStock: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      itemId: z.number().int().positive(),
      batchId: z.number().int().positive().optional(),
      type: z.enum(['IN', 'OUT', 'ADJUSTMENT', 'RETURN', 'EXPIRED', 'TRANSFER']),
      quantity: z.number(),
      notes: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, inventoryItems, inventoryBatches, stockMovements, eq } = _r('@v3/db')
      const db = getDb()

      const [item] = db.select().from(inventoryItems).where(eq(inventoryItems.id, input.itemId)).all()
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' })

      const balanceBefore = Number(item.currentStock)
      const quantity = input.quantity
      const balanceAfter = input.type === 'IN' || input.type === 'RETURN'
        ? balanceBefore + Math.abs(quantity)
        : balanceBefore - Math.abs(quantity)

      if (balanceAfter < 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Insufficient stock' })

      // Update item stock
      db.update(inventoryItems).set({
        currentStock: balanceAfter,
        updatedAt: new Date().toISOString(),
      }).where(eq(inventoryItems.id, input.itemId)).run()

      // Update batch remaining if OUT
      if (input.batchId && (input.type === 'OUT' || input.type === 'ADJUSTMENT')) {
        const [batch] = db.select().from(inventoryBatches).where(eq(inventoryBatches.id, input.batchId)).all()
        if (batch) {
          const newRemaining = Number(batch.remainingQty) - Math.abs(quantity)
          db.update(inventoryBatches).set({
            remainingQty: Math.max(0, newRemaining),
            updatedAt: new Date().toISOString(),
          }).where(eq(inventoryBatches.id, input.batchId)).run()
        }
      }

      // Record movement
      db.insert(stockMovements).values({
        tenantId: ctx.tenantId!,
        itemId: input.itemId,
        batchId: input.batchId || null,
        type: input.type,
        quantity: input.type === 'IN' || input.type === 'RETURN' ? Math.abs(quantity) : -Math.abs(quantity),
        balanceBefore,
        balanceAfter,
        notes: input.notes || null,
        createdBy: ctx.userId!,
      }).run()

      return { success: true, balanceBefore, balanceAfter }
    }),

  // ─── Vendors ──────────────────────────────────────────────────────
  listVendors: t.procedure
    .use(requireAuth)
    .query(({ ctx }) => {
      const { getDb, vendors, eq, asc } = _r('@v3/db')
      const db = getDb()
      return db.select().from(vendors).where(eq(vendors.tenantId, ctx.tenantId!)).orderBy(asc(vendors.name)).all()
    }),

  createVendor: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      name: z.string().min(1),
      code: z.string().min(1),
      contactPerson: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
      gstNo: z.string().optional(),
      paymentTerms: z.string().optional(),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, vendors } = _r('@v3/db')
      const db = getDb()
      const [v] = db.insert(vendors).values({ tenantId: ctx.tenantId!, ...input }).returning().all()
      return v
    }),

  // ─── Purchase Orders ──────────────────────────────────────────────
  listPOs: t.procedure
    .use(requireAuth)
    .input(z.object({ status: z.string().optional() }).optional())
    .query(({ ctx, input }) => {
      const { getDb, purchaseOrders, vendors, eq, desc, and } = _r('@v3/db')
      const db = getDb()
      const conditions = [eq(purchaseOrders.tenantId, ctx.tenantId!)]
      if (input?.status) conditions.push(eq(purchaseOrders.status, input.status))

      return db.select({
        id: purchaseOrders.id,
        poNo: purchaseOrders.poNo,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        orderDate: purchaseOrders.orderDate,
        expectedDelivery: purchaseOrders.expectedDelivery,
        vendorName: vendors.name,
      }).from(purchaseOrders)
        .leftJoin(vendors, eq(purchaseOrders.vendorId, vendors.id))
        .where(and(...conditions))
        .orderBy(desc(purchaseOrders.createdAt)).all()
    }),

  createPO: t.procedure
    .use(requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER'))
    .input(z.object({
      vendorId: z.number().int().positive().optional(),
      expectedDelivery: z.string().optional(),
      notes: z.string().optional(),
      items: z.array(z.object({
        itemId: z.number().int().positive(),
        quantity: z.number().positive(),
        unitCost: z.number().nonnegative(),
      })),
    }))
    .mutation(({ ctx, input }) => {
      const { getDb, purchaseOrders, purchaseOrderItems, eq } = _r('@v3/db')
      const db = getDb()
      const allPOs = db.select().from(purchaseOrders).where(eq(purchaseOrders.tenantId, ctx.tenantId!)).all()
      const seq = String(allPOs.length + 1).padStart(6, '0')
      const poNo = `PO-${seq}`

      let totalAmount = 0
      for (const item of input.items) {
        totalAmount += item.quantity * item.unitCost
      }

      const [po] = db.insert(purchaseOrders).values({
        tenantId: ctx.tenantId!,
        poNo,
        vendorId: input.vendorId || null,
        expectedDelivery: input.expectedDelivery || null,
        status: 'DRAFT',
        totalAmount,
        notes: input.notes || null,
        createdBy: ctx.userId!,
      }).returning().all()

      for (const item of input.items) {
        db.insert(purchaseOrderItems).values({
          poId: po.id,
          itemId: item.itemId,
          quantity: item.quantity,
          unitCost: item.unitCost,
          totalCost: item.quantity * item.unitCost,
        }).run()
      }

      return { po, poNo }
    }),
})
