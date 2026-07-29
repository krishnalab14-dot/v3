import { getDb, users, sessions, eq } from '@v3/db'
import bcrypt from 'bcryptjs'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from './tokens'

const SALT_ROUNDS = 10

async function hashToken(token: string): Promise<string> {
  return await bcrypt.hash(token, SALT_ROUNDS)
}

async function verifyTokenHash(token: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(token, hash)
}

export interface LoginResult {
  accessToken: string
  refreshToken: string
  user: {
    id: number
    name: string
    email: string
    role: string
    tenantId: number
  }
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const db = getDb()

  const [user] = db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .all()

  if (!user) {
    throw new Error('Invalid email or password')
  }

  if (user.status !== 'ACTIVE') {
    throw new Error('Account is not active')
  }

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    throw new Error('Invalid email or password')
  }

  // Update last login
  db.update(users)
    .set({ lastLoginAt: new Date().toISOString() })
    .where(eq(users.id, user.id))
    .run()

  const accessToken = await signAccessToken({
    userId: user.id,
    tenantId: user.tenantId,
    role: user.role,
  })

  const refreshToken = await signRefreshToken(user.id)
  const refreshTokenHash = await hashToken(refreshToken)

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  db.insert(sessions).values({
    tenantId: user.tenantId,
    userId: user.id,
    refreshTokenHash,
    expiresAt,
  }).run()

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
  }
}

export async function refresh(refreshToken: string): Promise<LoginResult> {
  const db = getDb()

  let payload: { userId: number }
  try {
    payload = await verifyRefreshToken(refreshToken)
  } catch {
    throw new Error('Invalid refresh token')
  }

  const [session] = db
    .select()
    .from(sessions)
    .where(eq(sessions.userId, payload.userId))
    .all()

  if (!session || session.revokedAt) {
    throw new Error('Session revoked or not found')
  }

  const valid = await verifyTokenHash(refreshToken, session.refreshTokenHash)
  if (!valid) {
    throw new Error('Invalid refresh token')
  }

  if (new Date(session.expiresAt) < new Date()) {
    throw new Error('Refresh token expired')
  }

  // Revoke old session
  db.update(sessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(eq(sessions.id, session.id))
    .run()

  const [user] = db
    .select()
    .from(users)
    .where(eq(users.id, payload.userId))
    .all()

  if (!user || user.status !== 'ACTIVE') {
    throw new Error('User not found or inactive')
  }

  const newAccessToken = await signAccessToken({
    userId: user.id,
    tenantId: user.tenantId,
    role: user.role,
  })

  const newRefreshToken = await signRefreshToken(user.id)
  const newRefreshTokenHash = await hashToken(newRefreshToken)

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  db.insert(sessions).values({
    tenantId: user.tenantId,
    userId: user.id,
    refreshTokenHash: newRefreshTokenHash,
    expiresAt,
  }).run()

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    },
  }
}

export async function logout(refreshToken: string): Promise<void> {
  const db = getDb()

  let payload: { userId: number }
  try {
    payload = await verifyRefreshToken(refreshToken)
  } catch {
    return // Already invalid, noop
  }

  db.update(sessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(eq(sessions.userId, payload.userId))
    .run()
}
