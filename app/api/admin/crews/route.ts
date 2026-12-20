import { requireAdmin } from '@/lib/auth';
import { cleanString, fail, ok, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const body = await readJson(request);
  if (!body) return fail('BAD_REQUEST', 'Invalid request.', 400);
  const name = cleanString(body.name, 60);
  const memberOne = cleanString(body.memberOne, 80);
  const memberTwo = cleanString(body.memberTwo, 80);
  if (name.length < 2) return fail('VALIDATION', 'Add a crew name.', 400, { name: 'required' });
  if (memberOne.length < 2 || memberTwo.length < 2) {
    return fail('VALIDATION', 'A crew needs two named members.', 400, { memberOne: 'required', memberTwo: 'required' });
  }
  const info = getDb()
    .prepare('INSERT INTO crews (name, member_one, member_two, active, created_at) VALUES (?,?,?,1,?)')
    .run(name, memberOne, memberTwo, new Date().toISOString());
  return ok({ crew: { id: Number(info.lastInsertRowid), name, member_one: memberOne, member_two: memberTwo } }, 201);
}
