'use client';

import { LinkButton, PageHeader, SectionHeading } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';

export default function SustainabilityPage() {
  const { c } = useI18n();
  const p = c.sustainPage;

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />

      <section className="section-pad" aria-labelledby="sustain-heading">
        <div className="container-x">
          <SectionHeading title={<span id="sustain-heading">{p.eyebrow}</span>} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {p.items.map((item) => (
              <article key={item.title} className="card p-4 sm:p-5">
                <h3 className="text-lg leading-snug">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad bg-forest-950 on-dark text-white" aria-labelledby="campaign-heading">
        <div className="container-x grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-2xl text-white sm:text-3xl" id="campaign-heading">{p.campaignTitle}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/75">{p.campaignLead}</p>
            <blockquote className="mt-6 rounded-2xl border border-mint-300/30 bg-white/5 p-4">
              <p className="font-display text-lg leading-relaxed text-mint-200">{p.quote}</p>
              <footer className="mt-2 text-sm text-white/70">{p.quoteTranslation}</footer>
            </blockquote>
          </div>
          <ul className="grid gap-3 lg:col-span-7">
            {p.campaignPoints.map((point) => (
              <li key={point.title} className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <p className="font-semibold text-white">{point.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-white/70">{point.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-x">
          <LinkButton href="/book">{p.cta}</LinkButton>
        </div>
      </section>
    </>
  );
}
