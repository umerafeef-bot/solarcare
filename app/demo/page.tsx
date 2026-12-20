'use client';

import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Note, PageHeader, SectionHeading } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';
import { AREA_IDS, whatsappUrl, type AreaId } from '@/lib/constants';

export default function DemoPage() {
  const { c } = useI18n();
  const p = c.demoPage;
  const copy = p.demo;
  const [form, setForm] = useState({ name: '', phone: '', area: '', preferredDate: '', message: '' });
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: FieldErrorMap = {};
    if (form.name.trim().length < 2) next.name = c.fieldErrors.name;
    if (!/^(0?3\d{9}|923\d{9})$/.test(form.phone.replace(/\D/g, ''))) next.phone = c.fieldErrors.phone;
    if (!form.area) next.area = c.fieldErrors.area;
    setFields(next);
    if (Object.keys(next).length > 0) {
      setBanner(c.ui.errorSummary);
      return;
    }
    setBusy(true);
    setBanner(null);
    const result = await apiFetch('/api/demo-requests', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name.trim(),
        phone: form.phone.trim(),
        area: form.area,
        preferredDate: form.preferredDate || null,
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

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
      <section className="section-pad" aria-labelledby="demo-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading title={<span id="demo-heading">{copy.title}</span>} lead={copy.lead} />
            <Note>{copy.note}</Note>
          </div>
          <div>
            {done ? (
              <div className="card p-5" role="status">
                <p className="text-lg font-semibold text-forest-950">{copy.success}</p>
                <a
                  className="btn-outline mt-4"
                  href={whatsappUrl(c.chat.handoffPrefill)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle aria-hidden="true" className="h-4 w-4" />
                  {c.chat.whatsappHandoff}
                </a>
              </div>
            ) : (
              <form className="card grid gap-4 p-4 sm:p-6" onSubmit={submit} noValidate>
                {banner ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800" role="alert">
                    {banner}
                  </p>
                ) : null}
                <div>
                  <label className="field-label" htmlFor="dm-name">{copy.name}</label>
                  <input
                    id="dm-name"
                    className="input"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    aria-invalid={fields.name ? 'true' : undefined}
                  />
                  {fields.name ? <p className="mt-1 text-sm text-red-700">{fields.name}</p> : null}
                </div>
                <div>
                  <label className="field-label" htmlFor="dm-phone">{copy.phone}</label>
                  <input
                    id="dm-phone"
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
                  <label className="field-label" htmlFor="dm-area">{copy.area}</label>
                  <select
                    id="dm-area"
                    className="select"
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    aria-invalid={fields.area ? 'true' : undefined}
                  >
                    <option value="">—</option>
                    {AREA_IDS.map((id) => (
                      <option key={id} value={id}>
                        {c.labels.areas[id as AreaId]}
                      </option>
                    ))}
                  </select>
                  {fields.area ? <p className="mt-1 text-sm text-red-700">{fields.area}</p> : null}
                </div>
                <div>
                  <label className="field-label" htmlFor="dm-date">{copy.preferredDate}</label>
                  <input
                    id="dm-date"
                    className="input"
                    type="date"
                    value={form.preferredDate}
                    onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="dm-message">{copy.message}</label>
                  <textarea
                    id="dm-message"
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
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="referral-heading">
        <div className="container-x">
          <SectionHeading title={<span id="referral-heading">{p.referral.title}</span>} lead={p.referral.lead} />
          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {p.referral.steps.map((step, i) => (
              <li key={step.title} className="card p-4 sm:p-5">
                <span className="text-xs font-semibold tabular-nums text-forest-600">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-1 text-lg leading-snug">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{step.body}</p>
              </li>
            ))}
          </ol>
          <a
            className="btn-primary mt-6"
            href={whatsappUrl(p.referral.prefill)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle aria-hidden="true" className="h-4 w-4" />
            {p.referral.cta}
          </a>
          <Note>{p.referral.note}</Note>
        </div>
      </section>
    </>
  );
}
