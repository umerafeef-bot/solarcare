'use client';

import { LinkButton, Note, PageHeader, SectionHeading } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';

export default function SafetyPage() {
  const { c } = useI18n();
  const p = c.safetyPage;

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />

      <section className="section-pad" aria-labelledby="method-heading">
        <div className="container-x">
          <SectionHeading title={<span id="method-heading">{p.methodTitle}</span>} lead={p.methodLead} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.methodPoints.map((point, i) => (
              <article key={point.title} className="card p-4 sm:p-5">
                <span className="text-xs font-semibold tabular-nums text-forest-600">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-1 text-lg leading-snug">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{point.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad bg-forest-950 on-dark text-white" aria-labelledby="crew-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div>
            <figure className="overflow-hidden rounded-3xl border border-white/15 bg-white/5">
              <img
                src="/images/crew-cleaning.jpg"
                alt={p.crewImageAlt}
                width={1100}
                height={825}
                loading="lazy"
                decoding="async"
                className="block aspect-[4/3] w-full object-cover"
              />
              <figcaption className="px-4 py-2.5 text-xs text-white/60">{c.common.illustrativeImage}</figcaption>
            </figure>
            <h2 className="mt-6 text-2xl text-white sm:text-3xl" id="crew-heading">{p.crewTitle}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/75">{p.crewLead}</p>
          </div>
          <ul className="grid gap-3">
            {p.crewPoints.map((point) => (
              <li key={point.title} className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <p className="font-semibold text-white">{point.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-white/70">{point.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad" aria-labelledby="hazard-heading">
        <div className="container-x">
          <SectionHeading title={<span id="hazard-heading">{p.hazardTitle}</span>} />
          <div className="mt-6 table-wrap">
            <table className="data-table">
              <caption className="sr-only">{p.hazardTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{p.hazardHead.hazard}</th>
                  <th scope="col">{p.hazardHead.control}</th>
                </tr>
              </thead>
              <tbody>
                {p.hazards.map((row) => (
                  <tr key={row.hazard}>
                    <th scope="row" className="px-4 py-3 text-start align-top font-semibold text-forest-950">
                      {row.hazard}
                    </th>
                    <td>{row.control}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="qa-heading">
        <div className="container-x">
          <SectionHeading title={<span id="qa-heading">{p.qaTitle}</span>} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {p.qaPoints.map((point) => (
              <article key={point.title} className="card p-4 sm:p-5">
                <h3 className="text-lg leading-snug">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{point.body}</p>
              </article>
            ))}
          </div>
          <Note>{p.promiseNote}</Note>
          <div className="mt-5 flex flex-wrap gap-3">
            <LinkButton href="/book">{p.cta}</LinkButton>
            <LinkButton href="/faq" variant="outline">
              {c.nav.faq}
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
