'use client';

import { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { LinkButton, PageHeader, SectionHeading } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';
import { SITE, whatsappUrl } from '@/lib/constants';

export default function ContactPage() {
  const { c } = useI18n();
  const p = c.contactPage;
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: FieldErrorMap = {};
    if (form.name.trim().length < 2) next.name = c.fieldErrors.name;
    if (!/^(0?3\d{9}|923\d{9})$/.test(form.phone.replace(/\D/g, ''))) next.phone = c.fieldErrors.phone;
    if (form.message.trim().length < 5) next.message = c.fieldErrors.message;
    setFields(next);
    if (Object.keys(next).length > 0) {
      setBanner(c.ui.errorSummary);
      return;
    }
    setBusy(true);
    setBanner(null);
    const result = await apiFetch('/api/contact', {
      method: 'POST',
      body: JSON.stringify({ name: form.name.trim(), phone: form.phone.trim(), message: form.message.trim() }),
    });
    setBusy(false);
    if (!result.ok) {
      if (result.fields) setFields(result.fields);
      setBanner(result.error || c.errors.GENERIC);
      return;
    }
    setDone(true);
  };

  const tel = SITE.phoneTel;

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
      <section className="section-pad">
        <div className="container-x grid gap-8 lg:grid-cols-12">
          <div className="grid gap-3 lg:col-span-5">
            <a className="card flex items-center gap-3 p-4 transition hover:border-forest-300" href={tel}>
              <Phone aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-600" />
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">{p.phoneLabel}</span>
                <span className="bdi-ltr block font-semibold text-forest-950">{SITE.phoneDisplay}</span>
              </span>
            </a>
            <a
              className="card flex items-center gap-3 p-4 transition hover:border-forest-300"
              href={whatsappUrl(c.chat.handoffPrefill)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-600" />
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">WhatsApp</span>
                <span className="block font-semibold text-forest-950">{c.chat.whatsappHandoff}</span>
              </span>
            </a>
            <a className="card flex items-center gap-3 p-4 transition hover:border-forest-300" href={`mailto:${SITE.email}`}>
              <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-600" />
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">{p.emailLabel}</span>
                <span className="block break-all font-semibold text-forest-950">{SITE.email}</span>
              </span>
            </a>
            <div className="card p-4">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
                <MapPin aria-hidden="true" className="h-4 w-4 text-forest-600" />
                {p.addressLabel}
              </p>
              <p className="mt-1 font-semibold text-forest-950">{p.address}</p>
              <a
                className="link-inline mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold"
                href={SITE.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {p.mapCta}
              </a>
            </div>
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">{p.coverageTitle}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink/70">{p.coverageBody}</p>
              <div className="mt-3">
                <LinkButton href="/coming-soon" variant="outline">
                  {p.coverageCta}
                </LinkButton>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <SectionHeading title={p.formTitle} lead={p.formLead} />
            <div className="mt-4">
              {done ? (
                <div className="card p-5" role="status">
                  <p className="text-lg font-semibold text-forest-950">{p.success}</p>
                </div>
              ) : (
                <form className="card grid gap-4 p-4 sm:p-6" onSubmit={submit} noValidate>
                  {banner ? (
                    <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800" role="alert">
                      {banner}
                    </p>
                  ) : null}
                  <div>
                    <label className="field-label" htmlFor="ct-name">{p.name}</label>
                    <input
                      id="ct-name"
                      className="input"
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      aria-invalid={fields.name ? 'true' : undefined}
                    />
                    {fields.name ? <p className="mt-1 text-sm text-red-700">{fields.name}</p> : null}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="ct-phone">{p.phone}</label>
                    <input
                      id="ct-phone"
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
                    <label className="field-label" htmlFor="ct-message">{p.message}</label>
                    <textarea
                      id="ct-message"
                      className="textarea"
                      placeholder={p.messagePlaceholder}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      aria-invalid={fields.message ? 'true' : undefined}
                    />
                    {fields.message ? <p className="mt-1 text-sm text-red-700">{fields.message}</p> : null}
                  </div>
                  <div>
                    <button className="btn-primary" type="submit" disabled={busy}>
                      {busy ? c.common.sending : p.submit}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
