export const PK_TZ = 'Asia/Karachi';

/** YYYY-MM-DD for "today" in Pakistan Standard Time. */
export function todayPk(): string {
  return pkDateOf(new Date());
}

/** YYYY-MM-DD of a timestamp in Pakistan Standard Time. */
export function pkDateOf(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PK_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function isDateStr(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Date-only arithmetic in UTC so DST never shifts a day. */
export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return toDateStr(new Date(Date.UTC(y, m - 1, d + days)));
}

export function addYears(dateStr: string, years: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return toDateStr(new Date(Date.UTC(y + years, m - 1, d)));
}

function toDateStr(dt: Date): string {
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

/** Whole days from date a to date b (b - a). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/** Date list starting at `from`, length `days`. */
export function dateRange(from: string, days: number): string[] {
  return Array.from({ length: days }, (_, i) => addDays(from, i));
}

/** UTC ISO timestamp for 10:00 PKT on the day before the visit. */
export function preVisitReminderDue(dateStr: string): string {
  return new Date(`${addDays(dateStr, -1)}T10:00:00+05:00`).toISOString();
}

/** UTC ISO timestamp for a PKT date + time. */
export function pkIso(dateStr: string, time = '10:00:00'): string {
  return new Date(`${dateStr}T${time}+05:00`).toISOString();
}

/** Small, shared locale-aware formatting helpers used by both server and client components. */
export type FmtLang = 'en' | 'ur';

export function formatDate(dateStr: string, lang: FmtLang): string {
  if (!isDateStr(dateStr)) return dateStr;
  const dt = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatDateShort(dateStr: string, lang: FmtLang): string {
  if (!isDateStr(dateStr)) return dateStr;
  const dt = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  }).format(dt);
}

export function weekdayShort(dateStr: string, lang: FmtLang): string {
  const dt = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat(lang === 'ur' ? 'ur-PK' : 'en-GB', { timeZone: 'UTC', weekday: 'short' }).format(dt);
}

export function formatDateTime(iso: string | null | undefined, lang: FmtLang): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    timeZone: PK_TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(dt);
}

export function formatTime(iso: string | null | undefined, lang: FmtLang): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    timeZone: PK_TZ,
    hour: 'numeric',
    minute: '2-digit',
  }).format(dt);
}

/**Minutes since midnight for a slot like 09:00-11:00. */
export function slotStartMinutes(slot: string): number {
  const [h, m] = slot.split('-')[0].split(':').map(Number);
  return h * 60 + m;
}

export function minutesSinceMidnightPk(): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: PK_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get('hour') * 60 + get('minute');
}

export type SeasonId = 'dry' | 'monsoon' | 'winter';

export function seasonForDate(dateStr: string): SeasonId {
  const month = Number(dateStr.slice(5, 7));
  if (month >= 7 && month <= 8) return 'monsoon';
  if (month === 12 || month <= 2) return 'winter';
  return 'dry';
}

export const SEASON_BASE_DAYS: Record<SeasonId, number> = { dry: 30, monsoon: 45, winter: 60 };
export const DUST_EVENT_ADJUSTMENT_DAYS = 7;
export const MIN_RECOMMENDATION_GAP_DAYS = 14;

/**
 * Soiling-based planning recommendation. It stays deliberately simple and transparent:
 * a seasonal base interval, pulled forward 7 days per dust event logged since the last
 * clean, with at least 14 days between cleans. Guidance, not a guarantee.
 */
export function recommendedNextClean(lastCleanDate: string, today = todayPk(), dustEvents = 0) {
  const season = seasonForDate(today);
  const base = SEASON_BASE_DAYS[season];
  const interval = Math.max(MIN_RECOMMENDATION_GAP_DAYS, base - dustEvents * DUST_EVENT_ADJUSTMENT_DAYS);
  const rawNext = addDays(lastCleanDate, interval);
  const daysSince = Math.max(0, daysBetween(lastCleanDate, today));
  const overdue = rawNext < today;
  const nextDate = overdue ? today : rawNext;
  return {
    lastCleanDate,
    today,
    daysSince,
    season,
    baseIntervalDays: base,
    dustEvents,
    adjustmentDays: dustEvents * DUST_EVENT_ADJUSTMENT_DAYS,
    intervalDays: interval,
    rawNextDate: rawNext,
    nextDate,
    overdue,
    daysUntilNext: daysBetween(today, nextDate),
  };
}

export type RecommendedClean = ReturnType<typeof recommendedNextClean>;