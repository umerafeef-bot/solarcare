import crypto from 'node:crypto';
import {
  ACTIVE_STATUSES,
  AREA_IDS,
  BOOKING_WINDOW_DAYS,
  MAX_PHOTOS,
  MIN_PHOTOS,
  PACKAGES,
  type AreaId,
  type PackageId,
  type PaymentId,
  type RoofId,
  type SlotId,
  type StatusId,
} from './constants';
import {
  addDays,
  addYears,
  dateRange,
  daysBetween,
  preVisitReminderDue,
  pkDateOf,
  pkIso,
  recommendedNextClean,
  todayPk,
} from './dates';
import { getDb, type DbBooking, type DbMessage, type DbPhoto, type DbReminder, type DbUser } from './db';
import { estimateForBooking, formatPKR } from './pricing';

export class ServiceError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const AREA_LABELS: Record<string, string> = {
  satellite_town: 'Satellite Town',
  model_town: 'Model Town',
  peoples_colony: "People's Colony",
  wapda_town: 'WAPDA Town',
  dc_colony: 'DC Colony',
  gulshan_colony: 'Gulshan Colony',
  cantt: 'Gujranwala Cantt',
  sialkot_road: 'Sialkot Road',
  gt_road: 'GT Road',
  kamoke_road: 'Kamoke Road',
  other: 'Other area',
};
export function areaLabel(area: string): string {
  return AREA_LABELS[area] ?? area;
}
export function packageLabel(pkg: string): string {
  return pkg
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
export function paymentLabel(payment: string): string {
  if (payment === 'cash') return 'Cash on completion';
  if (payment === 'bank_transfer') return 'Bank transfer';
  if (payment === 'mobile_wallet') return 'Mobile wallet';
  return payment;
}
export function slotStartMinutes(slot: string): number {
  const [h, m] = slot.split('-')[0].split(':').map(Number);
  return h * 60 + m;
}

function makeReference(): string {
  const date = todayPk().replace(/-/g, '').slice(2);
  for (let i = 0; i < 12; i++) {
    const suffix = crypto.randomInt(1000, 9999).toString();
    const ref = `SC-${date}-${suffix}`;
    const exists = getDb().prepare('SELECT 1 FROM bookings WHERE reference = ?').get(ref);
    if (!exists) return ref;
  }
  return `SC-${date}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function logMessage(input: {
  userId?: number | null;
  bookingId?: number | null;
  toPhone: string;
  channel?: string;
  kind: string;
  body: string;
}): DbMessage {
  const db = getDb();
  const info = db
    .prepare('INSERT INTO messages (user_id, booking_id, to_phone, channel, kind, body, status, created_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(
      input.userId ?? null,
      input.bookingId ?? null,
      input.toPhone,
      input.channel ?? 'whatsapp',
      input.kind,
      input.body,
      'simulated',
      new Date().toISOString(),
    );
  return db.prepare('SELECT * FROM messages WHERE id = ?').get(Number(info.lastInsertRowid)) as DbMessage;
}

function cancelQueuedReminders(bookingId: number, type?: 'pre_visit' | 'renewal') {
  const db = getDb();
  if (type) {
    db.prepare("UPDATE reminders SET status = 'cancelled' WHERE booking_id = ? AND type = ? AND status = 'queued'").run(
      bookingId,
      type,
    );
  } else {
    db.prepare("UPDATE reminders SET status = 'cancelled' WHERE booking_id = ? AND status = 'queued'").run(bookingId);
  }
}

function createPreVisitReminder(booking: DbBooking) {
  const db = getDb();
  const body = `Reminder: your ${packageLabel(booking.package)} SolarCare visit is on ${booking.preferred_date} at ${booking.time_slot} in ${areaLabel(booking.area)}. Reply if you need to reschedule.`;
  db.prepare(
    "INSERT INTO reminders (booking_id, user_id, type, due_at, channel, body, status, created_at) VALUES (?,?,?,?,?,?,?,?)",
  ).run(booking.id, booking.user_id, 'pre_visit', preVisitReminderDue(booking.preferred_date), 'whatsapp', body, 'queued', new Date().toISOString());
}

export function bookingConfirmationText(booking: DbBooking): string {
  const price = booking.is_quote
    ? booking.package === 'commercial'
      ? 'From PKR 15,000 per visit (custom quote)'
      : 'Request a quote (array over 15 panels)'
    : `${formatPKR(booking.estimated_price ?? 0)} per visit (estimated)`;
  return `SolarCare booking confirmed. Ref ${booking.reference}. ${packageLabel(booking.package)} on ${booking.preferred_date}, ${booking.time_slot}, ${areaLabel(booking.area)}. Estimated price: ${price}. Payment: ${paymentLabel(booking.payment_method)}. Manage your booking at SolarCare.com/account.`;
}

export type NewBookingInput = {
  customerName: string;
  phone: string;
  area: AreaId;
  address: string;
  roof: RoofId;
  panelCount: number;
  packageId: PackageId;
  date: string;
  slot: SlotId;
  payment: PaymentId;
  notes: string;
};

export type BookingWithMeta = DbBooking & {
  crew_name?: string | null;
  crew_member_one?: string | null;
  crew_member_two?: string | null;
  photo_count?: number;
  before_count?: number;
  after_count?: number;
  has_review?: number;
};

export function getBookingById(id: number): BookingWithMeta | undefined {
  return getDb().prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingWithMeta | undefined;
}

export function createBookingRecord(input: NewBookingInput, userId: number | null) {
  const db = getDb();
  const today = todayPk();
  const minDate = addDays(today, 1);
  const maxDate = addDays(today, BOOKING_WINDOW_DAYS);
  if (input.date < minDate || input.date > maxDate) {
    throw new ServiceError('DATE_OUT_OF_RANGE', 'Please choose a date in the next 14 days.', 400);
  }
  // Link guest bookings to an existing customer account with the same phone.
  let linkedUserId = userId;
  if (!linkedUserId) {
    const matched = db
      .prepare("SELECT id FROM users WHERE phone = ? AND role = 'customer' ORDER BY id DESC LIMIT 1")
      .get(input.phone) as { id: number } | undefined;
    if (matched) linkedUserId = matched.id;
  }

  const estimate = estimateForBooking(input.packageId, input.panelCount);
  const now = new Date().toISOString();
  const reference = makeReference();

  try {
    const create = db.transaction(() => {
      const info = db
        .prepare(
          `INSERT INTO bookings
            (reference, user_id, customer_name, customer_phone, area, address, roof_type, panel_count, package,
             preferred_date, time_slot, payment_method, notes, status, estimated_price, is_quote, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .run(
          reference,
          linkedUserId,
          input.customerName,
          input.phone,
          input.area,
          input.address,
          input.roof,
          input.panelCount,
          input.packageId,
          input.date,
          input.slot,
          input.payment,
          input.notes,
          'new',
          estimate.estimatedPrice,
          estimate.isQuote ? 1 : 0,
          now,
          now,
        );
      const booking = getBookingById(Number(info.lastInsertRowid))!;
      createPreVisitReminder(booking);
      const message = logMessage({
        userId: booking.user_id,
        bookingId: booking.id,
        toPhone: booking.customer_phone,
        kind: 'booking_confirmation',
        body: bookingConfirmationText(booking),
      });
      if (linkedUserId) {
        // Auto-save a customer address for repeat bookings without adding a form field.
        const dup = db
          .prepare('SELECT 1 FROM saved_addresses WHERE user_id = ? AND area = ? AND address = ? AND panel_count = ?')
          .get(linkedUserId, input.area, input.address, input.panelCount);
        if (!dup) {
          db.prepare(
            'INSERT INTO saved_addresses (user_id, label, area, address, roof_type, panel_count, created_at) VALUES (?,?,?,?,?,?,?)',
          ).run(linkedUserId, input.customerName, input.area, input.address, input.roof, input.panelCount, now);
        }
      }
      return { booking, message };
    });
    const result = create();
    return { ...result, booking: getBookingById(result.booking.id)! };
  } catch (error) {
    const e = error as { code?: string; message?: string };
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE' || /UNIQUE constraint/i.test(e.message || '')) {
      throw new ServiceError('SLOT_TAKEN', 'That slot was just booked. Please choose another time.', 409);
    }
    throw error;
  }
}

