// Signed session tokens. Kept free of Node-only imports so it can run anywhere.
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'ga_session';
export const STAFF_SESSION_HOURS = 10;
export const CUSTOMER_SESSION_DAYS = 30;

export type SessionPayload = { userId: string; version: number };

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET is missing or too short');
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload, maxAgeSeconds: number) {
  return new SignJWT({ v: payload.version })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + maxAgeSeconds)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || typeof payload.v !== 'number') return null;
    return { userId: payload.sub, version: payload.v };
  } catch {
    return null;
  }
}
