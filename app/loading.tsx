import { BRAND } from "@/lib/brand";
import LogoLoaderMark from "@/components/LogoLoaderMark";

export default function Loading() {
  return (
    <div className="page-loader page-loader--on" role="status" aria-live="polite">
      <LogoLoaderMark logoUrl={BRAND.logo} storeName={BRAND.nameAr} />
    </div>
  );
}
