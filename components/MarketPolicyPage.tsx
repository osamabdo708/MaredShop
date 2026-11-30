import { intlLocale } from "@/lib/i18n/messages";
import PageHero from "./PageHero";
import Breadcrumb from "@/components/Breadcrumb";
import type { Metadata } from "next";
import Link from "next/link";
import { getMarketPolicy, MARKET_POLICY_UPDATED, type MarketPolicyKey } from "@/lib/market-policies";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import JsonLd from "./JsonLd";
import { DocumentIcon, ShieldCheckIcon } from "./icons";
import { getLocale, getT } from "@/lib/i18n/server";

const PAGES: { key: MarketPolicyKey; path: string }[] = [
  { key: "terms", path: "/terms" },
  { key: "privacy", path: "/privacy" },
];

export async function marketPolicyMetadata(key: MarketPolicyKey): Promise<Metadata> {
  const locale = await getLocale();
  const policy = getMarketPolicy(key, locale);
  return pageMetadata({
    locale,
    title: policy.title,
    description: policy.intro,
    path: key === "terms" ? "/terms" : "/privacy",
  });
}

// MaredShop's own terms / privacy page
export default async function MarketPolicyPage({ policyKey }: { policyKey: MarketPolicyKey }) {
  const [locale, t] = await Promise.all([getLocale(), getT()]);
  const policy = getMarketPolicy(policyKey, locale);
  const path = policyKey === "terms" ? "/terms" : "/privacy";
  const updated = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(MARKET_POLICY_UPDATED));

  return (
    <main className="policy-page">
      <PageHero
        crumbs={[{ label: policy.title }]}
        title={policy.title}
        lead={policy.intro}
        meta={t("marketPolicy.updated", { date: updated })}
      />

      <div className="container policy-layout">
        <article className="policy-content">

          {policy.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
              {section.list && (
                <ul>
                  {section.list.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>

        <aside className="policy-aside">
          <nav className="policy-nav" aria-label={t("marketPolicy.nav")}>
            <h2 className="filter-card__title">{t("marketPolicy.nav")}</h2>
            <ul>
              {PAGES.map((p) => {
                const active = p.key === policyKey;
                const Icon = p.key === "terms" ? DocumentIcon : ShieldCheckIcon;
                return (
                  <li key={p.key}>
                    <Link
                      href={p.path}
                      className={`filter-link${active ? " filter-link--active" : ""}`}
                      aria-current={active ? "page" : undefined}
                    >
                      <span className="filter-link__name policy-nav__name">
                        <Icon size={16} />
                        {getMarketPolicy(p.key, locale).title}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="policy-help">
            <strong>{t("marketPolicy.storeNoteTitle")}</strong>
            <span>{t("marketPolicy.storeNote")}</span>
            <Link href="/stores" className="cart-btn">
              {t("nav.stores")}
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
