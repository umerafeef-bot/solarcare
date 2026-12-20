import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { addDays, pkIso, preVisitReminderDue, todayPk } from './dates';
import { demoPhotoSvg } from './demo-art';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  area TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  roof_type TEXT NOT NULL,
  panel_count INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  member_one TEXT NOT NULL,
  member_two TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  area TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  roof_type TEXT NOT NULL,
  panel_count INTEGER NOT NULL,
  package TEXT NOT NULL,
  preferred_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','assigned','in_progress','completed','cancelled')),
  estimated_price INTEGER,
  is_quote INTEGER NOT NULL DEFAULT 0,
  assigned_crew_id INTEGER REFERENCES crews(id) ON DELETE SET NULL,
  route_order INTEGER,
  route_confirmed INTEGER NOT NULL DEFAULT 0,
  crew_note TEXT NOT NULL DEFAULT '',
  completed_at TEXT,
  last_clean_date TEXT,
  auto_generated INTEGER NOT NULL DEFAULT 0,
  series_id INTEGER,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_active_slot
  ON bookings(preferred_date, time_slot)
  WHERE status IN ('new','confirmed','assigned','in_progress');

CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(preferred_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

CREATE TABLE IF NOT EXISTS booking_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  phase TEXT NOT NULL CHECK (phase IN ('before','after')),
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  taken_at TEXT NOT NULL,
  filename TEXT,
  is_illustration INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_photos_booking ON booking_photos(booking_id);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
  to_phone TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  kind TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'simulated',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('pre_visit','renewal')),
  due_at TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','cancelled')),
  sent_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reminders_status ON reminders(status);

CREATE TABLE IF NOT EXISTS contract_enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  organisation TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  array_size INTEGER,
  schedule TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS demo_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  area TEXT NOT NULL,
  preferred_date TEXT,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS waitlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(phone, city)
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dust_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_date TEXT NOT NULL,
  title TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
