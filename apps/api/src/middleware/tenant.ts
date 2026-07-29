import { TRPCError } from '@trpc/server'
import type { Context } from '../trpc/context'
import { t } from '../trpc/router'

export const requireTenant = t.middleware(({ ctx, next }) => {
  if (!ctx.tenantId) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Tenant context required' })
  }
  return next({
    ctx: {
      ...ctx,
      tenantId: ctx.tenantId,
    } as Context,
  })
})
