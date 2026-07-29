import "dotenv/config";

import crypto from "node:crypto";

import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { auditLogs, db, sessions, tenants, users } from "@lims/db";
import {
  accessTokenPayloadSchema,
  canAccessRole,
  loginSchema,
  logoutSchema,
  refreshSchema,
  type AccessTokenPayload,
  type UserRole
} from "@lims/shared";
import bcrypt from "bcrypt";
import { and, eq, gt, isNull } from "drizzle-orm";
import Fastify, { type FastifyReply, type FastifyRequest, type preHandlerHookHandler } from "fastify";
import jwt from "jsonwebtoken";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  JWT_ACCESS_SECRET: z.string().min(24),
  JWT_REFRESH_SECRET: z.string().min(24),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30)
});

const env = envSchema.parse(process.env);

type RefreshTokenPayload = {
  sub: string;
  tenantId: string;
  sessionId: string;
};

declare module "fastify" {
  interface FastifyRequest {
    auth: AccessTokenPayload | null;
  }
}

function getClientMetadata(request: FastifyRequest) {
  return {
    ipAddress: request.ip,
    userAgent: request.headers["user-agent"]?.slice(0, 512)
  };
}

function hashToken(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function buildAccessToken(payload: AccessTokenPayload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"]
  });
}

function buildRefreshToken(payload: RefreshTokenPayload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d` as jwt.SignOptions["expiresIn"]
  });
}

async function createSession(user: {
  id: string;
  tenantId: string;
  email: string;
  role: UserRole;
}) {
  const sessionId = crypto.randomUUID();
  const refreshToken = buildRefreshToken({
    sub: user.id,
    tenantId: user.tenantId,
    sessionId
  });

  const refreshTokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: sessionId,
    tenantId: user.tenantId,
    userId: user.id,
    refreshTokenHash,
    status: "ACTIVE",
    expiresAt
  });

  const accessToken = buildAccessToken({
    sub: user.id,
    tenantId: user.tenantId,
    email: user.email,
    role: user.role
  });

  return {
    accessToken,
    refreshToken
  };
}

async function writeAuditLog(input: {
  tenantId: string;
  actorUserId?: string | null;
  entityType: string;
  entityId?: string | null;
  action: "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT" | "REFRESH" | "VERIFY" | "APPROVE" | "AMEND";
  before?: unknown;
  after?: unknown;
  request: FastifyRequest;
}) {
  const { ipAddress, userAgent } = getClientMetadata(input.request);

  await db.insert(auditLogs).values({
    tenantId: input.tenantId,
    actorUserId: input.actorUserId ?? null,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    action: input.action,
    before: input.before ?? null,
    after: input.after ?? null,
    ipAddress,
    userAgent
  });
}

const authenticate: preHandlerHookHandler = async (request, reply) => {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return reply.code(401).send({ message: "Missing bearer token" });
  }

  const token = authorization.slice("Bearer ".length);

  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    request.auth = accessTokenPayloadSchema.parse(decoded);
  } catch {
    return reply.code(401).send({ message: "Invalid or expired access token" });
  }
};

const requireRole = (requiredRole: UserRole): preHandlerHookHandler => {
  return async (request, reply) => {
    if (!request.auth) {
      return reply.code(401).send({ message: "Authentication required" });
    }

    if (!canAccessRole(request.auth.role, requiredRole)) {
      return reply.code(403).send({ message: "Insufficient role permissions" });
    }
  };
};

function assertTenantAccess(request: FastifyRequest, tenantId: string, reply: FastifyReply) {
  if (!request.auth) {
    reply.code(401).send({ message: "Authentication required" });
    return false;
  }

  if (request.auth.tenantId !== tenantId) {
    reply.code(403).send({ message: "Cross-tenant access is forbidden" });
    return false;
  }

  return true;
}

export async function buildApp() {
  const app = Fastify({
    logger: env.NODE_ENV !== "test"
  });

  app.decorateRequest("auth", null);

  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true
  });
  await app.register(helmet);
  await app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute"
  });

  app.get("/health", async () => ({
    status: "ok",
    service: "lims-api",
    timestamp: new Date().toISOString()
  }));

  app.post("/auth/login", async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        message: "Invalid login payload",
        issues: parsed.error.flatten()
      });
    }

    const tenantCode = parsed.data.tenantCode.trim().toUpperCase();
    const email = parsed.data.email.trim().toLowerCase();

    const tenant = await db.query.tenants.findFirst({
      where: eq(tenants.code, tenantCode)
    });

    if (!tenant || tenant.status !== "ACTIVE") {
      return reply.code(401).send({ message: "Invalid tenant or credentials" });
    }

    const user = await db.query.users.findFirst({
      where: and(eq(users.tenantId, tenant.id), eq(users.email, email))
    });

    if (!user || user.status !== "ACTIVE") {
      return reply.code(401).send({ message: "Invalid credentials" });
    }

    const passwordMatches = await bcrypt.compare(parsed.data.password, user.passwordHash);

    if (!passwordMatches) {
      return reply.code(401).send({ message: "Invalid credentials" });
    }

    await db
      .update(users)
      .set({
        lastLoginAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(users.id, user.id));

    const tokens = await createSession({
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role
    });

    await writeAuditLog({
      tenantId: tenant.id,
      actorUserId: user.id,
      entityType: "session",
      entityId: user.id,
      action: "LOGIN",
      after: { email: user.email, role: user.role },
      request
    });

    return reply.send({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        tenantId: user.tenantId,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  });

  app.post("/auth/refresh", async (request, reply) => {
    const parsed = refreshSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        message: "Invalid refresh payload",
        issues: parsed.error.flatten()
      });
    }

    const refreshToken = parsed.data.refreshToken;

    let decoded: RefreshTokenPayload;
    try {
      decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
    } catch {
      return reply.code(401).send({ message: "Invalid or expired refresh token" });
    }

    const session = await db.query.sessions.findFirst({
      where: and(
        eq(sessions.id, decoded.sessionId),
        eq(sessions.refreshTokenHash, hashToken(refreshToken)),
        eq(sessions.status, "ACTIVE"),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date())
      )
    });

    if (!session) {
      return reply.code(401).send({ message: "Refresh session has been revoked" });
    }

    const user = await db.query.users.findFirst({
      where: and(eq(users.id, decoded.sub), eq(users.tenantId, decoded.tenantId))
    });

    if (!user || user.status !== "ACTIVE") {
      return reply.code(401).send({ message: "User is unavailable" });
    }

    await db
      .update(sessions)
      .set({
        status: "REVOKED",
        revokedAt: new Date()
      })
      .where(eq(sessions.id, session.id));

    const tokens = await createSession({
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role
    });

    await writeAuditLog({
      tenantId: user.tenantId,
      actorUserId: user.id,
      entityType: "session",
      entityId: session.id,
      action: "REFRESH",
      request
    });

    return reply.send(tokens);
  });

  app.post("/auth/logout", async (request, reply) => {
    const parsed = logoutSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        message: "Invalid logout payload",
        issues: parsed.error.flatten()
      });
    }

    try {
      const decoded = jwt.verify(parsed.data.refreshToken, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;

      const session = await db.query.sessions.findFirst({
        where: and(
          eq(sessions.id, decoded.sessionId),
          eq(sessions.refreshTokenHash, hashToken(parsed.data.refreshToken)),
          eq(sessions.status, "ACTIVE")
        )
      });

      if (session) {
        await db
          .update(sessions)
          .set({
            status: "REVOKED",
            revokedAt: new Date()
          })
          .where(eq(sessions.id, session.id));

        await writeAuditLog({
          tenantId: session.tenantId,
          actorUserId: session.userId,
          entityType: "session",
          entityId: session.id,
          action: "LOGOUT",
          request
        });
      }
    } catch {
      return reply.code(204).send();
    }

    return reply.code(204).send();
  });

  app.get("/me", { preHandler: [authenticate] }, async (request, reply) => {
    if (!request.auth) {
      return reply.code(401).send({ message: "Authentication required" });
    }

    const user = await db.query.users.findFirst({
      where: and(eq(users.id, request.auth.sub), eq(users.tenantId, request.auth.tenantId))
    });

    if (!user) {
      return reply.code(404).send({ message: "User not found" });
    }

    const tenant = await db.query.tenants.findFirst({
      where: eq(tenants.id, user.tenantId)
    });

    return reply.send({
      user: {
        id: user.id,
        tenantId: user.tenantId,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        lastLoginAt: user.lastLoginAt
      },
      tenant: tenant
        ? {
            id: tenant.id,
            code: tenant.code,
            name: tenant.name,
            status: tenant.status
          }
        : null
    });
  });

  app.get(
    "/tenants/current",
    { preHandler: [authenticate] },
    async (request, reply) => {
      if (!request.auth) {
        return reply.code(401).send({ message: "Authentication required" });
      }

      const tenant = await db.query.tenants.findFirst({
        where: eq(tenants.id, request.auth.tenantId)
      });

      if (!tenant) {
        return reply.code(404).send({ message: "Tenant not found" });
      }

      if (!assertTenantAccess(request, tenant.id, reply)) {
        return;
      }

      return reply.send({
        id: tenant.id,
        code: tenant.code,
        name: tenant.name,
        status: tenant.status
      });
    }
  );

  app.get(
    "/admin/users",
    { preHandler: [authenticate, requireRole("TENANT_ADMIN")] },
    async (request, reply) => {
      if (!request.auth) {
        return reply.code(401).send({ message: "Authentication required" });
      }

      const tenantUsers = await db.query.users.findMany({
        where: eq(users.tenantId, request.auth.tenantId),
        columns: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true
        }
      });

      return reply.send({ items: tenantUsers });
    }
  );

  return app;
}