`;

function resolveDataDir(): string {
  const dir = process.env.DATA_DIR || './data';
  return path.isAbsolute(dir) ? dir : path.resolve(process.cwd(), dir);
}

function seed(db: Database.Database) {
  const now = new Date().toISOString();
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@solarcare.pk').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'SolarCare@2026!';
  const adminName = process.env.ADMIN_NAME || 'SolarCare Admin';

  const adminExists = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!adminExists) {
    db.prepare('INSERT INTO users (name, email, phone, password_hash, role, created_at) VALUES (?,?,?,?,?,?)').run(
      adminName,
      adminEmail,
      '03341403786',
      bcrypt.hashSync(adminPassword, 10),
      'admin',
      now,
    );
  }

  // The demo account and its clearly-labelled sample records are for evaluation.
  // Set SEED_DEMO=false before a real launch to start with only the admin user.
  if (process.env.SEED_DEMO === 'false') return;
  const demoEmail = 'demo@solarcare.pk';
  let demo = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail) as { id: number } | undefined;
  if (!demo) {
    const info = db
      .prepare('INSERT INTO users (name, email, phone, password_hash, role, created_at) VALUES (?,?,?,?,?,?)')
      .run('Demo Customer', demoEmail, '03000000000', bcrypt.hashSync('Demo@1234', 10), 'customer', now);
    demo = { id: Number(info.lastInsertRowid) };
  }

  const crewCount = (db.prepare('SELECT COUNT(*) AS n FROM crews').get() as { n: number }).n;
  if (crewCount === 0) {
    const addCrew = db.prepare('INSERT INTO crews (name, member_one, member_two, active, created_at) VALUES (?,?,?,?,?)');
    addCrew.run('Crew 1', 'Trained cleaner 1A (placeholder)', 'Trained cleaner 1B (placeholder)', 1, now);
    addCrew.run('Crew 2', 'Trained cleaner 2A (placeholder)', 'Trained cleaner 2B (placeholder)', 1, now);
  }

  // Only stage sample records into a blank database; never touch an existing install with real accounts.
  const bookingCount = (db.prepare('SELECT COUNT(*) AS n FROM bookings').get() as { n: number }).n;
  if (bookingCount > 0) return;
  const realAccounts = (db.prepare("SELECT COUNT(*) AS n FROM users WHERE email != ?").get(demoEmail) as { n: number }).n;
  if (realAccounts > 0) return;
  const crew = db.prepare('SELECT id FROM crews ORDER BY id LIMIT 1').get() as { id: number } | undefined;
  if (!crew) return;

  const today = todayPk();
  const lastCleanDate = addDays(today, -34);
  const completedAt = pkIso(lastCleanDate, '08:58:00');
  const upcomingDate = addDays(today, 8);

  const insertBooking = db.prepare(`
    INSERT INTO bookings
      (reference, user_id, customer_name, customer_phone, area, address, roof_type, panel_count, package,
       preferred_date, time_slot, payment_method, notes, status, estimated_price, is_quote,
       assigned_crew_id, route_order, route_confirmed, crew_note, completed_at, last_clean_date,
       auto_generated, series_id, is_demo, created_at, updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `);

  const completedInfo = insertBooking.run(
    'SC-DEMO-1001',
    demo.id,
    'Demo Customer',
    '03000000000',
    'satellite_town',
    'Demo record — sample address, Satellite Town',
    'flat_concrete',
    12,
    'quarterly',
    lastCleanDate,
    '07:00-09:00',
    'cash',
    'Seeded demo record for evaluation.',
    'completed',
    2200,
    0,
    crew.id,
    1,
    1,
    'Demo record: cleaned with soft microfibre and deionised water. Mounting, cabling and connectors checked visually. No faults reported.',
    completedAt,
    lastCleanDate,
    0,
    null,
    1,
    pkIso(addDays(today, -40), '10:00:00'),
    completedAt,
  );
  const completedId = Number(completedInfo.lastInsertRowid);

  insertBooking.run(
    'SC-DEMO-1002',
    demo.id,
    'Demo Customer',
    '03000000000',
    'satellite_town',
    'Demo record — sample address, Satellite Town',
    'flat_concrete',
    12,
    'quarterly',
    upcomingDate,
    '09:00-11:00',
    'cash',
    'Seeded demo record for evaluation. Auto-scheduled next quarterly visit.',
    'assigned',
    2200,
    0,
    crew.id,
    1,
    0,
    '',
    null,
    null,
    1,
    completedId,
    1,
    now,
    now,
  );
  const upcomingId = Number(
    (db.prepare("SELECT id FROM bookings WHERE reference = 'SC-DEMO-1002'").get() as { id: number }).id,
  );

  const insertPhoto = db.prepare(
    'INSERT INTO booking_photos (booking_id, phase, mime, data, taken_at, filename, is_illustration, created_at) VALUES (?,?,?,?,?,?,?,?)',
  );
  const beforeStamp = 'Demo · ' + lastCleanDate + ' 08:15 PKT';
  const afterStamp = 'Demo · ' + lastCleanDate + ' 08:55 PKT';
  insertPhoto.run(
    completedId,
    'before',
    'image/svg+xml',
    demoPhotoSvg('before', beforeStamp + ' · Demo illustration — not a customer photograph.'),
    pkIso(lastCleanDate, '08:15:00'),
    'demo-before.svg',
    1,
    now,
  );
  insertPhoto.run(
    completedId,
    'after',
    'image/svg+xml',
    demoPhotoSvg('after', afterStamp + ' · Demo illustration — not a customer photograph.'),
    pkIso(lastCleanDate, '08:55:00'),
    'demo-after.svg',
    1,
    now,
  );

  const insertReminder = db.prepare(
    'INSERT INTO reminders (booking_id, user_id, type, due_at, channel, body, status, created_at) VALUES (?,?,?,?,?,?,?,?)',
  );
  insertReminder.run(
    upcomingId,
    demo.id,
    'pre_visit',
    preVisitReminderDue(upcomingDate),
    'whatsapp',
    `Reminder: your Quarterly SolarCare visit is on ${upcomingDate} at 09:00–11:00. Reply if you need to reschedule. (Demo record)`,
    'queued',
    now,
  );
  insertReminder.run(
    upcomingId,
    demo.id,
    'renewal',
    pkIso(addDays(today, 7), '10:00:00'),
    'whatsapp',
    'Renewal nudge: your Quarterly plan is due for its annual renewal check-in. Reply to keep your scheduled visits. (Demo record)',
    'queued',
    now,
  );
}

declare global {
  // eslint-disable-next-line no-var
  var __solarcareDb: Database.Database | undefined;
}

export function getDb(): Database.Database {
  if (globalThis.__solarcareDb) return globalThis.__solarcareDb;
  const dir = resolveDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, 'solarcare.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.exec(SCHEMA);
  seed(db);
  globalThis.__solarcareDb = db;
  return db;
}

export type DbBooking = {
  id: number;
  reference: string;
  user_id: number | null;
  customer_name: string;
  customer_phone: string;
  area: string;
  address: string;
  roof_type: string;
  panel_count: number;
  package: string;
  preferred_date: string;
  time_slot: string;
  payment_method: string;
  notes: string;
  status: string;
  estimated_price: number | null;
  is_quote: number;
  assigned_crew_id: number | null;
  route_order: number | null;
  route_confirmed: number;
  crew_note: string;
  completed_at: string | null;
  last_clean_date: string | null;
  auto_generated: number;
  series_id: number | null;
  is_demo: number;
  created_at: string;
  updated_at: string;
};

export type DbUser = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  created_at: string;
};

export type DbPhoto = {
  id: number;
  booking_id: number;
  phase: 'before' | 'after';
  mime: string;
  data: Buffer;
  taken_at: string;
  filename: string | null;
  is_illustration: number;
  created_at: string;
};

export type DbReminder = {
  id: number;
  booking_id: number | null;
  user_id: number | null;
  type: 'pre_visit' | 'renewal';
  due_at: string;
  channel: string;
  body: string;
  status: 'queued' | 'sent' | 'cancelled';
  sent_at: string | null;
  created_at: string;
};

export type DbMessage = {
  id: number;
  user_id: number | null;
  booking_id: number | null;
  to_phone: string;
  channel: string;
  kind: string;
  body: string;
  status: string;
  created_at: string;
};
