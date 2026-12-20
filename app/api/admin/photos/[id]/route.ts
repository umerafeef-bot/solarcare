import { requireAdmin } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { ServiceError, deletePhotoRecord } from '@/lib/services';

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const { id } = await params;
  if (!/^\d+$/.test(id)) return fail('NOT_FOUND', 'Photo not found.', 404);
  try {
    return ok(deletePhotoRecord(Number(id)));
  } catch (error) {
    if (error instanceof ServiceError) return fail(error.code, error.message, error.status);
    throw error;
  }
}
