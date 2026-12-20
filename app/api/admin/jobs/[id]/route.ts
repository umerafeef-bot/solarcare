import { requireAdmin } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { ServiceError, completeJobRecord, getBookingById, logMessage, packageLabel } from '@/lib/services';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const { id } = await params;
  if (!/^\d+$/.test(id)) return fail('NOT_FOUND', 'Job not found.', 404);
  const bookingId = Number(id);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const action = cleanString(body.action, 30);
  const db = getDb();
  const job = getBookingById(bookingId);
  if (!job) return fail('NOT_FOUND', 'Job not found.', 404);
  const now = new Date().toISOString();

  try {
    if (action === 'confirm') {
      if (job.status !== 'new') return fail('INVALID_STATE', 'Only new jobs can be confirmed.', 409);
      db.prepare("UPDATE bookings SET status = 'confirmed', updated_at = ? WHERE id = ?").run(now, bookingId);
      return ok({ booking: getBookingById(bookingId) });
    }

    if (action === 'assign') {
      if (!['confirmed', 'assigned'].includes(job.status)) return fail('INVALID_STATE', 'Confirm the job before assigning a crew.', 409);
      const crewId = Number(body.crewId);
      if (!Number.isInteger(crewId) || crewId <= 0) return fail('CREW_REQUIRED', 'Choose a two-person crew.', 400);
      const crew = db.prepare('SELECT id, active FROM crews WHERE id = ?').get(crewId) as { id: number; active: number } | undefined;
      if (!crew || !crew.active) return fail('CREW_REQUIRED', 'Choose an active two-person crew.', 400);
      db.prepare("UPDATE bookings SET assigned_crew_id = ?, status = 'assigned', route_order = NULL, route_confirmed = 0, updated_at = ? WHERE id = ?").run(
        crewId,
        now,
        bookingId,
      );
      return ok({ booking: getBookingById(bookingId) });
    }

    if (action === 'start') {
      if (job.status !== 'assigned') return fail('INVALID_STATE', 'Assign a crew before starting the job.', 409);
      db.prepare("UPDATE bookings SET status = 'in_progress', updated_at = ? WHERE id = ?").run(now, bookingId);
      return ok({ booking: getBookingById(bookingId) });
    }

    if (action === 'cancel') {
      if (['completed', 'cancelled'].includes(job.status)) return fail('INVALID_STATE', 'This job cannot be cancelled.', 409);
      const run = db.transaction(() => {
        db.prepare("UPDATE bookings SET status = 'cancelled', route_order = NULL, route_confirmed = 0, updated_at = ? WHERE id = ?").run(now, bookingId);
        db.prepare("UPDATE reminders SET status = 'cancelled' WHERE booking_id = ? AND status = 'queued'").run(bookingId);
        logMessage({
          userId: job.user_id,
          bookingId,
          toPhone: job.customer_phone,
          kind: 'cancellation_confirmation',
          body: `SolarCare booking ${job.reference} on ${job.preferred_date} at ${job.time_slot} has been cancelled. Please contact us if you would like to rebook.`,
        });
      });
      run();
      return ok({ booking: getBookingById(bookingId) });
    }

    if (action === 'complete') {
      const note = cleanString(body.crewNote, 1000);
      const result = completeJobRecord(bookingId, note);
      return ok({ booking: result.booking, nextBooking: result.nextBooking, packageLabel: packageLabel(job.package) });
    }

    return fail('BAD_REQUEST', 'Unknown action.', 400);
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}
