'use client';

import { useState } from 'react';
import { Route } from 'lucide-react';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import type { RouteGroup } from '@/components/admin/types';

export function RoutePlanner({ today, onChanged }: { today: string; onChanged: () => Promise<void> | void }) {
  const { c } = useI18n();
  const a = c.adminPage.route;
  const [date, setDate] = useState(today);
  const [routes, setRoutes] = useState<RouteGroup[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const call = async (action: 'propose' | 'confirm') => {
    if (!date) return;
    setBusy(true);
    setError(null);
    setDone(null);
    const payload: Record<string, unknown> = { action, date };
    if (action === 'confirm' && routes) {
      payload.routes = routes.map((r) => ({ crewId: r.crewId, bookingIds: r.stops.map((s) => s.bookingId) }));
    }
    const result = await apiFetch<{ routes: RouteGroup[] }>('/api/admin/routes', { method: 'POST', body: JSON.stringify(payload) });
    setBusy(false);
    if (!result.ok) {
      setError(result.error || c.errors.GENERIC);
      return;
    }
    if (action === 'propose') {
      setRoutes(result.data.routes);
    } else {
      setDone(a.confirmed.replace('{date}', date));
      setRoutes(null);
      await onChanged();
    }
  };

  const totalStops = routes?.reduce((sum, r) => sum + r.stops.length, 0) ?? 0;

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="route-heading">
      <h2 className="flex items-center gap-2 text-lg" id="route-heading">
        <Route aria-hidden="true" className="h-5 w-5 text-forest-600" />
        {a.title}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-ink/65">{a.lead}</p>
      {error ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{error}</p>
      ) : null}
      {done ? (
        <p className="mt-3 rounded-xl border border-mint-300 bg-mint-50 px-3 py-2 text-sm font-semibold text-forest-800" role="status">{done}</p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div>
          <label className="field-label" htmlFor="route-date">{a.date}</label>
          <input id="route-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button className="btn-outline btn-sm" type="button" disabled={busy || !date} onClick={() => call('propose')}>
          {busy ? a.proposing : a.propose}
        </button>
        {routes && totalStops > 0 ? (
          <button className="btn-primary btn-sm" type="button" disabled={busy} onClick={() => call('confirm')}>
            {busy ? a.confirming : a.confirm}
          </button>
        ) : null}
      </div>

      {routes ? (
        totalStops === 0 ? (
          <p className="mt-3 rounded-xl bg-mist px-3 py-4 text-center text-sm text-ink/60">{a.empty}</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {routes.map((route) => (
              <div key={route.crewId} className="rounded-xl border border-forest-950/10 p-3">
                <p className="text-sm font-semibold text-forest-950">
                  {route.crewName} · {route.memberOne} + {route.memberTwo}
                </p>
                <p className="text-xs text-ink/55">{route.stops.length} {a.stops}</p>
                <ol className="mt-2 grid gap-1.5">
                  {route.stops.map((stop) => (
                    <li key={stop.bookingId} className="rounded-lg bg-mist px-2.5 py-1.5 text-xs text-ink/75">
                      <span className="font-semibold text-forest-950">{stop.routeOrder}. {(c.labels.areas as Record<string, string>)[stop.area]}</span>
                      {' · '}
                      <span className="bdi-ltr">{stop.timeSlot}</span>
                      {' · '}
                      <span className="bdi-ltr">{stop.reference}</span>
                      {' · '}{stop.panelCount} {c.common.panels}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )
      ) : null}
      <p className="mt-3 text-xs text-ink/50">{a.hint}</p>
    </section>
  );
}
