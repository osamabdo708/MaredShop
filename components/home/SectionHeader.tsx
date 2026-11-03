import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  const t = await getT();
  return (
    <div className="section-head">
      <div>
        <h2 className="section-head__title">{title}</h2>
        {subtitle && <p className="section-head__subtitle">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="section-head__link">
          {linkLabel ?? t("common.viewAll")}
          <span aria-hidden className="dir-arrow">
            ←
          </span>
        </Link>
      )}
    </div>
  );
}
