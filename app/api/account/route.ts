import { requireUser } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { getAccountData } from '@/lib/services';

export async function GET() {
  const user = await requireUser();
  if (!user) return fail('AUTH_REQUIRED', 'Please log in to see your account.', 401);
  const data = getAccountData(user);
  return ok({
    today: data.today,
    upcoming: data.upcoming,
    past: data.past,
    addresses: data.addresses,
    recommendation: data.recommendation
      ? {
          dueDate: data.recommendation.nextDate,
          daysUntil: data.recommendation.daysUntilNext,
          overdue: data.recommendation.overdue,
          season: data.recommendation.season,
          dustEvents: data.recommendation.dustEvents,
          intervalDays: data.recommendation.intervalDays,
          sourcePackage: data.recommendation.sourcePackage,
        }
      : null,
    renewal: data.renewal,
  });
}
