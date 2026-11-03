import Link from "next/link";
import type { Offer, Store } from "@/lib/api";
import { offerDealLabel, offerHref, offerTypeLabel } from "@/lib/offers";
import SafeImage from "@/components/SafeImage";
import OfferOrderButtons from "@/components/offers/OfferOrderButtons";
import OfferCountdown from "@/components/offers/OfferCountdown";
import SectionHeader from "./SectionHeader";
import OffersSlider from "./OffersSlider";
import { getT } from "@/lib/i18n/server";

export default async function OffersSection({ offers, store }: { offers: Offer[]; store: Store }) {
  if (offers.length === 0) return null;
  const t = await getT();

  return (
    <section className="home-section home-section--tinted">
      <div className="container">
        <SectionHeader title={t("home.offers")} subtitle={t("home.offersSubtitle")} href="/offers" />

        <OffersSlider>
          {offers.map((offer) => {
            const deal = offerDealLabel(offer, t);
            const showSummary = offer.summary && offer.summary !== offer.name;

            return (
              <article key={offer.id} className="offer-slide">
                <div className="offer-slide__info">
                  <span className="offer-type">
                    {offerTypeLabel(offer.offer_type, t)}
                  </span>
                  <h3 className="offer-slide__name">{offer.name}</h3>
                  {showSummary && <p className="offer-slide__summary">{offer.summary}</p>}
                  {deal && <span className="offer-slide__deal">{deal}</span>}
                  <OfferCountdown
                    startsAt={offer.starts_at}
                    endsAt={offer.ends_at}
                  />

                  <div className="offer-slide__actions">
                    <Link href={offerHref(offer)} className="btn offer-slide__details">
                      {t("offers.details")}
                    </Link>
                    <OfferOrderButtons offer={offer} store={store} />
                  </div>
                </div>

                {offer.image_url && (
                  <Link href={offerHref(offer)} className="offer-slide__media" tabIndex={-1}>
                    <span className="offer-slide__ribbon">{t("offers.special")}</span>
                    <SafeImage
                      src={offer.image_url}
                      alt={offer.name}
                      fill
                      skeleton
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
