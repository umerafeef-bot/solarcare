import { ReviewList, ReviewsHeader, ReviewsIntro } from '@/components/site/ReviewList';
import { getReviews } from '@/lib/services';

export const metadata = {
  title: 'Reviews',
  description: 'Verified reviews from customers with completed SolarCare solar panel cleaning visits in Gujranwala.',
};

export const dynamic = 'force-dynamic';

export default function ReviewsPage() {
  const reviews = getReviews().map((review) => ({
    id: review.id,
    rating: review.rating,
    display_name: review.display_name,
    body: review.body,
    created_at: review.created_at,
    is_demo: review.is_demo,
  }));

  return (
    <>
      <ReviewsHeader />
      <section className="section-pad">
        <div className="container-x grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ReviewList reviews={reviews} />
          </div>
          <aside className="lg:col-span-4">
            <ReviewsIntro />
          </aside>
        </div>
      </section>
    </>
  );
}
