import type { Store } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { BadgeStarIcon, GiftIcon, HeadsetIcon, ShieldCheckIcon, TruckIcon } from "./icons";
import { getT } from "@/lib/i18n/server";

// `onMedia` gives the card the hero's glass look
export default async function StoreFeatures({
  store,
  onMedia = false,
}: {
  store: Store;
  onMedia?: boolean;
}) {
  const t = await getT();
  const freeShipping = store.free_shipping?.enabled ? store.free_shipping : null;
  const features = [
    ...(freeShipping
      ? [
          {
            Icon: GiftIcon,
            title: t("features.freeShipping"),
            text:
              freeShipping.min_order > 0
                ? t("features.freeShippingFrom", { price: formatPrice(freeShipping.min_order) })
                : t("features.freeShippingAll"),
          },
        ]
      : []),
    {
      Icon: TruckIcon,
      title: t("features.shipping"),
      text: store.country?.name
        ? t("features.shippingTo", { country: store.country.name })
        : t("features.shippingAll"),
    },
    { Icon: ShieldCheckIcon, title: t("features.payment"), text: t("features.paymentText") },
    { Icon: HeadsetIcon, title: t("features.support"), text: t("features.supportText") },
    { Icon: BadgeStarIcon, title: t("features.quality"), text: t("features.qualityText") },
  ];

  return (
    <ul className={`features${onMedia ? " features--hero" : ""}`}>
      {features.map(({ Icon, title, text }) => (
        <li key={title} className="features__item">
          <Icon size={34} className="features__icon" />
          <span className="features__title">{title}</span>
          <span className="features__text">{text}</span>
        </li>
      ))}
    </ul>
  );
}
