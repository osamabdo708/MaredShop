import Breadcrumb, { type Crumb } from "./Breadcrumb";

// Full-width tinted strip holding only the breadcrumb (same tint as the
// page headers). Used on /shop, /offers, store home and product pages.
export default function CrumbsStrip({ items, children }: { items: Crumb[]; children?: React.ReactNode }) {
  return (
    <div className="page-crumbs">
      <div className="container">
        <Breadcrumb items={items} />
        {children}
      </div>
    </div>
  );
}
