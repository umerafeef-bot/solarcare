'use client';

import { useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { PACKAGES, PROPERTY_IDS, type PropertyId } from '@/lib/constants';
import { formatPKR, estimateRangeByProperty, isValidPanelCount, isQuoteOnly } from '@/lib/pricing';
import { useI18n } from '@/components/providers/LanguageProvider';

export function QuoteHelper() {
  const { c } = useI18n();
  const copy = c.packagesPage.helper;
  const [panels, setPanels] = useState('12');
  const [property, setProperty] = useState<PropertyId>('home');
  const [result, setResult] = useState<{ low: number; high: number } | null | 'quote'>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const count = Number(panels);
    if (!isValidPanelCount(count)) {
      setError(copy.invalid);
      setResult(null);
      return;
    }
    setError(null);
    if (isQuoteOnly(count)) {
      setResult('quote');
      return;
    }
    setResult(estimateRangeByProperty(property, count));
  };

  return (
    <div className="card p-4 sm:p-6">
      <h3 className="text-xl">{copy.title}</h3>
      <p className="mt-1.5 text-sm text-ink/65">{copy.lead}</p>
      <form className="mt-5 grid gap-4" onSubmit={submit} noValidate>
        <div>
          <label className="field-label" htmlFor="qh-panels">
            {copy.panelsLabel}
          </label>
          <input
            id="qh-panels"
            className="input"
            type="number"
            inputMode="numeric"
            min={1}
            max={200}
            value={panels}
            onChange={(e) => setPanels(e.target.value)}
            aria-describedby="qh-hint"
            aria-invalid={error ? 'true' : undefined}
          />
          <p id="qh-hint" className="mt-1.5 text-xs text-ink/55">
            {copy.panelsHint}
          </p>
        </div>
        <div>
          <label className="field-label" htmlFor="qh-property">
            {copy.propertyLabel}
          </label>
          <select
            id="qh-property"
            className="select"
            value={property}
            onChange={(e) => setProperty(e.target.value as PropertyId)}
          >
            {PROPERTY_IDS.map((id) => (
              <option key={id} value={id}>
                {c.labels.properties[id]}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-primary" type="submit">
          {copy.action}
        </button>
      </form>
      {error ? (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      {result && result !== 'quote' ? (
        <div className="mt-4 rounded-xl border border-mint-300 bg-mint-50 px-4 py-3" role="status">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{copy.resultLabel}</p>
          <p className="mt-1 text-xl font-semibold text-forest-950">
            {formatPKR(result.low)} – {formatPKR(result.high)}
          </p>
          <p className="mt-1 text-sm text-ink/65">
            {panels} {copy.panelsWord} · {c.labels.properties[property]}
          </p>
        </div>
      ) : null}
      {result === 'quote' ? (
        <div className="mt-4 rounded-xl border border-forest-950/10 bg-mist px-4 py-3" role="status">
          <p className="font-semibold text-forest-950">{copy.quoteTitle}</p>
          <p className="mt-1 text-sm text-ink/70">{copy.quoteBody}</p>
          <a className="btn-outline btn-sm mt-3" href="/contact">
            {copy.requestQuote}
          </a>
        </div>
      ) : null}
      {result ? (
        <button
          className="btn-ghost btn-sm mt-3"
          type="button"
          onClick={() => {
            setResult(null);
            setError(null);
          }}
        >
          {copy.reset}
        </button>
      ) : null}
      <p className="mt-3 text-xs leading-relaxed text-ink/55">{copy.disclaimer}</p>
    </div>
  );
}

export function PackageCards({ compact = false }: { compact?: boolean }) {
  const { c } = useI18n();
  const cards = c.packagesPage.cards;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 xl:gap-4">
        {(Object.keys(cards) as Array<keyof typeof cards>).map((id) => {
          const card = cards[id];
          const meta = PACKAGES[id];
          const included = compact ? card.included.slice(0, 4) : card.included;
          const excluded = compact ? card.excluded.slice(0, 2) : card.excluded;
          return (
            <article
              key={id}
              className={`relative flex flex-col rounded-3xl border bg-white p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-card ${
                meta.popular ? 'border-2 border-mint-400 shadow-card' : 'border-forest-950/10'
              }`}
            >
              {meta.popular ? (
                <span className="badge mb-2.5 self-start bg-mint-400 text-forest-950">{c.labels.popular}</span>
              ) : null}
              <h3 className="text-[17px] leading-snug">{card.name}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink/65">{card.tagline}</p>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-1.5 text-forest-950">
                {meta.customQuote ? <span className="text-sm font-semibold text-ink/60">{c.packagesPage.priceFrom}</span> : null}
                <span className="bdi-ltr text-[26px] font-semibold leading-none tracking-tight">{formatPKR(meta.price)}</span>
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink/55">
                {meta.visitsPerYear > 1 ? c.labels.visitsPerYear.replace('{n}', String(meta.visitsPerYear)) : c.labels.oneVisit}
                {' · '}
                {c.packagesPage.estimatedShort}
                {meta.unit === 'per_visit' ? ` ${c.common.perVisit}` : ''}
              </p>
              <div className="my-4 h-px bg-forest-950/10" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{c.packagesPage.includedTitle}</p>
              <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed text-ink/75">
                {included.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink/40">{c.packagesPage.excludedTitle}</p>
              <ul className="mt-1.5 grid gap-1 text-[13px] leading-relaxed text-ink/50">
                {excluded.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink/30" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <a
                className={`${meta.popular ? 'btn-primary' : 'btn-outline'} btn-sm mt-5 w-full`}
                href={meta.customQuote ? '/who-we-serve#contract' : `/book?package=${id}`}
              >
                {meta.customQuote ? c.packagesPage.ctaContract : c.packagesPage.ctaSelect}
                <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
              </a>
            </article>
          );
        })}
      </div>
      <p className="mt-6 text-center text-sm text-ink/60">{c.packagesPage.note}</p>
    </>
  );
}
