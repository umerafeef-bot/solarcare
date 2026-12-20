import { requireAdmin } from '@/lib/auth';
import { fail, ok, readJson, cleanString } from '@/lib/api';
import { isDateStr } from '@/lib/dates';
import { ServiceError, confirmRoutes, proposeRoutes } from '@/lib/services';

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const action = cleanString(body.action, 20);
  const date = cleanString(body.date, 10);
  if (!isDateStr(date)) return fail('VALIDATION', 'Choose a valid date.', 400, { date: 'invalid' });
  try {
    if (action === 'propose') {
      return ok({ date, routes: proposeRoutes(date) });
    }
    if (action === 'confirm') {
      const routes = Array.isArray(body.routes) ? body.routes : [];
      const normalized = routes.map((r) => {
        const route = r as { crewId?: unknown; bookingIds?: unknown };
        return {
          crewId: Number(route.crewId),
          bookingIds: Array.isArray(route.bookingIds) ? route.bookingIds.map(Number).filter((n) => Number.isInteger(n)) : [],
        };
      });
      if (normalized.length === 0) return fail('ROUTE_INCOMPLETE', 'Nothing to confirm.', 400);
      const result = confirmRoutes(date, normalized);
      return ok({ date, ...result });
    }
    return fail('BAD_REQUEST', 'Unknown action.', 400);
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}
