'use client';

import { LinkButton, PageHeader } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';

export default function NotFound() {
  const { c } = useI18n();
  return (
    <>
      <PageHeader eyebrow="404" title={c.ui.pageNotFound} lead={c.ui.backHome} />
      <section className="section-pad">
        <div className="container-x flex flex-wrap gap-3">
          <LinkButton href="/">{c.ui.backHome}</LinkButton>
          <LinkButton href="/book" variant="outline">{c.common.bookService}</LinkButton>
        </div>
      </section>
    </>
  );
}