export function bookingDateBounds() {
  const today = todayPk();
  return { today, minDate: addDays(today, 1), maxDate: addDays(today, BOOKING_WINDOW_DAYS) };
}

export function isSlotFree(date: string, slot: string, excludeBookingId?: number | null): boolean {
  const db = getDb();
  const row = excludeBookingId
    ? db
        .prepare(
          "SELECT 1 FROM bookings WHERE preferred_date = ? AND time_slot = ? AND status IN ('new','confirmed','assigned','in_progress') AND id != ?",
        )
        .get(date, slot, excludeBookingId)
    : db
        .prepare(
          "SELECT 1 FROM bookings WHERE preferred_date = ? AND time_slot = ? AND status IN ('new','confirmed','assigned','in_progress')",
        )
        .get(date, slot);
  return !row;
}

export function getAvailability(from: string, days: number, excludeBookingId?: number | null) {
  const db = getDb();
  const start = from;
  const length = Math.max(1, Math.min(31, days));
  const dates = dateRange(start, length);
  const end = dates[dates.length - 1];
  const today = todayPk();
  const taken = db
    .prepare(
      "SELECT preferred_date, time_slot, id FROM bookings WHERE status IN ('new','confirmed','assigned','in_progress') AND preferred_date BETWEEN ? AND ?",
    )
    .all(start, end) as Array<{ preferred_date: string; time_slot: string; id: number }>;
  const takenSet = new Set(
    taken.filter((t) => t.id !== excludeBookingId).map((t) => `${t.preferred_date}|${t.time_slot}`),
  );
  return dates.map((date) => ({
    date,
    closed: date <= today,
    slots: (['07:00-09:00', '09:00-11:00', '16:00-18:00'] as SlotId[]).map((slot) => ({
      slot,
      available: date > today && !takenSet.has(`${date}|${slot}`),
    })),
  }));
}

