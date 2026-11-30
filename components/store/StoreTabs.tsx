"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BagIcon, BoxIcon, DocumentIcon, HomeIcon, PercentIcon, TagIcon } from "@/components/icons";

// Icons by name (components can't be passed from the server header)
const ICONS = {
  home: HomeIcon,
  products: BagIcon,
  wholesale: BoxIcon,
  offers: TagIcon,
  discounted: PercentIcon,
  policy: DocumentIcon,
} as const;

export type TabIcon = keyof typeof ICONS;

type Tab = {
  href: string;
  label: string;
  exact: boolean;
  count?: number | null;
  /** Only active when this query param has this value (e.g. section=discounted) */
  match?: { param: string; value: string };
  /** Smaller tab (policies) */
  minor?: boolean;
  icon?: TabIcon;
};

function TabsInner({ tabs, params }: { tabs: Tab[]; params: URLSearchParams | null }) {
  const pathname = decodeURIComponent(usePathname());
  const pathOf = (href: string) => decodeURIComponent(href.split("?")[0]);
  // Tabs that only differ by a query param share a path; the param picks one
  const matched = (tab: Tab) => Boolean(tab.match && params?.get(tab.match.param) === tab.match.value);

  return (
    <nav className="shead__tabs">
      {tabs.map((tab) => {
        const path = pathOf(tab.href);
        const onPath = tab.exact ? pathname === path : pathname.startsWith(path);
        const siblingMatched = tabs.some((o) => o !== tab && o.match && pathOf(o.href) === path && matched(o));
        const active = tab.match ? onPath && matched(tab) : onPath && !siblingMatched;
        const Icon = tab.icon ? ICONS[tab.icon] : null;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`shead__tab${tab.minor ? " shead__tab--minor" : ""}${active ? " shead__tab--active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {Icon && <Icon size={tab.minor ? 15 : 17} className="shead__tab-icon" />}
            {tab.label}
            {tab.count != null && <span className="shead__tab-count">{tab.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function WithParams({ tabs }: { tabs: Tab[] }) {
  const params = useSearchParams();
  return <TabsInner tabs={tabs} params={new URLSearchParams(params.toString())} />;
}

export default function StoreTabs({ tabs }: { tabs: Tab[] }) {
  return (
    <Suspense fallback={<TabsInner tabs={tabs} params={null} />}>
      <WithParams tabs={tabs} />
    </Suspense>
  );
}
