import { requireUser } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { getDb } from '@/lib/db';

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return fail('AUTH_REQUIRED', 'Please log in to manage addresses.', 401);
  const { id } = await params;
  if (!/^\d+$/.test(id)) return fail('NOT_FOUND', 'Address not found.', 404);
  const info = getDb().prepare('DELETE FROM saved_addresses WHERE id = ? AND user_id = ?').run(Number(id), user.id);
  if (info.changes === 0) return fail('NOT_FOUND', 'Address not found.', 404);
  return ok({ deleted: Number(id) });
}
