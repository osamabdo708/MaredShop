import Link from "next/link";
import { getStore } from "@/lib/api";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getT } from "@/lib/i18n/server";

export default async function ProductNotFound() {
  const [store, t] = await Promise.all([getStore(), getT()]);

  return (
    <>
      <Header store={store} variant="solid" />
      <main className="product-page">
        <div className="container shop__empty">
          <p>{t("product.notFound")}</p>
          <Link href="/shop" className="btn btn--primary">
            {t("common.browseShop")}
          </Link>
        </div>
      </main>
      <Footer store={store} />
    </>
  );
}
