import bcrypt from 'bcryptjs';
import { createSession } from '@/lib/auth';
import { fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { fieldErrors, loginSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const db = getDb();
  const user = db
    .prepare('SELECT id, name, email, phone, role, created_at, password_hash FROM users WHERE email = ?')
    .get(parsed.data.email) as
    | { id: number; name: string; email: string; phone: string; role: 'customer' | 'admin'; created_at: string; password_hash: string }
    | undefined;
  if (!user || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
    return fail('INVALID_CREDENTIALS', 'Email or password is incorrect.', 401);
  }
  await createSession(user.id);
  return ok({
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, created_at: user.created_at },
  });
}
