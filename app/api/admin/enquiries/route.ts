import { requireAdmin } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';

const TABLES = {
  contract: 'contract_enquiries',
  demo: 'demo_requests',
  waitlist: 'waitlist',
  contact: 'contact_messages',
} as const;

type Kind = keyof typeof TABLES;

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const kind = cleanString(body.kind, 20) as Kind;
  const id = Number(body.id);
  const status = cleanString(body.status, 20);
  if (!(kind in TABLES)) return fail('BAD_REQUEST', 'Unknown record type.', 400);
  if (!Number.isInteger(id) || id <= 0) return fail('NOT_FOUND', 'Record not found.', 404);
  if (!['new', 'contacted', 'closed'].includes(status)) return fail('VALIDATION', 'Choose a valid status.', 400);
  const table = TABLES[kind];
  if (kind === 'contact') return fail('BAD_REQUEST', 'Contact messages do not have a status.', 400);
  const info = getDb().prepare(`UPDATE ${table} SET status = ? WHERE id = ?`).run(status, id);
  if (info.changes === 0) return fail('NOT_FOUND', 'Record not found.', 404);
  return ok({ updated: id, status });
}
