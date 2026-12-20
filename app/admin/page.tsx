'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  BellRing,
  ClipboardList,
  Download,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Route,
  Users,
  Wind,
} from 'lucide-react';
import { JobCard } from '@/components/admin/JobCard';
import { RoutePlanner } from '@/components/admin/RoutePlanner';
import { Logo } from '@/components/site/Logo';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiFetch } from '@/lib/api';
import { formatPKR } from '@/lib/pricing';
import type { AdminData } from '@/components/admin/types';

const STATUS_FILTERS = ['all', 'new', 'confirmed', 'assigned', 'in_progress', 'completed', 'cancelled'] as const;
const EXPORTS = ['jobs', 'customers', 'reminders', 'messages', 'enquiries', 'reviews'] as const;

export default function AdminPage() {
  const { c, locale } = useI18n();
  const a = c.adminPage;
  const { user, ready, signOut } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [dust, setDust] = useState({ eventDate: '', title: '', note: '' });

  const load = useCallback(async () => {
    const result = await apiFetch<AdminData>('/api/admin/data', { cache: 'no-store' });
    if (result.ok) {
      setData(result.data);
      setError(null);
    } else {
      setError(result.code === 'AUTH_REQUIRED' ? c.errors.AUTH_REQUIRED : result.error || c.errors.GENERIC);
    }
  }, [c.errors.AUTH_REQUIRED, c.errors.GENERIC]);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'admin') {
      router.replace('/account');
      return;
    }
    void load();
  }, [ready, user, load, router]);

  const reminderAction = async (action: 'scan' | 'send', id?: number) => {
    setBusyAction(`${action}-${id ?? ''}`);
    const result = await apiFetch('/api/admin/reminders', { method: 'POST', body: JSON.stringify({ action, id }) });
    setBusyAction(null);
    if (!result.ok) setError(result.error || c.errors.GENERIC);
    await load();
  };

  const addDust = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusyAction('dust');
    const result = await apiFetch('/api/admin/dust-events', {
      method: 'POST',
      body: JSON.stringify({ eventDate: dust.eventDate || data?.today, title: dust.title.trim(), note: dust.note.trim() }),
    });
    setBusyAction(null);
    if (!result.ok) setError(result.error || c.errors.GENERIC);
    setDust({ eventDate: '', title: '', note: '' });
    await load();
  };

  if (!ready) return <p className="container-x py-24 text-center text-ink/60">{c.common.loading}</p>;
  if (!user || user.role !== 'admin') return null;

  const jobs = data?.jobs ?? [];
  const visible = filter === 'all' ? jobs : jobs.filter((job) => job.status === filter);
  const side = a.side;
  const sideLink =
    'flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink/70 transition hover:bg-mist hover:text-forest-950 focus-visible:outline-forest';

  return (
    <div className="bg-mist/60">
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 lg:px-8 lg:py-8">
        <aside aria-label={side.label} className="card min-w-0 max-w-full self-start p-3 lg:sticky lg:top-24">
          <div className="hidden items-center gap-2 px-2 pb-3 pt-1 lg:flex">
            <Logo compact />
            <div className="min-w-0 leading-tight">
              <p className="font-display text-[15px] font-semibold uppercase tracking-[0.17em] text-forest-950">SolarCare</p>
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink/55">{a.eyebrow}</p>
            </div>
          </div>
          <nav className="flex max-w-full gap-1 overflow-x-auto lg:grid lg:gap-0.5" aria-label={side.label}>
            <a className={sideLink} href="#overview">
              <LayoutGrid aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.overview}
            </a>
            <a className={sideLink} href="#jobs">
              <ClipboardList aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.jobs}
            </a>
            <a className={sideLink} href="#route">
              <Route aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.route}
            </a>
            <a className={sideLink} href="#reminders">
              <BellRing aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.reminders}
            </a>
            <a className={sideLink} href="#customers">
              <Users aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.customers}
            </a>
            <a className={sideLink} href="#enquiries">
              <MessageSquare aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.enquiries}
            </a>
            <a className={sideLink} href="#stats">
              <BarChart3 aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.stats}
            </a>
            <a className={sideLink} href="#dust">
              <Wind aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.dust}
            </a>
            <a className={sideLink} href="#export">
              <Download aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.export}
            </a>
          </nav>
          <div className="mt-3 hidden border-t border-forest-950/10 px-2 pt-3 lg:block">
            <p className="truncate text-sm font-semibold text-forest-950">{user.name}</p>
            <p className="text-xs text-ink/55">{side.role}</p>
            <button
              className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-ink/70 hover:text-forest-950"
              type="button"
              onClick={async () => {
                await signOut();
                router.push('/');
              }}
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              {a.logout}
            </button>
          </div>
        </aside>

        <main className="min-w-0">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl">{a.title}</h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink/65">{a.lead}</p>
          </div>
          <button
            className="btn-outline btn-sm lg:hidden"
            type="button"
            onClick={async () => {
              await signOut();
              router.push('/');
            }}
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
            {a.logout}
          </button>
        </header>

        {error ? (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{error}</p>
        ) : null}

        {!data ? (
          <p className="py-16 text-center text-ink/60">{a.loading}</p>
        ) : (
          <div className="mt-6 grid gap-5">
            <section id="overview" className="scroll-mt-28">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label={a.stats.title}>
              {STATUS_FILTERS.filter((s) => s !== 'all').map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilter(status)}
                  aria-pressed={filter === status}
                  className={`card p-3 text-start transition ${filter === status ? 'border-forest-400 ring-2 ring-forest-200' : ''}`}
                >
                  <span className="block text-2xl font-semibold tabular-nums text-forest-950">{data.stats.counts[status] ?? 0}</span>
                  <span className="block text-xs text-ink/60">{(a.filters as Record<string, string>)[status]}</span>
                </button>
              ))}
            </div>
            </section>

            <div id="route" className="scroll-mt-28">
              <RoutePlanner today={data.today} onChanged={load} />
            </div>

            <section aria-labelledby="jobs-heading" id="jobs" className="scroll-mt-28">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg" id="jobs-heading">{a.filters.label}</h2>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={a.filters.label}>
                  {STATUS_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setFilter(status)}
                      aria-pressed={filter === status}
                      className={`min-h-[36px] rounded-full px-3 text-xs font-semibold ${
                        filter === status ? 'bg-forest text-white' : 'border border-forest-200 bg-white text-forest'
                      }`}
                    >
                      {(a.filters as Record<string, string>)[status]}
                    </button>
                  ))}
                </div>
              </div>
              <ul className="mt-3 grid gap-3">
                {visible.map((job) => (
                  <JobCard key={job.id} job={job} crews={data.crews} onChanged={load} />
                ))}
              </ul>
              {visible.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-forest-950/10 bg-white px-4 py-6 text-center text-sm text-ink/60">{a.filters.all}</p>
              ) : null}
            </section>

            <div id="reminders" className="grid scroll-mt-28 gap-5 lg:grid-cols-2">
              <section className="card p-4 sm:p-5" aria-labelledby="reminders-heading">
                <h2 className="text-lg" id="reminders-heading">{a.reminders.title}</h2>
                <p className="mt-1 text-sm text-ink/65">{a.reminders.lead}</p>
                <button
                  className="btn-outline btn-sm mt-3"
                  type="button"
                  disabled={busyAction === 'scan-'}
                  onClick={() => reminderAction('scan')}
                >
                  {a.reminders.scan}
                </button>
                <ul className="mt-3 grid gap-2">
                  {data.reminders.slice(0, 8).map((reminder) => (
                    <li key={reminder.id} className="rounded-xl border border-forest-950/10 p-3 text-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                            {reminder.type === 'renewal' ? a.reminders.kindRenewal : a.reminders.kindPre} · {reminder.status === 'sent' ? a.reminders.sentStatus : a.reminders.queued}
                          </p>
                          <p className="mt-0.5 text-ink/75">{reminder.body}</p>
                          <p className="mt-1 text-xs text-ink/50">
                            {reminder.customer_name ?? '—'} · <span className="bdi-ltr">{reminder.due_at.slice(0, 10)}</span>
                          </p>
                        </div>
                        {reminder.status === 'queued' ? (
                          <button
                            className="btn-outline btn-sm"
                            type="button"
                            disabled={busyAction === `send-${reminder.id}`}
                            onClick={() => reminderAction('send', reminder.id)}
                          >
                            {a.reminders.send}
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
                {data.reminders.length === 0 ? <p className="mt-3 text-sm text-ink/55">{a.reminders.empty}</p> : null}
              </section>

              <section className="card p-4 sm:p-5" aria-labelledby="messages-heading">
                <h2 className="flex items-center gap-2 text-lg" id="messages-heading">
                  <MessageSquare aria-hidden="true" className="h-5 w-5 text-forest-600" />
                  {a.messages.title}
                </h2>
                <p className="mt-1 text-sm text-ink/65">{a.messages.lead}</p>
                <ul className="mt-3 grid max-h-80 gap-2 overflow-y-auto">
                  {data.messages.map((message) => (
                    <li key={message.id} className="rounded-xl bg-mist p-2.5 text-xs text-ink/75">
                      <p className="font-semibold uppercase tracking-[0.12em] text-forest-700">
                        {message.kind} · {message.channel} · {message.status}
                      </p>
                      <p className="mt-0.5">{message.body}</p>
                      <p className="mt-0.5 text-ink/45">
                        <span className="bdi-ltr">{message.to_phone}</span> · {new Date(message.created_at).toLocaleString(locale)}
                      </p>
                    </li>
                  ))}
                </ul>
                {data.messages.length === 0 ? <p className="mt-3 text-sm text-ink/55">{a.messages.empty}</p> : null}
              </section>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <section className="card scroll-mt-28 p-4 sm:p-5" aria-labelledby="stats-heading" id="stats">
                <h2 className="text-lg" id="stats-heading">{a.stats.title}</h2>
                <h3 className="mt-3 text-sm font-semibold text-forest-900">{a.stats.visitsPerCrew}</h3>
                <ul className="mt-1 grid gap-1 text-sm text-ink/70">
                  {data.stats.visitsPerCrew.map((crew) => (
                    <li key={crew.crewId} className="flex justify-between">
                      <span>{crew.crewName}</span>
                      <span className="font-semibold tabular-nums">{crew.visits}</span>
                    </li>
                  ))}
                  <li className="flex justify-between">
                    <span>{a.stats.unassigned}</span>
                    <span className="font-semibold tabular-nums">{data.stats.unassignedCompleted}</span>
                  </li>
                </ul>
                <h3 className="mt-4 text-sm font-semibold text-forest-900">{a.stats.revenue}</h3>
                <ul className="mt-1 grid gap-1 text-sm text-ink/70">
                  {data.stats.revenueByPackage.map((row) => (
                    <li key={row.package} className="flex justify-between gap-2">
                      <span>{(c.labels.packages as Record<string, string>)[row.package]} · {row.jobs}</span>
                      <span className="font-semibold tabular-nums">{formatPKR(row.estimated_revenue)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-ink/50">{a.stats.estimateNote}</p>
                <h3 className="mt-4 text-sm font-semibold text-forest-900">{a.stats.renewals}</h3>
                <p className="text-sm text-ink/70">
                  {data.stats.scheduledRenewals} · {a.stats.active}: {data.stats.activeRecurringPlans} · {a.stats.total}: {data.stats.totalJobs}
                </p>
              </section>

              <section className="card scroll-mt-28 p-4 sm:p-5" aria-labelledby="dust-heading" id="dust">
                <h2 className="flex items-center gap-2 text-lg" id="dust-heading">
                  <Wind aria-hidden="true" className="h-5 w-5 text-forest-600" />
                  {a.dust.title}
                </h2>
                <p className="mt-1 text-sm text-ink/65">{a.dust.lead}</p>
                <form className="mt-3 grid gap-2" onSubmit={addDust}>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="field-label" htmlFor="dust-date">{a.dust.date}</label>
                      <input
                        id="dust-date"
                        type="date"
                        className="input"
                        max={data.today}
                        value={dust.eventDate || data.today}
                        onChange={(e) => setDust({ ...dust, eventDate: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="dust-title">{a.dust.name}</label>
                      <input
                        id="dust-title"
                        className="input"
                        placeholder={a.dust.namePlaceholder}
                        value={dust.title}
                        onChange={(e) => setDust({ ...dust, title: e.target.value })}
                        required
                        minLength={2}
                      />
                    </div>
                  </div>
                  <input
                    className="input"
                    aria-label={a.dust.note}
                    placeholder={a.dust.note}
                    value={dust.note}
                    onChange={(e) => setDust({ ...dust, note: e.target.value })}
                  />
                  <div>
                    <button className="btn-primary btn-sm" type="submit" disabled={busyAction === 'dust' || dust.title.trim().length < 2}>
                      {a.dust.add}
                    </button>
                  </div>
                </form>
                <ul className="mt-3 grid gap-1 text-sm text-ink/70">
                  {data.dustEvents.slice(0, 6).map((event) => (
                    <li key={event.id} className="flex justify-between gap-2">
                      <span>{event.title}</span>
                      <span className="bdi-ltr text-ink/50">{event.event_date}</span>
                    </li>
                  ))}
                </ul>
                {data.dustEvents.length === 0 ? <p className="mt-2 text-sm text-ink/55">{a.dust.empty}</p> : null}
              </section>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <section className="card scroll-mt-28 p-4 sm:p-5" aria-labelledby="customers-heading" id="customers">
                <h2 className="text-lg" id="customers-heading">{a.customers.title}</h2>
                <ul className="mt-3 grid gap-2">
                  {data.customers.map((customer) => {
                    const history = jobs.filter((job) => job.customer_phone === customer.phone);
                    return (
                      <li key={customer.id} className="rounded-xl border border-forest-950/10 p-3 text-sm">
                        <p className="font-semibold text-forest-950">{customer.name}</p>
                        <p className="text-xs text-ink/55">
                          <span className="bdi-ltr">{customer.phone}</span> · {customer.email}
                        </p>
                        <p className="mt-1 text-xs text-ink/70">
                          {a.customers.bookings}: {customer.booking_count} · {a.customers.completed}: {customer.completed_count}
                          {customer.last_completed_date ? ` · ${a.customers.lastCompleted}: ${customer.last_completed_date}` : ''}
                        </p>
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs font-semibold text-forest-700">{a.customers.history}</summary>
                          {history.length === 0 ? (
                            <p className="mt-1 text-xs text-ink/55">{a.customers.noHistory}</p>
                          ) : (
                            <ul className="mt-1 grid gap-0.5 text-xs text-ink/65">
                              {history.map((job) => (
                                <li key={job.id}>
                                  <span className="bdi-ltr">{job.preferred_date}</span> · {(c.labels.statuses as Record<string, string>)[job.status]} · {(c.labels.packages as Record<string, string>)[job.package]}
                                </li>
                              ))}
                            </ul>
                          )}
                        </details>
                      </li>
                    );
                  })}
                </ul>
                {data.customers.length === 0 ? <p className="mt-3 text-sm text-ink/55">{a.customers.empty}</p> : null}
              </section>

              <section className="card scroll-mt-28 p-4 sm:p-5" aria-labelledby="enquiries-heading" id="enquiries">
                <h2 className="text-lg" id="enquiries-heading">{a.enquiries.title}</h2>
                <div className="mt-3 grid gap-3">
                  {(['contracts', 'demos', 'waitlist', 'contact'] as const).map((key) => {
                    const rows = data.enquiries[key];
                    return (
                      <div key={key}>
                        <h3 className="text-sm font-semibold text-forest-900">{a.enquiries[key]}</h3>
                        {rows.length === 0 ? (
                          <p className="text-xs text-ink/55">{a.enquiries.empty}</p>
                        ) : (
                          <ul className="mt-1 grid gap-1 text-xs text-ink/70">
                            {rows.slice(0, 5).map((row) => (
                              <li key={String(row.id)} className="rounded-lg bg-mist px-2 py-1.5">
                                <span className="font-semibold text-forest-950">{String(row.name ?? '')}</span>
                                {' · '}
                                <span className="bdi-ltr">{String(row.phone ?? '')}</span>
                                {row.organisation ? ` · ${String(row.organisation)}` : ''}
                                {row.city ? ` · ${String(row.city)}` : ''}
                                {row.message ? ` · ${String(row.message).slice(0, 60)}` : ''}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            <section className="card scroll-mt-28 p-4 sm:p-5" aria-labelledby="export-heading" id="export">
              <h2 className="text-lg" id="export-heading">{a.export.title}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {EXPORTS.map((type) => (
                  <a key={type} className="btn-outline btn-sm" href={`/api/admin/export?type=${type}`} download>
                    <Download aria-hidden="true" className="h-4 w-4" />
                    {(a.export as Record<string, string>)[type]}
                  </a>
                ))}
              </div>
            </section>
          </div>
        )}
        </main>
      </div>
    </div>
  );
}
