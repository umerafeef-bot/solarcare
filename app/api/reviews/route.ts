import { requireUser } from '@/lib/auth';
import { cleanString, fail, isUniqueViolation, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { fieldErrors, reviewSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return fail('AUTH_REQUIRED', 'Please log in to leave a review.', 401);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const db = getDb();
  const d = parsed.data;
  const booking = db
    .prepare('SELECT id, user_id, customer_phone, status, is_demo FROM bookings WHERE id = ?')
    .get(d.bookingId) as { id: number; user_id: number | null; customer_phone: string; status: string; is_demo: number } | undefined;
  if (!booking) return fail('NOT_FOUND', 'Booking not found.', 404);
  const owns = booking.user_id === user.id || (booking.user_id === null && booking.customer_phone === user.phone);
  if (!owns) return fail('FORBIDDEN', 'You can only review your own bookings.', 403);
  if (booking.status !== 'completed') {
    return fail('NOT_COMPLETED', 'Reviews can only be left against a completed booking.', 409);
  }
  try {
    const info = db
      .prepare('INSERT INTO reviews (booking_id, user_id, rating, body, display_name, created_at) VALUES (?,?,?,?,?,?)')
      .run(booking.id, user.id, d.rating, cleanString(d.body, 1200), cleanString(user.name, 80), new Date().toISOString());
    return ok({ review: db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(info.lastInsertRowid)) }, 201);
  } catch (error) {
    if (isUniqueViolation(error)) return fail('REVIEW_EXISTS', 'You have already reviewed this visit.', 409);
    throw error;
  }
}