export function rescheduleBookingRecord(bookingId: number, userId: number, date: string, slot: SlotId) {
  const db = getDb();
  const booking = getBookingById(bookingId);
  if (!booking) throw new ServiceError('NOT_FOUND', 'Booking not found.', 404);
  if (booking.user_id !== userId) throw new ServiceError('FORBIDDEN', 'You can only change your own bookings.', 403);
  if (!['new', 'confirmed', 'assigned'].includes(booking.status)) {
    throw new ServiceError('INVALID_STATE', 'This visit can no longer be rescheduled.', 409);
  }
  const { minDate, maxDate } = bookingDateBounds();
  if (date < minDate || date > maxDate) {
    throw new ServiceError('DATE_OUT_OF_RANGE', 'Please choose a date in the next 14 days.', 400);
  }
  if (date === booking.preferred_date && slot === booking.time_slot) {
    throw new ServiceError('SAME_SLOT', 'That is already your booked slot.', 400);
  }
  try {
    const run = db.transaction(() => {
      db.prepare(
        `UPDATE bookings SET preferred_date = ?, time_slot = ?, status = 'confirmed', assigned_crew_id = NULL,
         route_order = NULL, route_confirmed = 0, updated_at = ? WHERE id = ?`,
      ).run(date, slot, new Date().toISOString(), bookingId);
      cancelQueuedReminders(bookingId, 'pre_visit');
      const updated = getBookingById(bookingId)!;
      createPreVisitReminder(updated);
      logMessage({
        userId,
        bookingId,
        toPhone: booking.customer_phone,
        kind: 'reschedule_confirmation',
        body: `SolarCare booking ${booking.reference} has been rescheduled to ${date}, ${slot}. Your old slot is now free.`,
      });
      return updated;
    });
    return run();
  } catch (error) {
    const e = error as { code?: string; message?: string };
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE' || /UNIQUE constraint/i.test(e.message || '')) {
      throw new ServiceError('SLOT_TAKEN', 'That slot was just booked. Please choose another time.', 409);
    }
    throw error;
  }
}

export function cancelBookingRecord(bookingId: number, userId: number) {
  const db = getDb();
  const booking = getBookingById(bookingId);
  if (!booking) throw new ServiceError('NOT_FOUND', 'Booking not found.', 404);
  if (booking.user_id !== userId) throw new ServiceError('FORBIDDEN', 'You can only cancel your own bookings.', 403);
  if (!['new', 'confirmed', 'assigned'].includes(booking.status)) {
    throw new ServiceError('INVALID_STATE', 'This visit can no longer be cancelled from your account.', 409);
  }
  const run = db.transaction(() => {
    db.prepare("UPDATE bookings SET status = 'cancelled', route_order = NULL, route_confirmed = 0, updated_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      bookingId,
    );
    cancelQueuedReminders(bookingId);
    logMessage({
      userId,
      bookingId,
      toPhone: booking.customer_phone,
      kind: 'cancellation_confirmation',
      body: `SolarCare booking ${booking.reference} on ${booking.preferred_date} at ${booking.time_slot} has been cancelled. The slot is now free.`,
    });
    return getBookingById(bookingId)!;
  });
  return run();
}

