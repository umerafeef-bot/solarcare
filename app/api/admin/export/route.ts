import { requireAdmin } from '@/lib/auth';
import { fail } from '@/lib/api';
import { getAdminData, getReviews } from '@/lib/services';

type Row = Record<string, unknown>;

function csv(columns: string[], rows: Row[]): string {
  const esc = (value: unknown) => {
    if (value === null || value === undefined) return '';
    const s = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + [columns.join(','), ...rows.map((r) => columns.map((c) => esc(r[c])).join(','))].join('\r\n') + '\r\n';
}

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail('AUTH_REQUIRED', 'Admin login required.', 401);
  const type = new URL(request.url).searchParams.get('type') || 'jobs';
  const data = getAdminData();
  let body = '';
  let filename = 'solarcare-export.csv';

  if (type === 'jobs') {
    const rows = data.jobs.map((j) => ({ ...j, assigned_crew: j.crew_name ?? '' }));
    body = csv(
      [
        'id', 'reference', 'status', 'package', 'customer_name', 'customer_phone', 'area', 'address', 'roof_type',
        'panel_count', 'preferred_date', 'time_slot', 'payment_method', 'estimated_price', 'is_quote',
        'assigned_crew', 'route_order', 'route_confirmed', 'photo_count', 'crew_note', 'completed_at',
        'auto_generated', 'is_demo', 'created_at',
      ],
      rows,
    );
    filename = 'solarcare-jobs.csv';
  } else if (type === 'customers') {
    body = csv(
      ['id', 'name', 'email', 'phone', 'booking_count', 'completed_count', 'last_completed_date', 'created_at'],
      data.customers.map((c) => ({ ...c })),
    );
    filename = 'solarcare-customers.csv';
  } else if (type === 'reminders') {
    body = csv(
      ['id', 'type', 'status', 'channel', 'due_at', 'sent_at', 'reference', 'customer_name', 'preferred_date', 'time_slot', 'body'],
      data.reminders.map((r) => ({ ...r })),
    );
    filename = 'solarcare-reminders.csv';
  } else if (type === 'messages') {
    body = csv(['id', 'created_at', 'kind', 'channel', 'status', 'to_phone', 'reference', 'body'], data.messages.map((m) => ({ ...m })));
    filename = 'solarcare-message-log.csv';
  } else if (type === 'enquiries') {
    const rows: Row[] = [
      ...data.enquiries.contracts.map((r) => ({ kind: 'contract', ...r })),
      ...data.enquiries.demos.map((r) => ({ kind: 'demo', ...r })),
      ...data.enquiries.waitlist.map((r) => ({ kind: 'waitlist', ...r })),
      ...data.enquiries.contact.map((r) => ({ kind: 'contact', ...r })),
    ];
    body = csv(
      ['kind', 'id', 'name', 'organisation', 'phone', 'email', 'array_size', 'schedule', 'area', 'preferred_date', 'city', 'message', 'status', 'created_at'],
      rows,
    );
    filename = 'solarcare-enquiries.csv';
  } else if (type === 'reviews') {
    body = csv(['id', 'rating', 'display_name', 'body', 'reference', 'package', 'area', 'preferred_date', 'created_at'], getReviews().map((r) => ({ ...r })));
    filename = 'solarcare-reviews.csv';
  } else {
    return fail('BAD_REQUEST', 'Unknown export type.', 400);
  }

  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
