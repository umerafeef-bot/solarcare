'use client';

import { useState } from 'react';
import { PageHeader, SectionHeading } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';

type City = 'wazirabad' | 'gujrat' | 'sialkot';
const CITIES: City[] = ['wazirabad', 'gujrat', 'sialkot'];

export default function ComingSoonPage() {
  const { c } = useI18n();
  const p = c.comingPage;
  const copy = p.form;
  const [form, setForm] = useState<{ name: string; phone: string; city: City | '' }>({ name: '', phone: '', city: '' });
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saved, setSaved] = useState<City | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: FieldErrorMap = {};
    if (form.name.trim().length < 2) next.name = c.fieldErrors.name;
    if (!/^(0?3\d{9}|923\d{9})$/.test(form.phone.replace(/\D/g, ''))) next.phone = c.fieldErrors.phone;
    if (!form.city) next.city = c.fieldErrors.city;
    setFields(next);
    if (Object.keys(next).length > 0) {
      setBanner(c.ui.errorSummary);
      return;
    }
    setBusy(true);
    setBanner(null);
    const result = await apiFetch('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify({ name: form.name.trim(), phone: form.phone.trim(), city: form.city }),
    });
    setBusy(false);
    if (!result.ok) {
      if (result.fields) setFields(result.fields);
      setBanner(result.code === 'ALREADY_JOINED' ? copy.duplicate : result.error || c.errors.GENERIC);
      return;
    }
    setSaved(form.city as City);
  };

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />

      <section className="section-pad" aria-labelledby="phases-heading">
        <div className="container-x">
          <SectionHeading title={<span id="phases-heading">{p.phaseLabel}</span>} />
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {p.phases.map((phase) => (
              <li key={phase.city} className="card p-4 sm:p-5">
                <span className={phase.phase === 'Now' ? 'badge-src' : 'badge-est'}>{phase.phase}</span>
                <h3 className="mt-2 text-lg leading-snug">{phase.city}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink/70">{phase.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="waitlist-heading">
        <div className="container-x grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading title={<span id="waitlist-heading">{copy.title}</span>} lead={copy.lead} />
            <h3 className="mt-6 text-lg">{p.conditionTitle}</h3>
            <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-ink/70">
              {p.conditionPoints.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-7">
            {saved ? (
              <div className="card p-5" role="status">
                <p className="text-lg font-semibold text-forest-950">
                  {copy.success.replace('{city}', p.cities[saved])}
                </p>
                <p className="mt-2 text-sm text-ink/60">{copy.note}</p>
              </div>
            ) : (
              <form className="card grid gap-4 p-4 sm:p-6" onSubmit={submit} noValidate>
                {banner ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800" role="alert">
                    {banner}
                  </p>
                ) : null}
                <div>
                  <label className="field-label" htmlFor="wl-name">{copy.name}</label>
                  <input
                    id="wl-name"
                    className="input"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    aria-invalid={fields.name ? 'true' : undefined}
                  />
                  {fields.name ? <p className="mt-1 text-sm text-red-700">{fields.name}</p> : null}
                </div>
                <div>
                  <label className="field-label" htmlFor="wl-phone">{copy.phone}</label>
                  <input
                    id="wl-phone"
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
                  <label className="field-label" htmlFor="wl-city">{copy.city}</label>
                  <select
                    id="wl-city"
                    className="select"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value as City })}
                    aria-invalid={fields.city ? 'true' : undefined}
                  >
                    <option value="">{copy.cityPlaceholder}</option>
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {p.cities[city]}
                      </option>
                    ))}
                  </select>
                  {fields.city ? <p className="mt-1 text-sm text-red-700">{fields.city}</p> : null}
                </div>
                <div>
                  <button className="btn-primary" type="submit" disabled={busy}>
                    {busy ? c.common.sending : copy.submit}
                  </button>
                </div>
                <p className="text-xs text-ink/55">{copy.note}</p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