function scheduleNextVisit(job: BookingWithMeta): DbBooking | null {
  const db = getDb();
  const pkg = PACKAGES[job.package as PackageId];
  if (!pkg?.autoNext || !pkg.intervalDays) return null;
  const interval = pkg.intervalDays;
  const base = todayPk();
  let chosenDate: string | null = null;
  for (let i = 0; i < 15; i++) {
    const candidate = addDays(base, interval + i);
    if (isSlotFree(candidate, job.time_slot)) {
      chosenDate = candidate;
      break;
    }
  }
  if (!chosenDate) return null;
  const now = new Date().toISOString();
  const reference = makeReference();
  const seriesId = job.series_id ?? job.id;
  const estimate = estimateForBooking(job.package as PackageId, job.panel_count);
  const info = db
    .prepare(
      `INSERT INTO bookings
        (reference, user_id, customer_name, customer_phone, area, address, roof_type, panel_count, package,
         preferred_date, time_slot, payment_method, notes, status, estimated_price, is_quote,
         auto_generated, series_id, is_demo, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      reference,
      job.user_id,
      job.customer_name,
      job.customer_phone,
      job.area,
      job.address,
      job.roof_type,
      job.panel_count,
      job.package,
      chosenDate,
      job.time_slot,
      job.payment_method,
      `Auto-scheduled next visit for the ${packageLabel(job.package)} plan.`,
      'confirmed',
      estimate.estimatedPrice,
      estimate.isQuote ? 1 : 0,
      1,
      seriesId,
      job.is_demo,
      now,
      now,
    );
  const next = getBookingById(Number(info.lastInsertRowid))!;
  createPreVisitReminder(next);
  logMessage({
    userId: next.user_id,
    bookingId: next.id,
    toPhone: next.customer_phone,
    kind: 'next_visit_scheduled',
    body: `Your next ${packageLabel(next.package)} SolarCare visit has been scheduled for ${next.preferred_date}, ${next.time_slot}. Ref ${next.reference}.`,
  });
  return next;
}

export function completeJobRecord(bookingId: number, crewNote: string): { booking: BookingWithMeta; nextBooking: DbBooking | null } {
  const db = getDb();
  const job = getBookingById(bookingId);
  if (!job) throw new ServiceError('NOT_FOUND', 'Job not found.', 404);
  if (!['assigned', 'in_progress'].includes(job.status)) {
    throw new ServiceError('INVALID_STATE', 'Assign a crew before completing this job.', 409);
  }
  const note = crewNote.trim();
  if (note.length < 5) throw new ServiceError('CREW_NOTE_REQUIRED', 'Add a short crew note before completing the job.', 400);
  const photos = db
    .prepare('SELECT phase, COUNT(*) AS n FROM booking_photos WHERE booking_id = ? GROUP BY phase')
    .all(bookingId) as Array<{ phase: 'before' | 'after'; n: number }>;
  const total = photos.reduce((sum, p) => sum + p.n, 0);
  const before = photos.find((p) => p.phase === 'before')?.n ?? 0;
  const after = photos.find((p) => p.phase === 'after')?.n ?? 0;
  if (total < MIN_PHOTOS || total > MAX_PHOTOS) {
    throw new ServiceError('PHOTO_COUNT', 'Upload 2 to 6 photos before completing the job.', 400);
  }
  if (before < 1 || after < 1) {
    throw new ServiceError('PHOTO_PHASES', 'Include at least one before photo and one after photo.', 400);
  }
  const run = db.transaction(() => {
    const now = new Date().toISOString();
    const today = todayPk();
    db.prepare(
      `UPDATE bookings SET status = 'completed', crew_note = ?, completed_at = ?, last_clean_date = ?, updated_at = ? WHERE id = ?`,
    ).run(note, now, today, now, bookingId);
    cancelQueuedReminders(bookingId, 'pre_visit');
    logMessage({
      userId: job.user_id,
      bookingId,
      toPhone: job.customer_phone,
      kind: 'completion_note',
      body: `SolarCare visit ${job.reference} is complete. Your completion report with before-and-after photos is ready in My Account. Crew note: ${note}`,
    });
    logMessage({
      userId: job.user_id,
      bookingId,
      toPhone: job.customer_phone,
      kind: 'review_request',
      body: `Thank you for choosing SolarCare. Please leave a verified review for visit ${job.reference} from My Account — good or bad, it helps us improve.`,
    });
    const completed = getBookingById(bookingId)!;
    const nextBooking = scheduleNextVisit(completed);
    return { booking: completed, nextBooking };
  });
  const result = run();
  return { booking: getBookingById(result.booking.id)!, nextBooking: result.nextBooking };
}

export function addPhotoRecord(input: {
  bookingId: number;
  phase: 'before' | 'after';
  mime: string;
  data: Buffer;
  takenAt: string;
  filename: string | null;
}) {
  const db = getDb();
  const job = getBookingById(input.bookingId);
  if (!job) throw new ServiceError('NOT_FOUND', 'Job not found.', 404);
  if (!['assigned', 'in_progress'].includes(job.status)) {
    throw new ServiceError('INVALID_STATE', 'Photos can only be added before the job is completed.', 409);
  }
  const count = (db.prepare('SELECT COUNT(*) AS n FROM booking_photos WHERE booking_id = ?').get(input.bookingId) as { n: number }).n;
  if (count >= MAX_PHOTOS) throw new ServiceError('PHOTO_LIMIT', 'This job already has 6 photos — the maximum.', 400);
  const info = db
    .prepare(
      'INSERT INTO booking_photos (booking_id, phase, mime, data, taken_at, filename, is_illustration, created_at) VALUES (?,?,?,?,?,?,?,?)',
    )
    .run(input.bookingId, input.phase, input.mime, input.data, input.takenAt, input.filename, 0, new Date().toISOString());
  return { id: Number(info.lastInsertRowid), photoCount: count + 1 };
}

export function deletePhotoRecord(photoId: number) {
  const db = getDb();
  const photo = db.prepare('SELECT p.id, p.booking_id, b.status FROM booking_photos p JOIN bookings b ON b.id = p.booking_id WHERE p.id = ?').get(photoId) as
    | { id: number; booking_id: number; status: string }
    | undefined;
  if (!photo) throw new ServiceError('NOT_FOUND', 'Photo not found.', 404);
  if (photo.status === 'completed') throw new ServiceError('INVALID_STATE', 'Completed job photos are part of the report and cannot be removed.', 409);
  db.prepare('DELETE FROM booking_photos WHERE id = ?').run(photoId);
  return { bookingId: photo.booking_id };
}

export function proposeRoutes(date: string): RouteProposal[] {
  const db = getDb();
  const crews = db.prepare('SELECT * FROM crews WHERE active = 1 ORDER BY id').all() as Array<{
    id: number;
    name: string;
    member_one: string;
    member_two: string;
  }>;
  if (crews.length === 0) throw new ServiceError('NO_CREWS', 'Add a two-person crew before proposing routes.', 400);
  const jobs = db
    .prepare("SELECT * FROM bookings WHERE preferred_date = ? AND status IN ('confirmed','assigned') ORDER BY id")
    .all(date) as DbBooking[];
  if (jobs.length === 0) return [];
  const activeIds = new Set(crews.map((c) => c.id));
  const groups = new Map<number, DbBooking[]>();
  for (const c of crews) groups.set(c.id, []);
  const unassigned: DbBooking[] = [];
  for (const j of jobs) {
    if (j.assigned_crew_id && activeIds.has(j.assigned_crew_id)) groups.get(j.assigned_crew_id)!.push(j);
    else unassigned.push(j);
  }
  const rank = (area: string) => {
    const i = (AREA_IDS as readonly string[]).indexOf(area);
    return i === -1 ? AREA_IDS.length : i;
  };
  unassigned.sort((a, b) => rank(a.area) - rank(b.area) || slotStartMinutes(a.time_slot) - slotStartMinutes(b.time_slot) || a.id - b.id);
  for (const job of unassigned) {
    const jr = rank(job.area);
    let best: { crewId: number; score: number } | null = null;
    for (const c of crews) {
      const existing = groups.get(c.id)!;
      const distance = existing.length === 0 ? 20 : Math.min(...existing.map((e) => Math.abs(rank(e.area) - jr)));
      // Prefer an existing area cluster first, then the lighter route.
      const score = distance * 100 + existing.length * 10;
      if (!best || score < best.score) best = { crewId: c.id, score };
    }
    groups.get(best!.crewId)!.push(job);
  }
  const slotRank = (slot: string) => ['07:00-09:00', '09:00-11:00', '16:00-18:00'].indexOf(slot);
  const proposals: RouteProposal[] = [];
  for (const crew of crews) {
    const stops = groups.get(crew.id)!.sort((a, b) => rank(a.area) - rank(b.area) || slotRank(a.time_slot) - slotRank(b.time_slot) || a.id - b.id);
    if (stops.length === 0) continue;
    proposals.push({
      crewId: crew.id,
      crewName: crew.name,
      memberOne: crew.member_one,
      memberTwo: crew.member_two,
      stops: stops.map((j, i) => ({
        bookingId: j.id,
        reference: j.reference,
        customerName: j.customer_name,
        area: j.area,
        address: j.address,
        timeSlot: j.time_slot,
        panelCount: j.panel_count,
        package: j.package,
        wasAssigned: j.assigned_crew_id === crew.id,
        routeOrder: i + 1,
      })),
    });
  }
  return proposals;
}

export function confirmRoutes(date: string, routes: Array<{ crewId: number; bookingIds: number[] }>) {
  const db = getDb();
  const crews = db.prepare('SELECT id FROM crews WHERE active = 1').all() as Array<{ id: number }>;
  const crewIds = new Set(crews.map((c) => c.id));
  const eligible = db
    .prepare("SELECT id FROM bookings WHERE preferred_date = ? AND status IN ('confirmed','assigned')")
    .all(date) as Array<{ id: number }>;
  const eligibleIds = new Set(eligible.map((e) => e.id));
  const seen = new Set<number>();
  for (const route of routes) {
    if (!crewIds.has(route.crewId)) throw new ServiceError('INVALID_CREW', 'Choose an active crew.', 400);
    for (const id of route.bookingIds) {
      if (!eligibleIds.has(id)) throw new ServiceError('ROUTE_INVALID', 'One of the stops is no longer available for routing.', 409);
      if (seen.has(id)) throw new ServiceError('ROUTE_INVALID', 'A stop was included twice.', 400);
      seen.add(id);
    }
  }
  if (seen.size !== eligibleIds.size) {
    throw new ServiceError('ROUTE_INCOMPLETE', 'Include every confirmed or assigned job for this date.', 400);
  }
  const run = db.transaction(() => {
    const now = new Date().toISOString();
    for (const route of routes) {
      route.bookingIds.forEach((id, index) => {
        db.prepare(
          "UPDATE bookings SET assigned_crew_id = ?, route_order = ?, route_confirmed = 1, status = 'assigned', updated_at = ? WHERE id = ? AND preferred_date = ?",
        ).run(route.crewId, index + 1, now, id, date);
      });
    }
  });
  run();
  return { assigned: seen.size };
}

export function queueRenewalReminders(): { created: number; skipped: number } {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT b.* FROM bookings b
       JOIN (SELECT user_id, MAX(id) AS mid FROM bookings
             WHERE user_id IS NOT NULL AND status != 'cancelled' AND package IN ('monthly','quarterly','annual')
             GROUP BY user_id) latest ON latest.mid = b.id`,
    )
    .all() as DbBooking[];
  let created = 0;
  let skipped = 0;
  for (const b of rows) {
    const existing = db
      .prepare("SELECT 1 FROM reminders WHERE booking_id = ? AND type = 'renewal' AND status IN ('queued','sent')")
      .get(b.id);
    if (existing) {
      skipped++;
      continue;
    }
    const renewalDate = addYears(pkDateOf(b.created_at), 1);
    const due = pkIso(addDays(renewalDate, -14), '10:00:00');
    const body = `Renewal nudge: your ${packageLabel(b.package)} plan is due for renewal on ${renewalDate}. Reply to keep your visits scheduled.`;
    db.prepare("INSERT INTO reminders (booking_id, user_id, type, due_at, channel, body, status, created_at) VALUES (?,?,?,?,?,?,?,?)").run(
      b.id,
      b.user_id,
      'renewal',
      due,
      'whatsapp',
      body,
      'queued',
      new Date().toISOString(),
    );
    created++;
  }
  return { created, skipped };
}

