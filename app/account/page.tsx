'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CalendarClock,
  CalendarDays,
  Camera,
  FileText,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { LinkButton } from '@/components/ui/Page';
import { Logo } from '@/components/site/Logo';
import { AddressBook } from '@/components/account/AddressBook';
import { RescheduleDialog } from '@/components/account/RescheduleDialog';
import { ReviewDialog } from '@/components/account/ReviewDialog';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiFetch } from '@/lib/api';
import { SITE, whatsappUrl } from '@/lib/constants';
import { formatDayLabel, formatLongDate } from '@/components/book/SlotPicker';

type Photo = { id: number; phase: 'before' | 'after'; taken_at: string; is_illustration: number };
type Booking = {
  id: number;
  reference: string;
  package: string;
  status: string;
  preferred_date: string;
  time_slot: string;
  area: string;
  address: string;
  roof_type: string;
  panel_count: number;
  payment_method: string;
  estimated_price: number | null;
  is_quote: number;
  is_demo: number;
  crew_note: string | null;
  completed_at: string | null;
  crew_name: string | null;
  crew_member_one: string | null;
  crew_member_two: string | null;
  auto_generated: number;
  photos: Photo[];
  review: { id: number; rating: number; body: string } | null;
};
type AccountData = {
  today: string;
  upcoming: Booking[];
  past: Booking[];
  recommendation:
    | ({ dueDate: string; daysUntil: number; overdue: boolean; season: string; dustEvents: number; intervalDays: number; sourcePackage: string })
    | null;
  renewal: { bookingId: number; packageId: string; renewalDate: string; daysUntil: number } | null;
  addresses: Array<{ id: number; label: string; area: string; address: string; roof_type: string; panel_count: number }>;
};

const sideLink =
  'flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink/70 transition hover:bg-mist hover:text-forest-950 focus-visible:outline-forest';

