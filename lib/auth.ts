import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb, type DbUser } from './db';

export const SESSION_COOKIE = 'sc_session';
const SESSION_DAYS = 30;
/** Used by middleware, which has no database access. */
export const SESSION_COOKIE_MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

/** Accepts 03XXXXXXXXX, +923XXXXXXXXX, 923XXXXXXXXX or 3XXXXXXXXX. Returns 03XXXXXXXXX or null. */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let d = input.replace(/\D/g, '');
  if (d.startsWith('92') && d.length === 12) d = '0' + d.slice(2);
  if (d.length === 10 && d.startsWith('3')) d = '0' + d;
  return /^03\d{9}$/.test(d) ? d : null;
}

export async function createSession(userId: number): Promise<void> {
  const db = getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
  db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?,?,?,?)').run(
    token,
    userId,
    expires,
    new Date().toISOString(),
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_COOKIE_MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token);
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<DbUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const db = getDb();
  const session = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?').get(token) as
    | { user_id: number; expires_at: string }
    | undefined;
  if (!session) return null;
  if (session.expires_at < new Date().toISOString()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  const user = db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?').get(session.user_id) as
    | DbUser
    | undefined;
  return user ?? null;
}

export async function requireUser(): Promise<DbUser | null> {
  return getSessionUser();
}

export async function requireAdmin(): Promise<DbUser | null> {
  const user = await getSessionUser();
  return user && user.role === 'admin' ? user : null;
}

export function roleOf(user: DbUser | null): 'admin' | 'customer' | 'guest' {
  if (!user) return 'guest';
  return user.role === 'admin' ? 'admin' : 'customer';
}