export function sendReminderRecord(reminderId: number): DbReminder {
  const db = getDb();
  const reminder = db.prepare('SELECT * FROM reminders WHERE id = ?').get(reminderId) as DbReminder | undefined;
  if (!reminder) throw new ServiceError('NOT_FOUND', 'Reminder not found.', 404);
  if (reminder.status !== 'queued') throw new ServiceError('INVALID_STATE', 'This reminder is not queued.', 409);
  const booking = reminder.booking_id ? getBookingById(reminder.booking_id) : undefined;
  const now = new Date().toISOString();
  const run = db.transaction(() => {
    db.prepare("UPDATE reminders SET status = 'sent', sent_at = ? WHERE id = ?").run(now, reminderId);
    logMessage({
      userId: reminder.user_id,
      bookingId: reminder.booking_id,
      toPhone: booking?.customer_phone ?? 'unknown',
      kind: reminder.type,
      body: reminder.body,
    });
  });
  run();
  return db.prepare('SELECT * FROM reminders WHERE id = ?').get(reminderId) as DbReminder;
}

// ---------------------------------------------------------------------------
// Account & admin read models
// ---------------------------------------------------------------------------

export type PhotoMeta = {
  id: number;
  booking_id: number;
  phase: 'before' | 'after';
  taken_at: string;
  filename: string | null;
  is_illustration: number;
};

