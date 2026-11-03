import type { Metadata } from "next";
import Link from "next/link";
import { getStore } from "@/lib/api";
import { POLICIES, getPolicy, type PolicyKey } from "@/lib/policies";
import { breadcrumbJsonLd, metaDescription, pageMetadata } from "@/lib/seo";
import Header from "./Header";
import Footer from "./Footer";
import JsonLd from "./JsonLd";
import { WhatsAppIcon } from "./icons";
import { getLocale, getT } from "@/lib/i18n/server";
import { createT } from "@/lib/i18n/messages";

export async function policyMetadata(key: PolicyKey): Promise<Metadata> {
  const [store, locale, t] = await Promise.all([getStore(), getLocale(), getT()]);
  const policy = getPolicy(key);
  const title = t(policy.title);
  const text = store[key]?.trim();
  return pageMetadata({
    store,
    locale,
    title,
    description: text ? metaDescription(text) : `${title} — ${store.name}`,
    path: policy.path,
    // Nothing worth indexing until the store writes it
    noindex: !text,
  });
}

type Block = { type: "heading" | "paragraph"; text: string } | { type: "list"; items: string[] };

const BULLET = /^\s*(?:[-•*▪]|\d+[.)-])\s+/;

// Plain text from the dashboard → headings, paragraphs and lists.
// Blank lines separate blocks; "#" lines or short lines ending in ":" are headings.
function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let list: string[] = [];
    let para: string[] = [];
    const flush = () => {
      if (list.length) blocks.push({ type: "list", items: list });
      if (para.length) blocks.push({ type: "paragraph", text: para.join("\n") });
      list = [];
      para = [];
    };
    for (const line of lines) {
      if (line.startsWith("#") || (line.endsWith(":") && line.length <= 60)) {
        flush();
        blocks.push({ type: "heading", text: line.replace(/^#+\s*/, "").replace(/:$/, "") });
      } else if (BULLET.test(line)) {
        if (para.length) flush();
        list.push(line.replace(BULLET, ""));
      } else {
        if (list.length) flush();
        para.push(line);
      }
    }
    flush();
  }
  return blocks;
}

export default async function PolicyPage({ policyKey }: { policyKey: PolicyKey }) {
  const [store, t] = await Promise.all([getStore(), getT()]);
  const policy = getPolicy(policyKey);
  const title = t(policy.title);
  // Messages to the store are always in Arabic
  const storeT = createT("ar");
  const text = store[policyKey]?.trim();
  const whatsapp = store.channels?.buy_now?.whatsapp;

  return (
    <>
      <Header store={store} variant="solid" />

      <main className="policy-page">
        <JsonLd
          data={breadcrumbJsonLd([
            [t("nav.home"), "/"],
            [title, policy.path],
          ])}
        />

        <section className="policy-hero">
          <div className="container">
            <nav className="breadcrumb" aria-label={t("nav.breadcrumb")}>
              <Link href="/">{t("nav.home")}</Link>
              <span aria-hidden>‹</span>
              <span className="breadcrumb__current">{title}</span>
            </nav>
            <h1 className="policy-hero__title">{title}</h1>
            <p className="policy-hero__intro">{t(policy.intro)}</p>
          </div>
        </section>

        <div className="container policy-layout">
          <article className="policy-content">
            {text ? (
              toBlocks(text).map((block, i) => {
                if (block.type === "heading") return <h2 key={i}>{block.text}</h2>;
                if (block.type === "list")
                  return (
                    <ul key={i}>
                      {block.items.map((item, j) => (
                        <li key={j}>{item}</li>
                      ))}
                    </ul>
                  );
                return <p key={i}>{block.text}</p>;
              })
            ) : (
              <div className="policy-content__empty">
                <p>{t("policy.notPublished", { title })}</p>
                <p>{t("policy.askUs")}</p>
              </div>
            )}
          </article>

          <aside className="policy-aside">
            <nav className="policy-nav" aria-label={t("policy.storePolicies")}>
              <h2 className="filter-card__title">{t("policy.storePolicies")}</h2>
              <ul>
                {POLICIES.map((p) => (
                  <li key={p.key}>
                    <Link
                      href={p.path}
                      className={`filter-link${p.key === policyKey ? " filter-link--active" : ""}`}
                      aria-current={p.key === policyKey ? "page" : undefined}
                    >
                      <span className="filter-link__name">{t(p.title)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {whatsapp && (
              <div className="policy-help">
                <strong>{t("policy.question")}</strong>
                <span>{t("policy.teamReady")}</span>
                <a
                  href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`مرحباً، لدي استفسار بخصوص ${storeT(policy.title)}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="buy-btn buy-btn--whatsapp"
                >
                  <WhatsAppIcon size={18} />
                  {t("policy.contactWhatsapp")}
                </a>
              </div>
            )}
          </aside>
        </div>
      </main>

      <Footer store={store} />
    </>
  );
}
