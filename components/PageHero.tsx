import CrumbsStrip from "./CrumbsStrip";
import Breadcrumb, { type Crumb } from "./Breadcrumb";

// Page header used on every listing / info page (like /offers):
// breadcrumb, title, one-line lead, and optional extras (search box…)
export default function PageHero({
  crumbs,
  title,
  lead,
  meta,
  children,
  crumbsOnly = false,
}: {
  crumbs: Crumb[];
  title: React.ReactNode;
  lead?: React.ReactNode;
  /** Small line under the lead (e.g. "last updated") */
  meta?: React.ReactNode;
  children?: React.ReactNode;
  /** Only the breadcrumb (title kept for screen readers and search engines) */
  crumbsOnly?: boolean;
}) {
  if (crumbsOnly) {
    return (
      <CrumbsStrip items={crumbs}>
        <h1 className="sr-only">{title}</h1>
      </CrumbsStrip>
    );
  }

  return (
    <section className="page-hero">
      <div className="container">
        <Breadcrumb items={crumbs} />
        <h1 className="page-hero__title">{title}</h1>
        {lead && <p className="page-hero__lead">{lead}</p>}
        {meta && <p className="page-hero__meta">{meta}</p>}
        {children}
      </div>
    </section>
  );
}
