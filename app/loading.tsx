import { getStore } from "@/lib/api";
import LogoLoaderMark from "@/components/LogoLoaderMark";

export default async function Loading() {
  const store = await getStore();
  return (
    <div className="page-loader page-loader--on" role="status" aria-live="polite">
      <LogoLoaderMark logoUrl={store.logo_url} storeName={store.name} />
    </div>
  );
}
