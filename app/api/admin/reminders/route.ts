import { requireAdmin } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { ServiceError, queueRenewalReminders, sendReminderRecord } from '@/lib/services';

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const action = cleanString(body.action, 20);
  try {
    if (action === 'scan') {
      const result = queueRenewalReminders();
      return ok({ ...result });
    }
    if (action === 'send') {
      const id = Number(body.id);
      if (!Number.isInteger(id) || id <= 0) return fail('NOT_FOUND', 'Reminder not found.', 404);
      return ok({ reminder: sendReminderRecord(id) });
    }
    return fail('BAD_REQUEST', 'Unknown action.', 400);
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}
