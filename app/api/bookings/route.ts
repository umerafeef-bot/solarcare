import { getSessionUser, normalizePhone, requireUser } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { fieldErrors, bookingSchema } from '@/lib/schemas';
import { ServiceError, createBookingRecord, getBookingById } from '@/lib/services';
import { whatsappUrl } from '@/lib/constants';

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 'Please check the highlighted fields.', 400, fieldErrors(parsed.error));
  const d = parsed.data;
  const user = await requireUser();
  try {
    const { booking, message } = createBookingRecord(
      {
        customerName: cleanString(d.customerName, 80),
        phone: normalizePhone(d.phone)!,
        area: d.area,
        address: cleanString(d.address, 200),
        roof: d.roof,
        panelCount: d.panelCount,
        packageId: d.packageId,
        date: d.preferredDate,
        slot: d.timeSlot,
        payment: d.paymentMethod,
        notes: cleanString(d.notes, 500),
      },
      user?.id ?? null,
    );
    const waText = `Hello SolarCare, I have a booking ${booking.reference} for ${booking.preferred_date} at ${booking.time_slot}.`;
    return ok(
      {
        booking: getBookingById(booking.id),
        message,
        simulatedMessage: message.body,
        whatsappUrl: whatsappUrl(waText),
        linkedToAccount: Boolean(booking.user_id),
      },
      201,
    );
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}

export async function GET() {
  // This endpoint intentionally exposes no booking list; accounts use the protected account page.
  const user = await getSessionUser();
  return ok({ authenticated: Boolean(user) });
}
