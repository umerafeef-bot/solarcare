'use client';

import { LinkButton, Note, PageHeader, SectionHeading } from '@/components/ui/Page';
import { HowScene } from '@/components/home/HowScene';
import { useI18n } from '@/components/providers/LanguageProvider';

export default function HowItWorksPage() {
  const { c } = useI18n();
  const p = c.howPage;

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />

      <section className="section-pad" aria-labelledby="steps-heading">
        <div className="container-x">
          <SectionHeading title={<span id="steps-heading">{p.stepsTitle}</span>} />
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.steps.map((step, i) => (
              <li key={step.title} className="card card-lift p-4 sm:p-5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-forest text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 text-lg leading-snug">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="scene-heading">
        <div className="container-x">
          <SectionHeading title={<span id="scene-heading">{p.sceneHeading}</span>} />
          <div className="mt-8 grid gap-8 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <HowScene />
            </div>
            <div className="lg:col-span-2">
              <div className="card p-4 sm:p-5">
                <h3 className="text-xl">{p.detailTitle}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{p.detailBody}</p>
                <ul className="mt-4 grid gap-2 text-sm leading-relaxed text-ink/75">
                  {p.detailPoints.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-600" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <Note>{c.packagesPage.note}</Note>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <LinkButton href="/book">{p.cta}</LinkButton>
                <LinkButton href="/packages" variant="outline">
                  {c.nav.packages}
                </LinkButton>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
