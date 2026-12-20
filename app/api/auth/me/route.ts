import { getSessionUser } from '@/lib/auth';
import { ok } from '@/lib/api';
import { getDb } from '@/lib/db';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return ok({ user: null, addresses: [] });
  const addresses = getDb()
    .prepare('SELECT * FROM saved_addresses WHERE user_id = ? ORDER BY id DESC')
    .all(user.id);
  return ok({ user, addresses });
}
