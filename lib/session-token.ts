import { SignJWT } from 'jose/jwt/sign'
import { jwtVerify } from 'jose/jwt/verify'

export const SESSION_COOKIE = 'cifras-session'
export const SESSION_SECONDS = 7 * 24 * 60 * 60

function sessionKey() {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) throw new Error('NEXTAUTH_SECRET é obrigatório')
  return new TextEncoder().encode(secret)
}

export function createSessionToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer('sistema-cifras')
    .setAudience('sistema-cifras')
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_SECONDS)
    .sign(sessionKey())
}

export async function getSessionUserId(token?: string) {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, sessionKey(), {
      algorithms: ['HS256'],
      issuer: 'sistema-cifras',
      audience: 'sistema-cifras',
      requiredClaims: ['sub', 'exp'],
    })
    return payload.sub ?? null
  } catch {
    return null
  }
}
