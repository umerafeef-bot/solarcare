'use client';

import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { BOOKING_WINDOW_DAYS, SLOT_IDS, type SlotId } from '@/lib/constants';
import { addDays, todayPk } from '@/lib/dates';

export type AvailabilityDay = { date: string; closed: boolean; slots: { slot: SlotId; available: boolean }[] };

export function useAvailability(excludeId?: number) {
  const [days, setDays] = useState<AvailabilityDay[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    const url = `/api/availability?days=${BOOKING_WINDOW_DAYS}${excludeId ? `&exclude=${excludeId}` : ''}`;
    const result = await apiFetch<{ availability: AvailabilityDay[] }>(url, { cache: 'no-store' });
    if (result.ok) setDays(result.data.availability);
    else setFailed(true);
    setLoading(false);
  }, [excludeId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { days, loading, failed, reload: load };
}

export function formatDayLabel(date: string, locale: string): string {
  const value = new Date(`${date}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(value);
}

export function formatLongDate(date: string, locale: string): string {
  const value = new Date(`${date}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(value);
}

export function SlotPicker({
  value,
  onChange,
  excludeId,
}: {
  value: { date: string; slot: SlotId | '' };
  onChange: (next: { date: string; slot: SlotId | '' }) => void;
  excludeId?: number;
}) {
  const { c, locale } = useI18n();
  const copy = c.bookPage.slots;
  const { days, loading, failed, reload } = useAvailability(excludeId);
  const chosen = days?.find((d) => d.date === value.date);

  if (loading) {
    return <p className="rounded-xl border border-forest-950/10 bg-mist px-4 py-3 text-sm text-ink/65">{copy.loading}</p>;
  }
  if (failed || !days) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3" role="alert">
        <p className="text-sm text-red-800">{copy.loadError}</p>
        <button className="btn-outline btn-sm mt-2" type="button" onClick={reload}>
          {copy.retry}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="field-label !mb-0">{copy.chooseDate}</p>
          <button className="text-xs font-semibold text-forest-800 underline decoration-mint-400 underline-offset-4" type="button" onClick={reload}>
            {copy.refresh}
          </button>
        </div>
        <div className="mt-2 -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scroll-x" role="group" aria-label={copy.chooseDate}>
          {days.map((day) => {
            const open = day.slots.filter((s) => s.available).length;
            const active = value.date === day.date;
            const disabled = day.closed || open === 0;
            return (
              <button
                key={day.date}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onChange({ date: day.date, slot: '' })}
                className={`min-h-[64px] w-[86px] shrink-0 rounded-2xl border px-2 py-2 text-center text-xs font-semibold transition ${
                  active
                    ? 'border-forest bg-forest text-white'
                    : disabled
                      ? 'border-forest-950/10 bg-mist text-ink/35'
                      : 'border-forest-950/10 bg-white text-forest-950 hover:border-forest-400 hover:bg-forest-50'
                }`}
              >
                <span className="block text-[13px] leading-tight">{formatDayLabel(day.date, locale)}</span>
                <span className="mt-0.5 block text-[11px] font-normal opacity-80">
                  {day.closed ? copy.closed : open === 0 ? copy.fullyBooked : copy.availableCount.replace('{n}', String(open))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="field-label !mb-0">
          {value.date ? copy.chooseTime.replace('{date}', formatDayLabel(value.date, locale)) : copy.noDate}
        </p>
        {value.date && chosen ? (
          chosen.slots.every((s) => !s.available) ? (
            <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{copy.noTimes}</p>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={copy.chooseDate}>
              {SLOT_IDS.map((slot) => {
                const option = chosen.slots.find((s) => s.slot === slot);
                const disabled = !option?.available;
                const active = value.slot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={disabled}
                    onClick={() => onChange({ date: value.date, slot })}
                    className={`min-h-[48px] rounded-xl border px-3 text-sm font-semibold transition ${
                      active
                        ? 'border-forest bg-forest text-white'
                        : disabled
                          ? 'border-forest-950/10 bg-mist text-ink/35'
                          : 'border-forest-950/10 bg-white text-forest-950 hover:border-forest-400 hover:bg-forest-50'
                    }`}
                  >
                    <span className="bdi-ltr">{slot}</span>
                  </button>
                );
              })}
            </div>
          )
        ) : null}
      </div>
      <p className="text-xs text-ink/55">
        {c.bookPage.fields.dateHint} ({formatDayLabel(addDays(todayPk(), 1), locale)} – {formatDayLabel(addDays(todayPk(), BOOKING_WINDOW_DAYS), locale)})
      </p>
    </div>
  );
}
