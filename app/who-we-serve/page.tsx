'use client';

import { LinkButton, Note, PageHeader, SectionHeading } from '@/components/ui/Page';
import { ContractForm } from '@/components/forms/ContractForm';
import { useI18n } from '@/components/providers/LanguageProvider';

export default function WhoWeServePage() {
  const { c } = useI18n();
  const p = c.servePage;

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
      <section className="section-pad" aria-labelledby="segments-heading">
        <div className="container-x">
          <SectionHeading title={<span id="segments-heading">{p.title}</span>} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.segments.map((segment) => (
              <article key={segment.id} className="card card-lift p-4 sm:p-5">
                <h3 className="text-lg leading-snug">{segment.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{segment.why}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{p.needLabel}</p>
                <p className="text-sm text-ink/70">{segment.need}</p>
              </article>
            ))}
          </div>
          <Note>{c.packagesPage.note}</Note>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="contract-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow={p.contractEyebrow}
              title={<span id="contract-heading">{p.contractTitle}</span>}
              lead={p.contractLead}
            />
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton href="/packages" variant="outline">
                {p.otherCta}
              </LinkButton>
            </div>
          </div>
          <ContractForm />
        </div>
      </section>
    </>
  );
}
