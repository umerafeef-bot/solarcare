import { requireAdmin } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { isDateStr, todayPk } from '@/lib/dates';
import { getDb } from '@/lib/db';

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const eventDate = cleanString(body.eventDate, 10);
  const title = cleanString(body.title, 100);
  const note = cleanString(body.note, 300);
  if (!isDateStr(eventDate)) return fail('VALIDATION', 'Choose a valid date.', 400, { eventDate: 'invalid' });
  if (eventDate > todayPk()) return fail('VALIDATION', 'Dust events cannot be logged for a future date.', 400, { eventDate: 'future' });
  if (title.length < 2) return fail('VALIDATION', 'Add a short event title.', 400, { title: 'required' });
  const info = getDb()
    .prepare('INSERT INTO dust_events (event_date, title, note, created_at) VALUES (?,?,?,?)')
    .run(eventDate, title, note, new Date().toISOString());
  return ok({ dustEvent: { id: Number(info.lastInsertRowid), event_date: eventDate, title, note } }, 201);
}
