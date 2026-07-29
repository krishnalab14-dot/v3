import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify'
import { verifyAccessToken } from '../auth/tokens'

export async function createContext({ req, res }: CreateFastifyContextOptions) {
  let userId: number | null = null
  let tenantId: number | null = null
  let role: string | null = null

  // Extract Bearer token from Authorization header
  const authHeader = req.headers.authorization
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7)
    try {
      const payload = await verifyAccessToken(token)
      userId = payload.userId
      tenantId = payload.tenantId
      role = payload.role
    } catch {
      // Invalid token — leave context unauthenticated
    }
  }

  return {
    req,
    res,
    userId,
    tenantId,
    role,
  }
}

export type Context = Awaited<ReturnType<typeof createContext>>
