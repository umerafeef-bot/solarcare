import bcrypt from 'bcryptjs';
import { createSession, normalizePhone } from '@/lib/auth';
import { cleanString, fail, isUniqueViolation, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { fieldErrors, registerSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const db = getDb();
  const email = parsed.data.email;
  const phone = normalizePhone(parsed.data.phone)!;
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return fail('EMAIL_TAKEN', 'An account with this email already exists.', 409, { email: 'taken' });
  const name = cleanString(parsed.data.name, 80);
  try {
    const now = new Date().toISOString();
    const create = db.transaction(() => {
      const info = db
        .prepare("INSERT INTO users (name, email, phone, password_hash, role, created_at) VALUES (?,?,?,?, 'customer', ?)")
        .run(name, email, phone, bcrypt.hashSync(parsed.data.password, 10), now);
      const userId = Number(info.lastInsertRowid);
      // Link any guest bookings made with the same phone number.
      db.prepare('UPDATE bookings SET user_id = ?, updated_at = ? WHERE user_id IS NULL AND customer_phone = ?').run(userId, now, phone);
      return userId;
    });
    const userId = create();
    await createSession(userId);
    const user = db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?').get(userId);
    return ok({ user }, 201);
  } catch (error) {
    if (isUniqueViolation(error)) return fail('EMAIL_TAKEN', 'An account with this email already exists.', 409, { email: 'taken' });
    throw error;
  }
}
