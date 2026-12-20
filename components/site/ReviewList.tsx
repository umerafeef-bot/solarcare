'use client';

import { Star } from 'lucide-react';
import { LinkButton, PageHeader } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';

export type PublicReview = {
  id: number;
  rating: number;
  display_name: string;
  body: string;
  created_at: string;
  is_demo: number;
};

export function ReviewList({ reviews }: { reviews: PublicReview[] }) {
  const { c, locale } = useI18n();
  const p = c.reviewsPage;

  if (reviews.length === 0) {
    return (
      <div className="card p-6 text-center sm:p-10">
        <span className="badge-est">{p.noneYetBadge}</span>
        <h2 className="mt-3 text-xl sm:text-2xl">{p.emptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink/65">{p.emptyBody}</p>
        <div className="mt-4 flex justify-center">
          <LinkButton href="/account" variant="outline">
            {p.cta}
          </LinkButton>
        </div>
      </div>
    );
  }

  return (
    <ul className="grid gap-4">
      {reviews.map((review) => (
        <li key={review.id} className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-forest-950">{review.display_name}</p>
            <span className="badge-src">{p.verified}</span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-sm text-forest" aria-label={p.stars.replace('{n}', String(review.rating))}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                aria-hidden="true"
                className={`h-4 w-4 ${n <= review.rating ? 'fill-mint-500 text-mint-500' : 'text-ink/25'}`}
              />
            ))}
            {review.is_demo ? <span className="badge-demo ms-1">{c.common.demoBadge}</span> : null}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{review.body}</p>
          <p className="mt-2 text-xs text-ink/50">
            {p.leftOn.replace('{date}', new Date(review.created_at).toLocaleDateString(locale))}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function ReviewsHeader() {
  const { c } = useI18n();
  const p = c.reviewsPage;
  return <PageHeader eyebrow={p.eyebrow} title={p.title} lead={p.lead} />;
}

export function ReviewsIntro() {
  const { c } = useI18n();
  const p = c.reviewsPage;
  return (
    <div className="card p-4 sm:p-5">
      <h2 className="text-lg">{p.howTitle}</h2>
      <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-ink/70">
        {p.howPoints.map((point) => (
          <li key={point} className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-600" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <LinkButton href="/book" variant="outline">
          {c.common.bookService}
        </LinkButton>
      </div>
    </div>
  );
}
