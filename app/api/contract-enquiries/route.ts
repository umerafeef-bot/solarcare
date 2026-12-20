import { normalizePhone } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { contractSchema, fieldErrors } from '@/lib/schemas';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = contractSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const d = parsed.data;
  const info = getDb()
    .prepare(
      'INSERT INTO contract_enquiries (name, organisation, phone, email, array_size, schedule, message, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
    )
    .run(
      cleanString(d.name, 80),
      cleanString(d.organisation, 120),
      normalizePhone(d.phone)!,
      cleanString(d.email, 120),
      d.arraySize,
      cleanString(d.schedule, 120),
      cleanString(d.message, 1000),
      'new',
      new Date().toISOString(),
    );
  return ok({ enquiry: { id: Number(info.lastInsertRowid) } }, 201);
}
