import { normalizePhone } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { demoRequestSchema, fieldErrors } from '@/lib/schemas';
import { logMessage } from '@/lib/services';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = demoRequestSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const d = parsed.data;
  const phone = normalizePhone(d.phone)!;
  const name = cleanString(d.name, 80);
  const db = getDb();
  const recent = db
    .prepare("SELECT 1 FROM demo_requests WHERE phone = ? AND status = 'new' AND created_at > ?")
    .get(phone, new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString());
  if (recent) return fail('DUPLICATE_REQUEST', 'We already have your demo request. Our team will call you.', 409);
  const info = db
    .prepare('INSERT INTO demo_requests (name, phone, area, preferred_date, message, status, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(name, phone, d.area, d.preferredDate || null, cleanString(d.message, 500), 'new', new Date().toISOString());
  logMessage({
    toPhone: phone,
    kind: 'demo_request_received',
    body: `Thank you ${name}. Your free demo request is received. We will confirm a time to clean one panel section free in ${d.area.replace(/_/g, ' ')}.`,
  });
  return ok({ request: { id: Number(info.lastInsertRowid) } }, 201);
}
