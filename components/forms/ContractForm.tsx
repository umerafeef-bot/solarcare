'use client';

import { useState } from 'react';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';
import { PACKAGES } from '@/lib/constants';
import { formatPKR } from '@/lib/pricing';

export function ContractForm() {
  const { c } = useI18n();
  const p = c.servePage;
  const copy = p.contractForm;
  const [form, setForm] = useState({ name: '', organisation: '', phone: '', email: '', arraySize: '20', schedule: '', message: '' });
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: FieldErrorMap = {};
    if (form.name.trim().length < 2) next.name = c.fieldErrors.name;
    if (form.organisation.trim().length < 2) next.organisation = c.fieldErrors.organisation;
    if (!/^(0?3\d{9}|923\d{9})$/.test(form.phone.replace(/\D/g, ''))) next.phone = c.fieldErrors.phone;
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) next.email = c.fieldErrors.email;
    const size = Number(form.arraySize);
    if (!Number.isInteger(size) || size < 1) next.arraySize = c.fieldErrors.arraySize;
    if (!form.schedule) next.schedule = c.fieldErrors.schedule;
    setFields(next);
    if (Object.keys(next).length > 0) {
      setBanner(c.ui.errorSummary);
      return;
    }
    setBusy(true);
    setBanner(null);
    const result = await apiFetch('/api/contract-enquiries', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name.trim(),
        organisation: form.organisation.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        arraySize: size,
        schedule: form.schedule,
        message: form.message.trim(),
      }),
    });
    setBusy(false);
    if (!result.ok) {
      if (result.fields) setFields(result.fields);
      setBanner(result.error || c.errors.GENERIC);
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <div className="card p-5" role="status">
        <p className="text-lg font-semibold text-forest-950">{copy.success}</p>
        <p className="mt-2 text-sm text-ink/65">
          {p.contractIncludes.join(' · ')}
        </p>
        <p className="mt-3 text-sm text-ink/60">
          {c.packagesPage.priceFrom} {formatPKR(PACKAGES.commercial.price)} {c.labels.packageUnits.from_per_visit}
        </p>
      </div>
    );
  }

  return (
    <form className="card grid gap-4 p-4 sm:p-6" onSubmit={submit} noValidate>
      <ul className="grid gap-1.5 text-sm text-ink/70">
        {p.contractIncludes.map((line) => (
          <li key={line} className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-500" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
      {banner ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800" role="alert">
          {banner}
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="cf-name">{copy.name}</label>
          <input
            id="cf-name"
            className="input"
            autoComplete="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            aria-invalid={fields.name ? 'true' : undefined}
          />
          {fields.name ? <p className="mt-1 text-sm text-red-700">{fields.name}</p> : null}
        </div>
        <div>
          <label className="field-label" htmlFor="cf-org">{copy.organisation}</label>
          <input
            id="cf-org"
            className="input"
            autoComplete="organization"
            value={form.organisation}
            onChange={(e) => setForm({ ...form, organisation: e.target.value })}
            aria-invalid={fields.organisation ? 'true' : undefined}
          />
          {fields.organisation ? <p className="mt-1 text-sm text-red-700">{fields.organisation}</p> : null}
        </div>
        <div>
          <label className="field-label" htmlFor="cf-phone">{copy.phone}</label>
          <input
            id="cf-phone"
            className="input bdi-ltr"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="03XX XXXXXXX"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            aria-invalid={fields.phone ? 'true' : undefined}
          />
          {fields.phone ? <p className="mt-1 text-sm text-red-700">{fields.phone}</p> : null}
        </div>
        <div>
          <label className="field-label" htmlFor="cf-email">{copy.email}</label>
          <input
            id="cf-email"
            className="input"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            aria-invalid={fields.email ? 'true' : undefined}
          />
          {fields.email ? <p className="mt-1 text-sm text-red-700">{fields.email}</p> : null}
        </div>
        <div>
          <label className="field-label" htmlFor="cf-size">{copy.arraySize}</label>
          <input
            id="cf-size"
            className="input"
            type="number"
            inputMode="numeric"
            min={1}
            value={form.arraySize}
            onChange={(e) => setForm({ ...form, arraySize: e.target.value })}
            aria-invalid={fields.arraySize ? 'true' : undefined}
          />
          {fields.arraySize ? <p className="mt-1 text-sm text-red-700">{fields.arraySize}</p> : null}
        </div>
        <div>
          <label className="field-label" htmlFor="cf-schedule">{copy.schedule}</label>
          <select
            id="cf-schedule"
            className="select"
            value={form.schedule}
            onChange={(e) => setForm({ ...form, schedule: e.target.value })}
            aria-invalid={fields.schedule ? 'true' : undefined}
          >
            <option value="">{copy.schedulePlaceholder}</option>
            {copy.scheduleOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {fields.schedule ? <p className="mt-1 text-sm text-red-700">{fields.schedule}</p> : null}
        </div>
      </div>
      <div>
        <label className="field-label" htmlFor="cf-message">{copy.message}</label>
        <textarea
          id="cf-message"
          className="textarea"
          placeholder={copy.messagePlaceholder}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
      </div>
      <div>
        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? c.common.sending : copy.submit}
        </button>
      </div>
      <p className="text-xs text-ink/55">{c.packagesPage.note}</p>
    </form>
  );
}
