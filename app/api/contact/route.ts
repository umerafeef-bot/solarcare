import { normalizePhone } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { contactSchema, fieldErrors } from '@/lib/schemas';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const d = parsed.data;
  const info = getDb()
    .prepare('INSERT INTO contact_messages (name, phone, message, created_at) VALUES (?,?,?,?)')
    .run(cleanString(d.name, 80), normalizePhone(d.phone)!, cleanString(d.message, 1200), new Date().toISOString());
  return ok({ message: { id: Number(info.lastInsertRowid) } }, 201);
}
