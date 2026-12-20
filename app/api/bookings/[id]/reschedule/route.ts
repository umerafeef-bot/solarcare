import { requireUser } from '@/lib/auth';
import { fail, ok, readJson } from '@/lib/api';
import { fieldErrors, rescheduleSchema } from '@/lib/schemas';
import { ServiceError, rescheduleBookingRecord } from '@/lib/services';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return fail('AUTH_REQUIRED', 'Please log in to change a booking.', 401);
  const { id } = await params;
  if (!/^\d+$/.test(id)) return fail('NOT_FOUND', 'Booking not found.', 404);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = rescheduleSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  try {
    const booking = rescheduleBookingRecord(Number(id), user.id, parsed.data.preferredDate, parsed.data.timeSlot);
    return ok({ booking });
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}