export type AccountBooking = BookingWithMeta & {
  photos: PhotoMeta[];
  review: { id: number; rating: number; body: string; display_name: string; created_at: string } | null;
};

export function getAccountData(user: DbUser) {
  const db = getDb();
  const today = todayPk();
  const rawBookings = db
    .prepare('SELECT * FROM bookings WHERE user_id = ? OR (user_id IS NULL AND customer_phone = ?) ORDER BY preferred_date DESC, id DESC')
    .all(user.id, user.phone) as BookingWithMeta[];
  const photoStmt = db.prepare(
    'SELECT id, booking_id, phase, taken_at, filename, is_illustration FROM booking_photos WHERE booking_id = ? ORDER BY taken_at ASC, id ASC',
  );
  const reviewStmt = db.prepare('SELECT id, rating, body, display_name, created_at FROM reviews WHERE booking_id = ?');
  const crewStmt = db.prepare('SELECT name, member_one, member_two FROM crews WHERE id = ?');
  const bookings: AccountBooking[] = rawBookings.map((b) => {
    const photos = photoStmt.all(b.id) as PhotoMeta[];
    const review = (reviewStmt.get(b.id) as AccountBooking['review']) ?? null;
    const crew = b.assigned_crew_id ? (crewStmt.get(b.assigned_crew_id) as { name: string; member_one: string; member_two: string } | undefined) : undefined;
    return { ...b, photos, review, crew_name: crew?.name ?? null, crew_member_one: crew?.member_one ?? null, crew_member_two: crew?.member_two ?? null };
  });

  const upcoming = bookings
    .filter((b) => (ACTIVE_STATUSES as string[]).includes(b.status))
    .sort((a, b) => a.preferred_date.localeCompare(b.preferred_date) || a.time_slot.localeCompare(b.time_slot));
  const past = bookings
    .filter((b) => b.status === 'completed' || b.status === 'cancelled')
    .sort((a, b) => (b.completed_at || b.preferred_date).localeCompare(a.completed_at || a.preferred_date));

  const lastCompleted = bookings
    .filter((b) => b.status === 'completed')
    .sort((a, b) => (b.completed_at || '').localeCompare(a.completed_at || ''))[0];
  let recommendation: (ReturnType<typeof recommendedNextClean> & { sourcePackage: string; sourceBookingId: number }) | null = null;
  if (lastCompleted) {
    const lastDate = lastCompleted.last_clean_date || pkDateOf(lastCompleted.completed_at || lastCompleted.preferred_date);
    const dust = (db
      .prepare('SELECT COUNT(*) AS n FROM dust_events WHERE event_date > ? AND event_date <= ?')
      .get(lastDate, today) as { n: number }).n;
    recommendation = { ...recommendedNextClean(lastDate, today, dust), sourcePackage: lastCompleted.package, sourceBookingId: lastCompleted.id };
  }

  const renewalBooking = bookings
    .filter((b) => (ACTIVE_STATUSES as string[]).includes(b.status) && PACKAGES[b.package as PackageId]?.recurringPlan)
    .sort((a, b) => b.id - a.id)[0];
  const renewal = renewalBooking
    ? {
        bookingId: renewalBooking.id,
        packageId: renewalBooking.package,
        renewalDate: addYears(pkDateOf(renewalBooking.created_at), 1),
        daysUntil: daysBetween(today, addYears(pkDateOf(renewalBooking.created_at), 1)),
      }
    : null;

  const addresses = db.prepare('SELECT * FROM saved_addresses WHERE user_id = ? ORDER BY id DESC').all(user.id) as Array<{
    id: number;
    label: string;
    area: string;
    address: string;
    roof_type: string;
    panel_count: number;
    created_at: string;
  }>;

  return { today, upcoming, past, recommendation, renewal, addresses };
}

