import Fastify from 'fastify'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import { fastifyTRPCPlugin } from '@trpc/server/adapters/fastify'
import type { FastifyTRPCPluginOptions } from '@trpc/server/adapters/fastify'
import { createContext } from './trpc/context'
import { appRouter } from './trpc/router'
import type { AppRouter } from './trpc/router'

const port = parseInt(process.env.API_PORT || '3000')
const host = process.env.API_HOST || '0.0.0.0'
const isProduction = process.env.NODE_ENV === 'production'

const server = Fastify({
  maxParamLength: 5000,
  logger: isProduction
    ? { level: 'info' }
    : { level: 'warn', transport: { target: 'pino-pretty' } },
})

// ─── Security Headers ─────────────────────────────────────────────────
server.addHook('onSend', async (_request, reply, payload) => {
  reply.header('X-Frame-Options', 'SAMEORIGIN')
  reply.header('X-Content-Type-Options', 'nosniff')
  reply.header('X-XSS-Protection', '1; mode=block')
  reply.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  reply.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
  reply.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  return payload
})

// ─── CORS ─────────────────────────────────────────────────────────────
await server.register(cors, {
  origin: isProduction
    ? (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean)
    : true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
})

// ─── Rate Limiting ────────────────────────────────────────────────────
await server.register(rateLimit, {
  global: true,
  max: isProduction ? 100 : 1000,
  timeWindow: '1 minute',
  errorResponseBuilder: (_request, context) => ({
    statusCode: 429,
    error: 'Too Many Requests',
    message: `Rate limit exceeded. Try again in ${Math.ceil((context.ttl || 60000) / 1000)} seconds.`,
  }),
})

// ─── Health Check ─────────────────────────────────────────────────────
server.get('/health', async () => {
  const dbHealth = { status: 'unknown' }
  try {
    const { getDb, sql } = await import('@v3/db')
    const db = getDb()
    const result = db.get(sql`SELECT 1 as check`) as { check: number } | undefined
    dbHealth.status = result?.check === 1 ? 'ok' : 'error'
  } catch {
    dbHealth.status = 'error'
  }

  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: dbHealth.status,
    version: process.env.APP_VERSION || '3.0.0',
  }
})

// ─── tRPC ─────────────────────────────────────────────────────────────
server.register(fastifyTRPCPlugin, {
  prefix: '/trpc',
  trpcOptions: {
    router: appRouter,
    createContext,
    onError({ path, error }: { path?: string; error: Error }) {
      if (isProduction) {
        console.error(`tRPC error on '${path}':`, error.message)
      } else {
        console.error(`tRPC error on '${path}':`, error)
      }
    },
  } satisfies FastifyTRPCPluginOptions<AppRouter>['trpcOptions'],
})

// ─── Start ────────────────────────────────────────────────────────────
async function start() {
  try {
    await server.listen({ port, host })
    console.log(`API server running at http://${host}:${port}`)
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
  } catch (err) {
    server.log.error(err)
    process.exit(1)
  }
}

start()
