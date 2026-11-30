import Link from "next/link";
import type { Offer } from "@/lib/api";
import { offerDealLabel, offerHref, offerTypeLabel } from "@/lib/offers";
import { previewText } from "@/lib/format";
import { mediaRatioStyle, resolveMedia } from "@/lib/media";
import MediaView from "@/components/MediaView";
import OfferCountdown from "@/components/offers/OfferCountdown";
import SectionHeader from "./SectionHeader";
import OffersSlider from "./OffersSlider";
import { getT } from "@/lib/i18n/server";
import { storePath } from "@/lib/paths";

export default async function OffersSection({ offers, storeSlug }: { offers: Offer[]; storeSlug: string }) {
  if (offers.length === 0) return null;
  const t = await getT();

  return (
    <section className="home-section home-section--tinted">
      <div className="container">
        <SectionHeader title={t("home.offers")} subtitle={t("home.offersSubtitle")} href={storePath(storeSlug, "/offers")} />

        <OffersSlider>
          {offers.map((offer) => {
            const deal = offerDealLabel(offer, t);
            const preview = previewText(
              offer.description && offer.description !== offer.name
                ? offer.description
                : offer.summary && offer.summary !== offer.name
                  ? offer.summary
                  : null,
              160,
            );

            const media = resolveMedia(offer);

            return (
              <article key={offer.id} className="offer-slide">
                <div className="offer-slide__info">
                  <span className="offer-type">
                    {offerTypeLabel(offer.offer_type, t)}
                  </span>
                  <h3 className="offer-slide__name">{offer.name}</h3>
                  {preview && preview !== deal && <p className="offer-slide__summary">{preview}</p>}
                  {deal && <span className="offer-slide__deal">{deal}</span>}
                  <OfferCountdown
                    startsAt={offer.starts_at}
                    endsAt={offer.ends_at}
                  />

                  <div className="offer-slide__actions">
                    <Link href={offerHref(offer, storeSlug)} className="btn offer-slide__details">
                      {t("offers.details")}
                    </Link>
                  </div>
                </div>

                {media && (
                  <Link
                    href={offerHref(offer, storeSlug)}
                    className="offer-slide__media"
                    tabIndex={-1}
                    style={mediaRatioStyle(media.ratio)}
                  >
                    <span className="offer-slide__ribbon">{t("offers.special")}</span>
                    <MediaView
                      media={media}
                      alt={offer.name}
                      sizes="(max-width: 860px) 90vw, 440px"
                      className="offer-slide__img"
                    />
                  </Link>
                )}
                <span className="shine" aria-hidden />
              </article>
            );
          })}
        </OffersSlider>
      </div>
    </section>
  );
}
