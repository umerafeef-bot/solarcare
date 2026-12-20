import { requireUser } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { ServiceError, cancelBookingRecord } from '@/lib/services';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return fail('AUTH_REQUIRED', 'Please log in to cancel a booking.', 401);
  const { id } = await params;
  if (!/^\d+$/.test(id)) return fail('NOT_FOUND', 'Booking not found.', 404);
  try {
    const booking = cancelBookingRecord(Number(id), user.id);
    return ok({ booking });
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}
