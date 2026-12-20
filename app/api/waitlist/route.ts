import { normalizePhone } from '@/lib/auth';
import { cleanString, fail, isUniqueViolation, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { waitlistSchema, fieldErrors } from '@/lib/schemas';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = waitlistSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const d = parsed.data;
  const phone = normalizePhone(d.phone)!;
  try {
    const info = getDb()
      .prepare('INSERT INTO waitlist (name, phone, city, created_at) VALUES (?,?,?,?)')
      .run(cleanString(d.name, 80), phone, d.city, new Date().toISOString());
    return ok({ entry: { id: Number(info.lastInsertRowid) } }, 201);
  } catch (error) {
    if (isUniqueViolation(error)) return fail('ALREADY_JOINED', 'This phone number is already on the waitlist for that city.', 409);
    throw error;
  }
}
