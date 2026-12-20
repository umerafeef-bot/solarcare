'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { LinkButton, Note, PageHeader } from '@/components/ui/Page';
import { SlotPicker, formatLongDate } from '@/components/book/SlotPicker';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';
import {
  AREA_IDS,
  MAX_SELF_SERVE_PANELS,
  PACKAGES,
  PACKAGE_IDS,
  PAYMENT_IDS,
  ROOF_IDS,
  type AreaId,
  type PackageId,
  type PaymentId,
  type RoofId,
  type SlotId,
} from '@/lib/constants';
import { estimateForBooking, formatPKR } from '@/lib/pricing';

type FormState = {
  customerName: string;
  phone: string;
  area: AreaId | '';
  address: string;
  roof: RoofId | '';
  panelCount: string;
  notes: string;
  paymentMethod: PaymentId | '';
};

const EMPTY_FORM: FormState = {
  customerName: '',
  phone: '',
  area: '',
  address: '',
  roof: '',
  panelCount: '10',
  notes: '',
  paymentMethod: 'cash',
};

type Confirmation = {
  reference: string;
  simulatedMessage: string;
  whatsappUrl: string;
  linkedToAccount: boolean;
  date: string;
  slot: string;
  estimated: string;
};

export default function BookPage() {
  const { c, locale } = useI18n();
  const copy = c.bookPage;
  const { user } = useAuth();
  const params = useSearchParams();
  const [screen, setScreen] = useState(1);
  const [packageId, setPackageId] = useState<PackageId | ''>('');
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState<SlotId | ''>('');
  const [consent, setConsent] = useState(false);
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Deep link from the packages page: /book?package=quarterly
  useEffect(() => {
    const preset = params.get('package');
    if (preset && (PACKAGE_IDS as readonly string[]).includes(preset)) setPackageId(preset as PackageId);
    // Saved-address deep link from My Account.
    const area = params.get('area');
    const roof = params.get('roof');
    const panels = params.get('panels');
    const address = params.get('address');
    setForm((prev) => ({
      ...prev,
      area: area && (AREA_IDS as readonly string[]).includes(area) ? (area as AreaId) : prev.area,
      roof: roof && (ROOF_IDS as readonly string[]).includes(roof) ? (roof as RoofId) : prev.roof,
      panelCount: panels && Number.isInteger(Number(panels)) ? panels : prev.panelCount,
      address: address ?? prev.address,
    }));
  }, [params]);

  // Prefill a logged-in customer so returning users only confirm.
  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      customerName: prev.customerName || user.name,
      phone: prev.phone || user.phone,
    }));
  }, [user]);

  const panels = Number(form.panelCount);
  const estimate = useMemo(
    () => (packageId && Number.isFinite(panels) && panels > 0 ? estimateForBooking(packageId, panels) : null),
    [packageId, panels],
  );
  const needsQuote = Boolean(estimate?.isQuote) || panels > MAX_SELF_SERVE_PANELS;

  const goTo = (next: number) => {
    setScreen(next);
    setBanner(null);
    window.requestAnimationFrame(() => {
      headingRef.current?.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const validateDetails = () => {
    const next: FieldErrorMap = {};
    if (form.customerName.trim().length < 2) next.customerName = c.fieldErrors.customerName;
    const digits = form.phone.replace(/\D/g, '');
    if (!/(^0?3\d{9}$|^923\d{9}$)/.test(digits)) next.phone = c.fieldErrors.phone;
    if (!form.area) next.area = c.fieldErrors.area;
    if (!form.roof) next.roof = c.fieldErrors.roof;
    if (!Number.isInteger(panels) || panels < 1 || panels > 200) next.panelCount = c.fieldErrors.panelCount;
    if (!date) next.preferredDate = c.fieldErrors.preferredDate;
    if (!slot) next.timeSlot = c.fieldErrors.timeSlot;
    if (!form.paymentMethod) next.paymentMethod = c.fieldErrors.paymentMethod;
    setFields(next);
    if (Object.keys(next).length > 0) {
      setBanner(c.ui.errorSummary);
      return false;
    }
    return true;
  };

  const submit = async () => {
    if (!packageId || !form.area || !form.roof || !slot || !form.paymentMethod || !date) return;
    if (!consent) {
      setBanner(copy.confirmBox.consentError);
      return;
    }
    setSubmitting(true);
    setBanner(null);
    const result = await apiFetch<{
      booking: { reference: string; preferred_date: string; time_slot: string; estimated_price: number | null; is_quote: number };
      simulatedMessage: string;
      whatsappUrl: string;
      linkedToAccount: boolean;
    }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        packageId,
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        area: form.area,
        address: form.address.trim(),
        roof: form.roof,
        panelCount: panels,
        preferredDate: date,
        timeSlot: slot,
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim(),
      }),
    });
    setSubmitting(false);
    if (!result.ok) {
      if (result.fields) setFields(result.fields);
      setBanner(result.code === 'SLOT_TAKEN' ? c.errors.SLOT_TAKEN : result.error || c.errors.GENERIC);
      if (result.code === 'SLOT_TAKEN') setSlot('');
      return;
    }
    setConfirmation({
      reference: result.data.booking.reference,
      simulatedMessage: result.data.simulatedMessage,
      whatsappUrl: result.data.whatsappUrl,
      linkedToAccount: result.data.linkedToAccount,
      date: result.data.booking.preferred_date,
      slot: result.data.booking.time_slot,
      estimated: result.data.booking.is_quote
        ? copy.summary.price + ': ' + c.labels.customQuote
        : formatPKR(result.data.booking.estimated_price ?? 0),
    });
  };

  if (confirmation) {
    return (
      <>
        <PageHeader eyebrow={copy.eyebrow} title={copy.confirmed.title} lead={copy.confirmed.lead} />
        <section className="section-pad">
          <div className="container-x grid gap-6 lg:grid-cols-2">
            <div className="card p-4 sm:p-6" role="status">
              <div className="flex items-center gap-3">
                <CheckCircle2 aria-hidden="true" className="h-8 w-8 text-forest" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{copy.confirmed.reference}</p>
                  <p className="bdi-ltr text-xl font-semibold text-forest-950">{confirmation.reference}</p>
                </div>
              </div>
              <dl className="mt-4 grid gap-3 border-t border-forest-950/10 pt-4 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink/60">{copy.summary.date}</dt>
                  <dd className="font-semibold text-forest-950">{formatLongDate(confirmation.date, locale)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink/60">{copy.summary.time}</dt>
                  <dd className="bdi-ltr font-semibold text-forest-950">{confirmation.slot}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink/60">{copy.summary.price}</dt>
                  <dd className="bdi-ltr font-semibold text-forest-950">{confirmation.estimated}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-ink/55">{copy.confirmed.addToCalendarNote}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a className="btn-primary btn-sm" href={confirmation.whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden="true" className="h-4 w-4" />
                  {copy.confirmed.chatWhatsapp}
                </a>
                <Link className="btn-outline btn-sm" href={confirmation.linkedToAccount ? '/account' : '/register'}>
                  {confirmation.linkedToAccount ? copy.confirmed.viewAccount : copy.confirmed.createAccount}
                </Link>
                <button
                  className="btn-ghost btn-sm"
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setConsent(false);
                    setSlot('');
                    setDate('');
                    setScreen(1);
                  }}
                >
                  {copy.confirmed.bookAnother}
                </button>
              </div>
            </div>
            <div className="card p-4 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{copy.confirmed.simulatedLabel}</p>
              <p className="mt-2 rounded-xl bg-mist px-4 py-3 text-sm leading-relaxed text-ink/75">{confirmation.simulatedMessage}</p>
              <Note>{copy.confirmed.simulatedNote}</Note>
              {!confirmation.linkedToAccount ? (
                <p className="mt-3 text-sm leading-relaxed text-ink/65">{copy.confirmed.createAccountHint}</p>
              ) : null}
              <Link className="btn-ghost btn-sm mt-3" href="/">
                {copy.confirmed.backHome}
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const stepLabels = [copy.steps.package, copy.steps.details, copy.steps.confirm];

  return (
    <>
      <PageHeader eyebrow={copy.eyebrow} title={copy.title} lead={copy.lead} />

      <section className="section-pad">
        <div className="container-x max-w-3xl">
          <ol className="flex items-center gap-1.5" aria-label={c.common.stepOf.replace('{current}', '')}>
            {stepLabels.map((label, i) => {
              const n = i + 1;
              const state = n === screen ? 'current' : n < screen ? 'done' : 'todo';
              return (
                <li key={label} className="flex-1">
                  <button
                    type="button"
                    disabled={n > screen}
                    onClick={() => (n < screen ? goTo(n) : undefined)}
                    aria-current={state === 'current' ? 'step' : undefined}
                    className={`flex w-full min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full px-2 text-start text-xs font-semibold sm:justify-start ${
                      state === 'current' ? 'bg-forest text-white' : state === 'done' ? 'bg-mint-100 text-forest-900' : 'bg-mist text-ink/45'
                    }`}
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/25 text-[11px]">{n}</span>
                    <span className="hidden min-w-0 truncate sm:inline">{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          {banner ? (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">
              {banner}
            </p>
          ) : null}

          <div className="mt-5 card p-4 sm:p-6">
            <h2 ref={headingRef} tabIndex={-1} className="text-xl sm:text-2xl" id="screen-heading">
              {stepLabels[screen - 1]}
            </h2>

            {screen === 1 ? (
              <div className="mt-4 grid gap-3">
                {PACKAGE_IDS.map((id) => {
                  const meta = PACKAGES[id];
                  const active = packageId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPackageId(id)}
                      className={`rounded-2xl border p-4 text-start transition ${
                        active ? 'border-forest bg-forest-50' : 'border-forest-950/10 hover:border-forest-400'
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-forest-950">{c.packagesPage.cards[id].name}</span>
                        <span className="bdi-ltr text-sm font-semibold text-forest-950">
                          {meta.customQuote ? `${c.packagesPage.priceFrom} ` : ''}
                          {formatPKR(meta.price)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-sm text-ink/65">{c.packagesPage.cards[id].tagline}</span>
                      {meta.popular ? <span className="badge-est mt-2">{c.labels.popular}</span> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {screen === 2 ? (
              <div className="mt-4 grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="f-name">{copy.fields.name}</label>
                    <input
                      id="f-name"
                      className="input"
                      autoComplete="name"
                      placeholder={copy.fields.namePlaceholder}
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      aria-invalid={fields.customerName ? 'true' : undefined}
                      aria-describedby={fields.customerName ? 'e-name' : undefined}
                    />
                    {fields.customerName ? <p id="e-name" className="mt-1 text-sm text-red-700">{fields.customerName}</p> : null}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="f-phone">{copy.fields.phone}</label>
                    <input
                      id="f-phone"
                      className="input bdi-ltr"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder={copy.fields.phonePlaceholder}
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      aria-invalid={fields.phone ? 'true' : undefined}
                      aria-describedby={fields.phone ? 'e-phone' : 'h-phone'}
                    />
                    {fields.phone ? (
                      <p id="e-phone" className="mt-1 text-sm text-red-700">{fields.phone}</p>
                    ) : (
                      <p id="h-phone" className="mt-1 text-xs text-ink/55">{copy.fields.phoneHint}</p>
                    )}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="f-area">{copy.fields.area}</label>
                    <select
                      id="f-area"
                      className="select"
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value as AreaId })}
                      aria-invalid={fields.area ? 'true' : undefined}
                    >
                      <option value="">{copy.fields.areaPlaceholder}</option>
                      {AREA_IDS.map((id) => (
                        <option key={id} value={id}>
                          {c.labels.areas[id]}
                        </option>
                      ))}
                    </select>
                    {fields.area ? <p className="mt-1 text-sm text-red-700">{fields.area}</p> : null}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="f-roof">{copy.fields.roof}</label>
                    <select
                      id="f-roof"
                      className="select"
                      value={form.roof}
                      onChange={(e) => setForm({ ...form, roof: e.target.value as RoofId })}
                      aria-invalid={fields.roof ? 'true' : undefined}
                    >
                      <option value="">—</option>
                      {ROOF_IDS.map((id) => (
                        <option key={id} value={id}>
                          {c.labels.roof[id]}
                        </option>
                      ))}
                    </select>
                    {fields.roof ? <p className="mt-1 text-sm text-red-700">{fields.roof}</p> : null}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="f-panels">{copy.fields.panelCount}</label>
                    <input
                      id="f-panels"
                      className="input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={200}
                      value={form.panelCount}
                      onChange={(e) => setForm({ ...form, panelCount: e.target.value })}
                      aria-invalid={fields.panelCount ? 'true' : undefined}
                      aria-describedby="h-panels"
                    />
                    {fields.panelCount ? (
                      <p className="mt-1 text-sm text-red-700">{fields.panelCount}</p>
                    ) : (
                      <p id="h-panels" className="mt-1 text-xs text-ink/55">{copy.fields.panelCountHint}</p>
                    )}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="f-payment">{copy.fields.payment}</label>
                    <select
                      id="f-payment"
                      className="select"
                      value={form.paymentMethod}
                      onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentId })}
                    >
                      {PAYMENT_IDS.map((id) => (
                        <option key={id} value={id}>
                          {c.labels.payments[id]}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-ink/55">{copy.fields.paymentHint}</p>
                  </div>
                </div>
                <div>
                  <label className="field-label" htmlFor="f-address">{copy.fields.address}</label>
                  <input
                    id="f-address"
                    className="input"
                    autoComplete="street-address"
                    placeholder={copy.fields.addressPlaceholder}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                <SlotPicker
                  value={{ date, slot }}
                  onChange={(next) => {
                    setDate(next.date);
                    setSlot(next.slot);
                  }}
                />
              </div>
            ) : null}

            {screen === 3 ? (
              <div className="mt-4 grid gap-4">
                <dl className="grid gap-2 text-sm">
                  {[
                    [copy.summary.package, packageId ? c.packagesPage.cards[packageId].name : '—'],
                    [copy.summary.date, date ? formatLongDate(date, locale) : '—'],
                    [copy.summary.time, slot || '—'],
                    [copy.summary.name, form.customerName],
                    [copy.summary.phone, form.phone],
                    [copy.summary.area, form.area ? c.labels.areas[form.area] : '—'],
                    [copy.summary.address, form.address || copy.summary.notProvided],
                    [copy.summary.roof, form.roof ? c.labels.roof[form.roof] : '—'],
                    [copy.summary.panels, String(panels)],
                    [copy.summary.payment, form.paymentMethod ? c.labels.payments[form.paymentMethod] : '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-3 border-b border-forest-950/10 pb-2">
                      <dt className="text-ink/60">{label}</dt>
                      <dd className="text-end font-semibold text-forest-950">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="rounded-2xl border border-mint-300 bg-mint-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{copy.summary.price}</p>
                  <p className="bdi-ltr mt-1 text-xl font-semibold text-forest-950">
                    {needsQuote
                      ? c.labels.customQuote
                      : estimate?.range
                        ? `${formatPKR(estimate.range.low)} – ${formatPKR(estimate.range.high)}`
                        : '—'}
                  </p>
                  <p className="mt-1 text-xs text-ink/60">{copy.priceNote}</p>
                </div>
                <div className="rounded-2xl border border-forest-950/10 p-4">
                  <p className="font-semibold text-forest-950">{copy.confirmBox.title}</p>
                  <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed text-ink/70">
                    {copy.confirmBox.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-600" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <label className="mt-3 flex items-start gap-2.5 text-sm font-medium text-forest-950">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-forest-950/30"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    <span>{copy.confirmBox.consent}</span>
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-ghost btn-sm" type="button" onClick={() => goTo(2)}>
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                    {copy.editDetails}
                  </button>
                  <button className="btn-ghost btn-sm" type="button" onClick={() => goTo(1)}>
                    {copy.changePackage}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            {screen > 1 ? (
              <button className="btn-outline" type="button" onClick={() => goTo(screen - 1)}>
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                {copy.back}
              </button>
            ) : (
              <span />
            )}
            {screen < 3 ? (
              <button
                className="btn-primary"
                type="button"
                onClick={() => {
                  if (screen === 1) {
                    if (!packageId) {
                      setBanner(c.fieldErrors.packageId);
                      return;
                    }
                    goTo(2);
                    return;
                  }
                  if (validateDetails()) goTo(3);
                }}
              >
                {screen === 1 ? copy.continue : copy.review}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : (
              <button className="btn-primary" type="button" onClick={submit} disabled={submitting}>
                {submitting ? c.common.sending : copy.confirm}
              </button>
            )}
          </div>

          {!user ? (
            <p className="mt-4 text-sm text-ink/65">
              {copy.loginHint}{' '}
              <Link className="font-semibold text-forest underline decoration-mint-400 underline-offset-4" href="/login">
                {c.nav.login}
              </Link>
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}
