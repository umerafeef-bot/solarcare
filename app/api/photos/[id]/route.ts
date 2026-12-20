import { getSessionUser } from '@/lib/auth';
import { fail } from '@/lib/api';
import { getDb } from '@/lib/db';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return fail('NOT_FOUND', 'Photo not found.', 404);
  const user = await getSessionUser();
  if (!user) return fail('AUTH_REQUIRED', 'Please log in to view this photo.', 401);
  const db = getDb();
  const photo = db
    .prepare(
      `SELECT p.mime, p.data, p.booking_id, b.user_id, b.customer_phone
       FROM booking_photos p JOIN bookings b ON b.id = p.booking_id WHERE p.id = ?`,
    )
    .get(Number(id)) as { mime: string; data: Buffer; booking_id: number; user_id: number | null; customer_phone: string } | undefined;
  if (!photo) return fail('NOT_FOUND', 'Photo not found.', 404);
  const allowed = user.role === 'admin' || photo.user_id === user.id || (photo.user_id === null && photo.customer_phone === user.phone);
  if (!allowed) return fail('FORBIDDEN', 'You cannot view this photo.', 403);
  const body = new Uint8Array(photo.data);
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': photo.mime,
      'Content-Length': String(body.byteLength),
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