export default function AccountPage() {
  const { c, locale } = useI18n();
  const copy = c.accountPage;
  const side = copy.side;
  const { user, ready, signOut } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<AccountData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rescheduleId, setRescheduleId] = useState<number | null>(null);
  const [reviewId, setReviewId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const result = await apiFetch<AccountData>('/api/account', { cache: 'no-store' });
    if (result.ok) {
      setData(result.data);
      setError(null);
    } else {
      setError(result.code === 'AUTH_REQUIRED' ? c.errors.AUTH_REQUIRED : c.errors.GENERIC);
    }
  }, [c.errors.AUTH_REQUIRED, c.errors.GENERIC]);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    void load();
  }, [ready, user, load, router]);

  const cancelVisit = async (id: number) => {
    setBusyId(id);
    const result = await apiFetch(`/api/bookings/${id}/cancel`, { method: 'POST' });
    setBusyId(null);
    if (result.ok) {
      await load();
    } else {
      setError(result.error || c.errors.GENERIC);
    }
  };

  if (!ready) return <p className="container-x py-24 text-center text-ink/60">{c.common.loading}</p>;
  if (!user) return null;

  const signOutNow = async () => {
    await signOut();
    router.push('/');
  };

  return (
    <div className="bg-mist/60">
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 lg:px-8 lg:py-8">
        <aside aria-label={side.label} className="card min-w-0 max-w-full self-start p-3 lg:sticky lg:top-24">
          <div className="hidden items-center gap-2 px-2 pb-3 pt-1 lg:flex">
            <Logo compact />
            <div className="min-w-0 leading-tight">
              <p className="font-display text-[15px] font-semibold uppercase tracking-[0.17em] text-forest-950">SolarCare</p>
              <p className="text-[11px] text-ink/55">{copy.subtitle}</p>
            </div>
          </div>
          <nav className="flex max-w-full gap-1 overflow-x-auto lg:grid lg:gap-0.5" aria-label={side.label}>
            <a className={sideLink} href="#overview">
              <LayoutGrid aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.overview}
            </a>
            <a className={sideLink} href="#bookings">
              <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.bookings}
            </a>
            <a className={sideLink} href="#reports">
              <FileText aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.reports}
            </a>
            <a className={sideLink} href="#addresses">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.addresses}
            </a>
            <a className={sideLink} href="#support">
              <LifeBuoy aria-hidden="true" className="h-4 w-4 shrink-0" />
              {side.support}
            </a>
            {user.role === 'admin' ? (
              <Link className={sideLink} href="/admin">
                <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
                {side.admin}
              </Link>
            ) : null}
          </nav>
          <div className="mt-3 hidden border-t border-forest-950/10 px-2 pt-3 lg:block">
            <p className="truncate text-sm font-semibold text-forest-950">{user.name}</p>
            <p className="text-xs text-ink/55">{side.role}</p>
            <button className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-ink/70 hover:text-forest-950" type="button" onClick={signOutNow}>
              <LogOut aria-hidden="true" className="h-4 w-4" />
              {copy.logout}
            </button>
          </div>
        </aside>

        <main className="min-w-0">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-forest-950 sm:text-3xl">{copy.title.replace('{name}', user.name)}</h1>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink/65">{copy.lead}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <LinkButton href="/book" variant="primary">
                <Plus aria-hidden="true" className="h-4 w-4" />
                {side.bookNew}
              </LinkButton>
              <button className="btn-outline lg:hidden" type="button" onClick={signOutNow}>
                <LogOut aria-hidden="true" className="h-4 w-4" />
                {copy.logout}
              </button>
            </div>
          </header>

          <div className="mt-5 grid gap-5">
            {error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                {error}
              </p>
            ) : null}

            {!data ? (
              <p className="text-ink/60">{c.common.loading}</p>
            ) : (
              <>
                <section aria-label={side.overview} className="scroll-mt-28" id="overview">
                  <div className="grid gap-4 md:grid-cols-3">
                    <article className="card p-4 sm:p-5">
                      <p className="eyebrow">{copy.rec.title}</p>
                      {data.recommendation ? (
                        <>
                          <p className="mt-2 text-2xl font-semibold text-forest-950">{formatLongDate(data.recommendation.dueDate, locale)}</p>
                          <p className="mt-1 text-sm text-ink/70">
                            {data.recommendation.overdue
                              ? copy.rec.overdue
                              : copy.rec.inDays.replace('{days}', String(Math.max(0, data.recommendation.daysUntil)))}
                          </p>
                          <dl className="mt-3 grid gap-1 text-xs text-ink/60">
                            <div className="flex justify-between">
                              <dt>{copy.rec.season}</dt>
                              <dd className="font-semibold">{(c.labels.seasons as Record<string, string>)[data.recommendation.season] ?? data.recommendation.season}</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt>{copy.rec.dustEvents}</dt>
                              <dd className="font-semibold">{data.recommendation.dustEvents || copy.rec.noneDust}</dd>
                            </div>
                          </dl>
                          <p className="mt-3 text-xs leading-relaxed text-ink/55">{copy.rec.explain}</p>
                          <Link className="btn-outline btn-sm mt-3" href="/book">
                            {copy.rec.bookRecommended}
                          </Link>
                        </>
                      ) : (
                        <>
                          <p className="mt-2 text-sm leading-relaxed text-ink/70">{copy.rec.noHistory}</p>
                          <Link className="btn-outline btn-sm mt-3" href="/book">
                            {copy.upcoming.emptyCta}
                          </Link>
                        </>
                      )}
                    </article>

                    <article className="card p-4 sm:p-5">
                      <p className="eyebrow">{copy.renewal.title}</p>
                      {data.renewal ? (
                        <>
                          <p className="mt-2 text-2xl font-semibold text-forest-950">{formatLongDate(data.renewal.renewalDate, locale)}</p>
                          <p className="mt-1 text-sm text-ink/70">
                            {copy.renewal.body
                              .replace('{package}', (c.labels.packages as Record<string, string>)[data.renewal.packageId] ?? data.renewal.packageId)
                              .replace('{date}', formatDayLabel(data.renewal.renewalDate, locale))}
                          </p>
                          <p className="mt-2 text-xs text-ink/55">{copy.renewal.note}</p>
                        </>
                      ) : (
                        <p className="mt-2 text-sm leading-relaxed text-ink/70">{copy.rec.noHistory}</p>
                      )}
                    </article>

                    <article className="card p-4 sm:p-5">
                      <p className="eyebrow">{copy.upcoming.title}</p>
                      <p className="mt-2 text-2xl font-semibold text-forest-950">{data.upcoming.length}</p>
                      <p className="mt-1 text-sm text-ink/70">{data.upcoming[0] ? formatLongDate(data.upcoming[0].preferred_date, locale) : copy.upcoming.empty}</p>
                      {data.upcoming[0] ? (
                        <p className="bdi-ltr mt-1 text-sm font-semibold text-forest-950">{data.upcoming[0].time_slot}</p>
                      ) : (
                        <Link className="btn-outline btn-sm mt-3" href="/book">
                          {copy.upcoming.emptyCta}
                        </Link>
                      )}
                    </article>
                  </div>
                </section>

                <section aria-labelledby="upcoming-heading" className="scroll-mt-28" id="bookings">
                  <h2 className="text-xl sm:text-2xl" id="upcoming-heading">
                    {copy.upcoming.title}
                  </h2>
                  {data.upcoming.length === 0 ? (
                    <p className="mt-3 rounded-2xl border border-forest-950/10 bg-mist px-4 py-6 text-center text-sm text-ink/60">
                      {copy.upcoming.empty}
                    </p>
                  ) : (
                    <ul className="mt-3 grid gap-3">
                      {data.upcoming.map((booking) => (
                        <li key={booking.id} className="card p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                                <span className="bdi-ltr">{booking.reference}</span> · {(c.labels.statuses as Record<string, string>)[booking.status]}
                              </p>
                              <p className="mt-1 text-lg font-semibold text-forest-950">
                                {(c.labels.packages as Record<string, string>)[booking.package]} — {formatLongDate(booking.preferred_date, locale)}
                              </p>
                              <p className="bdi-ltr mt-0.5 text-sm text-ink/65">
                                {booking.time_slot} · {(c.labels.areas as Record<string, string>)[booking.area]}
                              </p>
                              <p className="mt-1 text-xs text-ink/55">
                                {copy.upcoming.crew}: {booking.crew_name ? `${booking.crew_name} · ${copy.upcoming.crewAssigned}` : copy.upcoming.crewPending}
                              </p>
                              {booking.auto_generated ? <p className="mt-1 text-xs text-ink/55">{copy.upcoming.autoNote}</p> : null}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button className="btn-outline btn-sm" type="button" onClick={() => setRescheduleId(booking.id)}>
                                <CalendarClock aria-hidden="true" className="h-4 w-4" />
                                {copy.upcoming.reschedule}
                              </button>
                              <button
                                className="btn-ghost btn-sm !text-red-700"
                                type="button"
                                disabled={busyId === booking.id}
                                onClick={() => cancelVisit(booking.id)}
                              >
                                {copy.upcoming.cancel}
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section aria-labelledby="past-heading" className="scroll-mt-28" id="reports">
                  <h2 className="text-xl sm:text-2xl" id="past-heading">
                    {copy.past.title}
                  </h2>
                  {data.past.length === 0 ? (
                    <p className="mt-3 rounded-2xl border border-forest-950/10 bg-mist px-4 py-6 text-center text-sm text-ink/60">
                      {copy.past.empty}
                    </p>
                  ) : (
                    <ul className="mt-3 grid gap-3 lg:grid-cols-2">
                      {data.past.map((booking) => (
                        <li key={booking.id} className="card p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                                <span className="bdi-ltr">{booking.reference}</span> · {(c.labels.statuses as Record<string, string>)[booking.status]}
                              </p>
                              <p className="mt-1 font-semibold text-forest-950">
                                {(c.labels.packages as Record<string, string>)[booking.package]} — {formatLongDate(booking.preferred_date, locale)}
                              </p>
                            </div>
                            {booking.is_demo ? <span className="badge-demo">{c.common.demoBadge}</span> : null}
                          </div>

                          {booking.status === 'completed' ? (
                            <>
                              {booking.crew_note ? (
                                <div className="mt-3 rounded-xl bg-mist px-3 py-2">
                                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{copy.past.crewNote}</p>
                                  <p className="mt-0.5 text-sm leading-relaxed text-ink/75">{booking.crew_note}</p>
                                </div>
                              ) : null}
                              {booking.photos.length > 0 ? (
                                <div className="mt-3 grid grid-cols-2 gap-2">
                                  {booking.photos.map((photo) => (
                                    <figure key={photo.id} className="overflow-hidden rounded-xl border border-forest-950/10">
                                      <a href={`/api/photos/${photo.id}`} target="_blank" rel="noopener noreferrer" className="block">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={`/api/photos/${photo.id}`}
                                          alt={`${photo.phase === 'before' ? copy.past.before : copy.past.after} — ${booking.reference}`}
                                          loading="lazy"
                                          className="block h-28 w-full object-cover"
                                        />
                                      </a>
                                      <figcaption className="px-2 py-1.5 text-[11px] text-ink/60">
                                        {photo.phase === 'before' ? copy.past.before : copy.past.after} · {new Date(photo.taken_at).toLocaleString(locale)}
                                      </figcaption>
                                    </figure>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-3 text-sm text-ink/55">{copy.past.noPhotos}</p>
                              )}
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                {booking.review ? (
                                  <p className="inline-flex items-center gap-1 text-sm font-semibold text-forest">
                                    <Star aria-hidden="true" className="h-4 w-4" />
                                    {copy.past.reviewDone}
                                  </p>
                                ) : (
                                  <button className="btn-outline btn-sm" type="button" onClick={() => setReviewId(booking.id)}>
                                    {copy.past.leaveReview}
                                  </button>
                                )}
                              </div>
                            </>
                          ) : (
                            <p className="mt-2 text-sm text-ink/55">{copy.past.cancelledNote}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <div className="scroll-mt-28" id="addresses">
                  <AddressBook addresses={data.addresses} onChanged={load} />
                </div>

                <section aria-labelledby="support-heading" className="card scroll-mt-28 p-4 sm:p-5" id="support">
                  <h2 className="flex items-center gap-2 text-lg" id="support-heading">
                    <LifeBuoy aria-hidden="true" className="h-5 w-5 text-forest-600" />
                    {side.support}
                  </h2>
                  <p className="mt-1 text-sm text-ink/65">{c.nav.helpAndFaq}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a className="btn-outline btn-sm" href={whatsappUrl(c.common.whatsappPrefill)} target="_blank" rel="noopener noreferrer">
                      {c.common.whatsapp}
                    </a>
                    <a className="btn-outline btn-sm bdi-ltr" href={`tel:${SITE.phoneTel}`}>
                      {SITE.phoneDisplay}
                    </a>
                    <Link className="btn-outline btn-sm" href="/faq">
                      {c.nav.helpAndFaq}
                    </Link>
                  </div>
                </section>
              </>
            )}
          </div>

          <p className="mt-6 text-xs text-ink/50">
            <Camera aria-hidden="true" className="me-1 inline h-3.5 w-3.5" />
            {c.footer.estimatesNote}
          </p>
        </main>
      </div>

      {rescheduleId ? (
        <RescheduleDialog
          bookingId={rescheduleId}
          onClose={() => setRescheduleId(null)}
          onDone={async () => {
            setRescheduleId(null);
            await load();
          }}
        />
      ) : null}
      {reviewId ? (
        <ReviewDialog
          bookingId={reviewId}
          onClose={() => setReviewId(null)}
          onDone={async () => {
            setReviewId(null);
            await load();
          }}
        />
      ) : null}
    </div>
  );
}
