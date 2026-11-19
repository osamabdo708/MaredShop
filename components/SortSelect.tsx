"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ProductSort } from "@/lib/api";
import { useI18n } from "@/components/I18nProvider";
import { startPageTransition } from "@/components/PageLoader";

// Sort options as radio buttons; picking one navigates to that sort
export default function SortSelect({
  options,
  value,
  hrefs,
}: {
  options: { value: ProductSort; label: string }[];
  value: ProductSort;
  hrefs: Record<ProductSort, string>;
}) {
  const { t } = useI18n();
  const router = useRouter();
  // Show the new choice right away while the page reloads
  const [selected, setSelected] = useState(value);

  return (
    <fieldset className="sort-radios">
      <legend className="filter-card__title">{t("shop.sort")}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          className={`sort-radio${selected === o.value ? " sort-radio--active" : ""}`}
        >
          <input
            type="radio"
            name="sort"
            value={o.value}
            checked={selected === o.value}
            onChange={() => {
              setSelected(o.value);
              startPageTransition();
              router.push(hrefs[o.value], { scroll: false });
            }}
            className="sort-radio__input"
          />
          <span className="sort-radio__mark" aria-hidden />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}
