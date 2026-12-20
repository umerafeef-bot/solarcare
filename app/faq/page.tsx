'use client';

import { ChevronDown } from 'lucide-react';
import { LinkButton, PageHeader } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';

export default function FaqPage() {
  const { c } = useI18n();
  const p = c.faqPage;

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
      <section className="section-pad">
        <div className="container-x max-w-3xl">
          <div className="grid gap-3">
            {p.items.map((item) => (
              <details key={item.q} className="group card px-4 py-1 sm:px-5">
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] font-semibold text-forest-950 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-600 transition group-open:rotate-180" />
                </summary>
                <p className="pb-4 text-[15px] leading-relaxed text-ink/75">{item.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href="/contact">{p.cta}</LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
