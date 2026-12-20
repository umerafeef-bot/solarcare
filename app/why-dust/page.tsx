'use client';

import { Badge, LinkButton, Note, PageHeader, SectionHeading } from '@/components/ui/Page';
import { DustSlider } from '@/components/site/DustSlider';
import { useI18n } from '@/components/providers/LanguageProvider';

export default function WhyDustPage() {
  const { c } = useI18n();
  const d = c.dustPage;

  return (
    <>
      <PageHeader eyebrow={d.eyebrow} title={d.title} lead={d.lead} />

      <section className="section-pad" aria-labelledby="mechanism-heading">
        <div className="container-x grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading
              eyebrow={c.home.why.eyebrow}
              title={<span id="mechanism-heading">{d.problemTitle}</span>}
              lead={d.problemBody}
            />
            <div className="mt-6 rounded-2xl border border-forest-200 bg-forest-50 p-4 sm:p-5">
              <p className="eyebrow">{d.promiseLabel}</p>
              <p className="mt-2 text-[15px] leading-relaxed font-medium text-forest-950">{d.promise}</p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                { src: '/images/panel-before.jpg', label: d.beforeAfter.beforeLabel },
                { src: '/images/panel-after.jpg', label: d.beforeAfter.afterLabel },
              ].map((shot) => (
                <figure key={shot.src} className="overflow-hidden rounded-2xl border border-forest-950/10">
                  <img
                    src={shot.src}
                    alt={`${shot.label} — ${d.beforeAfter.note}`}
                    width={960}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="block aspect-[4/3] w-full object-cover"
                  />
                  <figcaption className="px-3 py-2 text-xs font-semibold text-ink/65">{shot.label}</figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink/55">{d.beforeAfter.note}</p>
          </div>
          <div className="lg:col-span-6">
            <DustSlider compact />
          </div>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="build-heading">
        <div className="container-x">
          <SectionHeading title={<span id="build-heading">{d.buildTitle}</span>} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {d.buildCards.map((card, i) => (
              <article key={card.title} className="card p-4 sm:p-5">
                <span className="text-xs font-semibold tabular-nums text-forest-600">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-1 text-lg leading-snug">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{card.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad" aria-labelledby="consequences-heading">
        <div className="container-x">
          <SectionHeading title={<span id="consequences-heading">{d.consequencesTitle}</span>} />
          <div className="mt-6 table-wrap">
            <table className="data-table">
              <caption className="sr-only">{d.consequencesTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{d.consequenceHead.consequence}</th>
                  <th scope="col">{d.consequenceHead.means}</th>
                </tr>
              </thead>
              <tbody>
                {d.consequences.map((row) => (
                  <tr key={row.consequence}>
                    <th scope="row" className="px-4 py-3 text-start align-top font-semibold text-forest-950">
                      {row.consequence}
                    </th>
                    <td>{row.means}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="data-heading">
        <div className="container-x grid gap-6 lg:grid-cols-2">
          <div className="card p-4 sm:p-6">
            <h2 className="text-xl sm:text-2xl" id="data-heading">{d.nrelTitle}</h2>
            <div className="mt-3">
              <Badge tone="sourced">{d.nrelLabel}</Badge>
            </div>
            <p className="mt-3 text-[16px] leading-relaxed font-medium text-forest-950">{d.nrelFact}</p>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">{d.nrelNote}</p>
          </div>
          <div className="card p-4 sm:p-6">
            <h2 className="text-xl sm:text-2xl">{d.curveTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">{d.curveBody}</p>
          </div>
        </div>
      </section>

      <section className="section-pad" aria-labelledby="rain-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading title={<span id="rain-heading">{d.rainTitle}</span>} lead={d.rainLead} />
            <ul className="mt-4 grid gap-2">
              {d.rainPoints.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/75">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-4 sm:p-6">
            <h2 className="text-xl">{d.checkTitle}</h2>
            <ul className="mt-3 grid gap-2 text-[15px] leading-relaxed text-ink/75">
              {d.checkList.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-forest-950 on-dark py-12 text-white">
        <div className="container-x flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-[15px] leading-relaxed text-white/80">{c.home.why.promise}</p>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/book" variant="mint">
              {d.ctaBook}
            </LinkButton>
            <LinkButton href="/how-it-works" variant="white">
              {c.nav.howItWorks}
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
