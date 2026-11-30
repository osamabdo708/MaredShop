import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BagIcon, HomeIcon, SearchIcon, StoreIcon } from "./icons";
import { getT } from "@/lib/i18n/server";

// Friendly 404 used for missing pages, stores, products and offers
export default async function NotFoundView({
  title,
  text,
}: {
  title?: string;
  text?: string;
}) {
  const t = await getT();

  return (
    <main className="nf">
      <div className="container nf__inner">
        <div className="nf__art" aria-hidden>
          <span className="nf__code">404</span>
          <span className="nf__halo" />
          <Image src={BRAND.logo} alt="" width={220} height={220} className="nf__genie" priority />
        </div>

        <h1 className="nf__title">{title ?? t("notFound.title")}</h1>
        <p className="nf__text">{text ?? t("notFound.text")}</p>

        <form action="/shop" className="market-search nf__search" role="search">
          <SearchIcon size={20} className="market-search__icon" />
          <input
            type="search"
            name="q"
            placeholder={t("search.placeholder")}
            aria-label={t("search.label")}
            className="market-search__input"
            enterKeyHint="search"
          />
          <button type="submit" className="btn btn--primary market-search__btn">
            {t("market.search")}
          </button>
        </form>

        <nav className="nf__links" aria-label={t("notFound.helpful")}>
          <Link href="/" className="nf__link">
            <HomeIcon size={20} />
            {t("nav.home")}
          </Link>
          <Link href="/stores" className="nf__link">
            <StoreIcon size={20} />
            {t("nav.stores")}
          </Link>
          <Link href="/shop" className="nf__link">
            <BagIcon size={20} />
            {t("nav.allProducts")}
          </Link>
        </nav>
      </div>
    </main>
  );
}
