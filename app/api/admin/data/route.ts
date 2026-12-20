import { requireAdmin } from '@/lib/auth';
import { fail, ok } from '@/lib/api';
import { getAdminData } from '@/lib/services';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  return ok(getAdminData());
}
