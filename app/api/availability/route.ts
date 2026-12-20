import { fail, ok } from '@/lib/api';
import { BOOKING_WINDOW_DAYS } from '@/lib/constants';
import { addDays, isDateStr, todayPk } from '@/lib/dates';
import { getAvailability } from '@/lib/services';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const fromParam = url.searchParams.get('from');
  const excludeParam = url.searchParams.get('exclude');
  const daysParam = Number(url.searchParams.get('days') || BOOKING_WINDOW_DAYS);
  const tomorrow = addDays(todayPk(), 1);
  const from = fromParam && isDateStr(fromParam) ? fromParam : tomorrow;
  const exclude = excludeParam && /^\d+$/.test(excludeParam) ? Number(excludeParam) : undefined;
  if (fromParam && !isDateStr(fromParam)) return fail('VALIDATION', 'Invalid date.', 400);
  if (from < tomorrow) return fail('DATE_OUT_OF_RANGE', 'Availability starts from tomorrow.', 400);
  const days = Number.isFinite(daysParam) ? Math.min(14, Math.max(1, Math.floor(daysParam))) : BOOKING_WINDOW_DAYS;
  return ok({ from, days, availability: getAvailability(from, days, exclude) });
}
