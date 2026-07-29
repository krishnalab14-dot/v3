import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { t } from '../trpc/router'
import * as authService from './service'
import { requireAuth } from '../middleware/rbac'

export const authRouter = t.router({
  login: t.procedure
    .input(z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }))
    .mutation(async ({ input }) => {
      try {
        return await authService.login(input.email, input.password)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Login failed'
        throw new TRPCError({ code: 'UNAUTHORIZED', message })
      }
    }),

  refresh: t.procedure
    .input(z.object({
      refreshToken: z.string(),
    }))
    .mutation(async ({ input }) => {
      try {
        return await authService.refresh(input.refreshToken)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Token refresh failed'
        throw new TRPCError({ code: 'UNAUTHORIZED', message })
      }
    }),

  logout: t.procedure
    .input(z.object({
      refreshToken: z.string(),
    }))
    .mutation(async ({ input }) => {
      await authService.logout(input.refreshToken)
      return { success: true }
    }),

  me: t.procedure
    .use(requireAuth)
    .query(async ({ ctx }) => {
      const { getDb, users, eq } = await import('@v3/db')
      const db = getDb()
      const [user] = db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          tenantId: users.tenantId,
          status: users.status,
        })
        .from(users)
        .where(eq(users.id, ctx.userId!))
        .all()

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
      }
      return user
    }),
})
