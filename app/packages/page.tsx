'use client';

import { LinkButton, Note, SectionHeading } from '@/components/ui/Page';
import { PackageCards, QuoteHelper } from '@/components/site/Packages';
import { useI18n } from '@/components/providers/LanguageProvider';
import { PACKAGES, PACKAGE_IDS, PROPERTY_AVERAGES, PROPERTY_IDS } from '@/lib/constants';
import { annualValue, formatPKR } from '@/lib/pricing';

export default function PackagesPage() {
  const { c } = useI18n();
  const p = c.packagesPage;

  return (
    <>
      <header className="border-b border-forest-950/10 bg-mist/60">
        <div className="container-x pb-10 pt-12 text-center sm:pt-16">
          <SectionHeading align="center" as="h1" eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
          <p className="badge-warn mt-5">{p.note}</p>
        </div>
      </header>

      <section className="section-pad !pt-12" aria-label={p.tableTitle}>
        <div className="container-x">
          <PackageCards />
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="table-heading">
        <div className="container-x">
          <SectionHeading title={<span id="table-heading">{p.tableTitle}</span>} />
          <div className="mt-6 table-wrap">
            <table className="data-table">
              <caption className="sr-only">{p.tableTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{p.tableHead.package}</th>
                  <th scope="col">{p.tableHead.visits}</th>
                  <th scope="col">{p.tableHead.price}</th>
                  <th scope="col">{p.tableHead.annual}</th>
                  <th scope="col">
                    <span className="sr-only">{p.ctaBook}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {PACKAGE_IDS.map((id) => {
                  const meta = PACKAGES[id];
                  const yearly = annualValue(id);
                  return (
                    <tr key={id}>
                      <th scope="row" className="px-4 py-3 text-start font-semibold text-forest-950">
                        {p.cards[id].name}
                        {meta.popular ? (
                          <span className="badge-est ms-2">{c.labels.popular}</span>
                        ) : null}
                      </th>
                      <td>{p.tableVisits[id]}</td>
                      <td>
                        <span className="bdi-ltr font-semibold">
                          {meta.customQuote ? `${p.priceFrom} ` : ''}
                          {formatPKR(meta.price)}
                        </span>
                        <span className="block text-xs text-ink/55">{p.estimatedShort}</span>
                      </td>
                      <td>
                        {yearly ? <span className="bdi-ltr">{formatPKR(yearly)}</span> : '—'}
                        {yearly ? <span className="block text-xs text-ink/55">{p.estimatedShort}</span> : null}
                      </td>
                      <td>
                        <a className="btn-outline btn-sm" href={meta.customQuote ? '/who-we-serve' : `/book?package=${id}`}>
                          {meta.customQuote ? p.ctaContract : p.ctaBook}
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section-pad" aria-labelledby="included-heading">
        <div className="container-x">
          <SectionHeading title={<span id="included-heading">{p.includedTitle} / {p.excludedTitle}</span>} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PACKAGE_IDS.map((id) => {
              const card = p.cards[id];
              return (
                <article key={id} className="card p-4 sm:p-5">
                  <h3 className="text-lg leading-snug">{card.name}</h3>
                  <h4 className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{p.includedTitle}</h4>
                  <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed text-ink/75">
                    {card.included.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-500" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                  <h4 className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">{p.excludedTitle}</h4>
                  <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed text-ink/55">
                    {card.excluded.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink/25" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="property-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div className="min-w-0">
            <SectionHeading
              title={<span id="property-heading">{p.propertyTitle}</span>}
              lead={p.propertyLead}
            />
            <div className="mt-6 table-wrap">
              <table className="data-table">
                <caption className="sr-only">{p.propertyTitle}</caption>
                <thead>
                  <tr>
                    <th scope="col">{c.packagesPage.helper.propertyLabel}</th>
                    <th scope="col">{p.tableHead.price}</th>
                  </tr>
                </thead>
                <tbody>
                  {PROPERTY_IDS.map((id) => (
                    <tr key={id}>
                      <th scope="row" className="px-4 py-3 text-start font-semibold text-forest-950">
                        {c.labels.properties[id]}
                      </th>
                      <td>
                        <span className="bdi-ltr">{formatPKR(PROPERTY_AVERAGES[id])}</span>
                        <span className="block text-xs text-ink/55">{p.estimatedShort}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Note>{p.propertyNote}</Note>
          </div>
          <div className="grid min-w-0 gap-4">
            <div id="quote" className="scroll-mt-24">
              <QuoteHelper />
            </div>
            <div className="card p-4 sm:p-5">
              <h3 className="text-lg">{p.comparisonTitle}</h3>
              <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed text-ink/75">
                {p.comparisonPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-forest-950 on-dark py-12 text-white">
        <div className="container-x flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-[15px] leading-relaxed text-white/80">{c.home.why.promise}</p>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/book" variant="mint">
              {c.common.bookService}
            </LinkButton>
            <LinkButton href="/contact" variant="white">
              {c.nav.contact}
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
