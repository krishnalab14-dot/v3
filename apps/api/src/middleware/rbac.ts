import { TRPCError } from '@trpc/server'
import { t } from '../trpc/instance'

const ROLE_HIERARCHY: Record<string, number> = {
  SUPER_ADMIN: 100,
  TENANT_ADMIN: 80,
  LAB_MANAGER: 60,
  PATHOLOGIST: 50,
  TECHNICIAN: 40,
  PHLEBOTOMIST: 30,
  RECEPTIONIST: 20,
  VIEWER: 10,
}

export function requireRole(...allowedRoles: string[]) {
  return t.middleware(({ ctx, next }) => {
    if (!ctx.userId) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Authentication required' })
    }

    const userLevel = ROLE_HIERARCHY[ctx.role ?? ''] ?? 0
    const minRequired = Math.min(
      ...allowedRoles.map((r) => ROLE_HIERARCHY[r] ?? 0)
    )

    if (userLevel < minRequired && !allowedRoles.includes(ctx.role ?? '')) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `Requires one of: ${allowedRoles.join(', ')}`,
      })
    }

    return next({ ctx })
  })
}

// Convenience middleware for common role levels
export const requireAuth = t.middleware(({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Authentication required' })
  }
  return next({ ctx })
})

export const requireSuperAdmin = requireRole('SUPER_ADMIN')
export const requireTenantAdmin = requireRole('SUPER_ADMIN', 'TENANT_ADMIN')
export const requireLabManager = requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER')
export const requireTechnician = requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'PATHOLOGIST', 'TECHNICIAN')
export const requireReceptionist = requireRole('SUPER_ADMIN', 'TENANT_ADMIN', 'LAB_MANAGER', 'RECEPTIONIST')
