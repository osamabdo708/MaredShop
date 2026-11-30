import NotFoundView from "@/components/NotFoundView";
import { getT } from "@/lib/i18n/server";

export default async function ProductNotFound() {
  const t = await getT();
  return <NotFoundView title={t("notFound.productTitle")} text={t("product.notFound")} />;
}
