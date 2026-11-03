import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function OfferNotFound() {
  const t = await getT();

  return (
    <main className="offers-page">
      <div className="container shop__empty">
        <p>{t("offers.notFound")}</p>
        <Link href="/offers" className="btn btn--outline">
          {t("offers.browseCurrent")}
        </Link>
      </div>
    </main>
  );
}
