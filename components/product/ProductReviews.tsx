import { intlLocale } from "@/lib/i18n/messages";
import type { ProductDetail } from "@/lib/api";
import ReviewAvatar from "./ReviewAvatar";
import Stars from "@/components/Stars";
import { getLocale, getT } from "@/lib/i18n/server";

export default async function ProductReviews({ product }: { product: ProductDetail }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const dateFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const { reviews, rating } = product;

  // How many reviews gave each star value, 5 → 1
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  return (
    <section id="reviews" className="pdp-reviews">
      <h2 className="pdp-section-title">{t("reviews.title")}</h2>

      {reviews.length === 0 ? (
        <p className="pdp-reviews__empty">{t("reviews.empty")}</p>
      ) : (
        <div className="pdp-reviews__layout">
          <div className="pdp-reviews__summary">
            <span className="pdp-reviews__average">{rating.average.toFixed(1)}</span>
            <Stars value={rating.average} size={22} />
            <span className="pdp-reviews__total">{t("product.reviewsCount", { n: rating.count })}</span>

            <ul className="pdp-reviews__bars">
              {distribution.map(({ star, count }) => (
                <li key={star}>
                  <span>{star} ★</span>
                  <span className="pdp-reviews__bar">
                    <span style={{ width: `${(count / reviews.length) * 100}%` }} />
                  </span>
                  <span className="pdp-reviews__bar-count">{count}</span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="pdp-reviews__list">
            {reviews.map((review) => {
              const name = review.display_name || t("common.customer");
              return (
                <li key={review.id} className="review">
                  <ReviewAvatar src={review.display_avatar} name={name} />
                  <div className="review__body">
                    <div className="review__head">
                      <span className="review__name">{name}</span>
                      <time className="review__date" dateTime={review.created_at}>
                        {dateFormat.format(new Date(review.created_at))}
                      </time>
                    </div>
                    <Stars value={review.rating} size={14} />
                    {review.comment && <p className="review__comment">{review.comment}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
