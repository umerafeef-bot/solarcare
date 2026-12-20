import { requireAdmin } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { MAX_PHOTO_BYTES } from '@/lib/constants';
import { ServiceError, addPhotoRecord, getBookingById } from '@/lib/services';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const { id } = await params;
  if (!/^\d+$/.test(id)) return fail('NOT_FOUND', 'Job not found.', 404);
  const bookingId = Number(id);
  if (!getBookingById(bookingId)) return fail('NOT_FOUND', 'Job not found.', 404);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail('BAD_REQUEST', 'Could not read the upload.', 400);
  }
  const phase = String(form.get('phase') || '');
  if (phase !== 'before' && phase !== 'after') return fail('PHOTO_PHASE', 'Choose Before or After for this photo.', 400);
  const file = form.get('file');
  if (!(file instanceof File)) return fail('PHOTO_REQUIRED', 'Choose a photo to upload.', 400);
  if (!ALLOWED_MIME.includes(file.type)) return fail('PHOTO_TYPE', 'Use a JPEG, PNG or WebP photo.', 400);
  if (file.size === 0 || file.size > MAX_PHOTO_BYTES) return fail('PHOTO_SIZE', 'Each photo must be under 6 MB.', 400);
  const rawTaken = String(form.get('takenAt') || '');
  const parsedTaken = rawTaken ? new Date(rawTaken) : new Date();
  const takenAt = Number.isNaN(parsedTaken.getTime()) ? new Date().toISOString() : parsedTaken.toISOString();
  const data = Buffer.from(await file.arrayBuffer());
  try {
    const result = addPhotoRecord({
      bookingId,
      phase,
      mime: file.type,
      data,
      takenAt,
      filename: file.name ? file.name.slice(0, 120) : null,
    });
    return ok({ photoId: result.id, photoCount: result.photoCount }, 201);
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}
