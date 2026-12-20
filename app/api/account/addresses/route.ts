import { requireUser } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { addressSchema, fieldErrors } from '@/lib/schemas';

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail('AUTH_REQUIRED', 'Please log in to save an address.', 401);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const d = parsed.data;
  const db = getDb();
  const info = db
    .prepare('INSERT INTO saved_addresses (user_id, label, area, address, roof_type, panel_count, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(user.id, cleanString(d.label, 40), d.area, cleanString(d.address, 200), d.roof, d.panelCount, new Date().toISOString());
  return ok({ address: db.prepare('SELECT * FROM saved_addresses WHERE id = ?').get(Number(info.lastInsertRowid)) }, 201);
}
