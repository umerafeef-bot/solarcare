'use client';

import { LinkButton, Note, PageHeader, SectionHeading } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useChat } from '@/components/site/useChat';

export default function InnovationPage() {
  const { c } = useI18n();
  const p = c.innovationPage;
  const { open } = useChat();

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
      <section className="section-pad" aria-labelledby="innov-heading">
        <div className="container-x">
          <SectionHeading title={<span id="innov-heading">{p.eyebrow}</span>} />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {p.items.map((item, i) => (
              <article key={item.title} className="card p-4 sm:p-5">
                <span className="text-xs font-semibold tabular-nums text-forest-600">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-1 text-lg leading-snug">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad bg-mist" aria-labelledby="assistant-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading title={<span id="assistant-heading">{p.howTitle}</span>} />
            <ul className="mt-4 grid gap-2 text-[15px] leading-relaxed text-ink/75">
              {p.howPoints.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-500" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <Note>{p.note}</Note>
          </div>
          <div className="card flex flex-col justify-center p-5 sm:p-6">
            <p className="text-lg font-semibold text-forest-950">{p.tryTitle}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">{p.tryBody}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn-primary" type="button" onClick={() => open()}>
                {p.tryCta}
              </button>
              <LinkButton href="/packages" variant="outline">
                {c.nav.packages}
              </LinkButton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
