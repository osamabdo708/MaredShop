import NotFoundView from "@/components/NotFoundView";
import { getT } from "@/lib/i18n/server";

export default async function OfferNotFound() {
  const t = await getT();
  return <NotFoundView title={t("notFound.offerTitle")} text={t("offers.notFound")} />;
}