export function getReviews() {
  const db = getDb();
  return db
    .prepare(
      `SELECT r.id, r.rating, r.body, r.display_name, r.created_at, b.reference, b.package, b.area, b.preferred_date, b.is_demo
       FROM reviews r JOIN bookings b ON b.id = r.booking_id
       ORDER BY r.created_at DESC`,
    )
    .all() as Array<{
    id: number;
    rating: number;
    body: string;
    display_name: string;
    created_at: string;
    reference: string;
    package: string;
    area: string;
    preferred_date: string;
    is_demo: number;
  }>;
}

export function getAdminData() {
  const db = getDb();
  const today = todayPk();
  const jobs = db
    .prepare(
      `SELECT b.*, c.name AS crew_name, c.member_one AS crew_member_one, c.member_two AS crew_member_two,
        (SELECT COUNT(*) FROM booking_photos p WHERE p.booking_id = b.id) AS photo_count,
        (SELECT COUNT(*) FROM booking_photos p WHERE p.booking_id = b.id AND p.phase = 'before') AS before_count,
        (SELECT COUNT(*) FROM booking_photos p WHERE p.booking_id = b.id AND p.phase = 'after') AS after_count,
        (SELECT COUNT(*) FROM reviews r WHERE r.booking_id = b.id) AS has_review
       FROM bookings b LEFT JOIN crews c ON c.id = b.assigned_crew_id
       ORDER BY b.preferred_date DESC, b.id DESC`,
    )
    .all() as BookingWithMeta[];
  const crews = db.prepare('SELECT * FROM crews ORDER BY id').all() as Array<{
    id: number;
    name: string;
    member_one: string;
    member_two: string;
    active: number;
    created_at: string;
  }>;
  const reminders = db
    .prepare(
      `SELECT r.*, b.reference, b.customer_name, b.preferred_date, b.time_slot, b.package
       FROM reminders r LEFT JOIN bookings b ON b.id = r.booking_id
       ORDER BY CASE r.status WHEN 'queued' THEN 0 WHEN 'sent' THEN 1 ELSE 2 END, r.due_at ASC`,
    )
    .all() as Array<DbReminder & { reference: string | null; customer_name: string | null; preferred_date: string | null; time_slot: string | null; package: string | null }>;
  const messages = db
    .prepare(
      `SELECT m.*, b.reference FROM messages m LEFT JOIN bookings b ON b.id = m.booking_id ORDER BY m.id DESC LIMIT 60`,
    )
    .all() as Array<DbMessage & { reference: string | null }>;
  const customers = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.created_at,
        (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS booking_count,
        (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id AND b.status = 'completed') AS completed_count,
        (SELECT MAX(b.preferred_date) FROM bookings b WHERE b.user_id = u.id AND b.status = 'completed') AS last_completed_date
       FROM users u WHERE u.role = 'customer' ORDER BY u.created_at DESC`,
    )
    .all() as Array<{
    id: number;
    name: string;
    email: string;
    phone: string;
    created_at: string;
    booking_count: number;
    completed_count: number;
    last_completed_date: string | null;
  }>;
  const contracts = db.prepare('SELECT * FROM contract_enquiries ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const demos = db.prepare('SELECT * FROM demo_requests ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const waitlist = db.prepare('SELECT * FROM waitlist ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const contactMessages = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const dustEvents = db.prepare('SELECT * FROM dust_events ORDER BY event_date DESC, id DESC').all() as Array<{
    id: number;
    event_date: string;
    title: string;
    note: string;
    created_at: string;
  }>;

  const visitsPerCrew = crews.map((c) => ({
    crewId: c.id,
    crewName: c.name,
    members: `${c.member_one} + ${c.member_two}`,
    visits: (db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE assigned_crew_id = ? AND status = 'completed'").get(c.id) as { n: number }).n,
  }));
  const unassignedCompleted = (db
    .prepare("SELECT COUNT(*) AS n FROM bookings WHERE assigned_crew_id IS NULL AND status = 'completed'")
    .get() as { n: number }).n;

  const revenueByPackage = db
    .prepare(
      `SELECT package, COUNT(*) AS jobs, COALESCE(SUM(estimated_price), 0) AS estimated_revenue,
        SUM(CASE WHEN is_demo = 1 THEN 1 ELSE 0 END) AS demo_jobs
       FROM bookings WHERE status = 'completed' GROUP BY package ORDER BY estimated_revenue DESC`,
    )
    .all() as Array<{ package: string; jobs: number; estimated_revenue: number; demo_jobs: number }>;

  const statusCounts = db.prepare('SELECT status, COUNT(*) AS n FROM bookings GROUP BY status').all() as Array<{ status: StatusId; n: number }>;
  const counts: Record<string, number> = { new: 0, confirmed: 0, assigned: 0, in_progress: 0, completed: 0, cancelled: 0 };
  for (const s of statusCounts) counts[s.status] = s.n;

  const scheduledRenewals = (db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE auto_generated = 1').get() as { n: number }).n;
  const activeRecurringPlans = (db
    .prepare(
      "SELECT COUNT(DISTINCT COALESCE(user_id, customer_phone)) AS n FROM bookings WHERE status NOT IN ('cancelled','completed') AND package IN ('monthly','quarterly','annual')",
    )
    .get() as { n: number }).n;

  return {
    today,
    jobs,
    crews,
    reminders,
    messages,
    customers,
    enquiries: { contracts, demos, waitlist, contact: contactMessages },
    dustEvents,
    stats: {
      visitsPerCrew,
      unassignedCompleted,
      revenueByPackage,
      scheduledRenewals,
      activeRecurringPlans,
      counts,
      totalJobs: jobs.length,
    },
  };
}

export type AdminData = ReturnType<typeof getAdminData>;
export type AccountData = ReturnType<typeof getAccountData>;

export type RouteStop = {
  bookingId: number;
  reference: string;
  customerName: string;
  area: string;
  address: string;
  timeSlot: string;
  panelCount: number;
  package: string;
  wasAssigned: boolean;
  routeOrder: number;
};
export type RouteProposal = {
  crewId: number;
  crewName: string;
  memberOne: string;
  memberTwo: string;
  stops: RouteStop[];
};

// Keep DbPhoto referenced for downstream type imports without pulling BLOBs into read models.
export type { DbPhoto };
