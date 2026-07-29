import { SignJWT, jwtVerify, type JWTPayload } from 'jose'

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required')
  }
  return new TextEncoder().encode(secret)
}

export interface TokenPayload extends JWTPayload {
  userId: number
  tenantId: number
  role: string
}

export async function signAccessToken(payload: Omit<TokenPayload, 'exp' | 'iat'>): Promise<string> {
  const expiresIn = process.env.JWT_EXPIRES_IN || '15m'
  return await new SignJWT({ ...payload } as unknown as JWTPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret())
}

export async function signRefreshToken(userId: number): Promise<string> {
  return await new SignJWT({ userId } as unknown as JWTPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.REFRESH_TOKEN_EXPIRES_IN || '7d')
    .sign(getSecret())
}

export async function verifyAccessToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, getSecret())
  return payload as unknown as TokenPayload
}

export async function verifyRefreshToken(token: string): Promise<{ userId: number }> {
  const { payload } = await jwtVerify(token, getSecret())
  return payload as unknown as { userId: number }
}
