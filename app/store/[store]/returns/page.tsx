import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

type Params = Promise<{ store: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  return policyMetadata((await params).store, "returns_and_exchange");
}

export default async function Page({ params }: { params: Params }) {
  return <PolicyPage storeSlug={(await params).store} policyKey="returns_and_exchange" />;
}
