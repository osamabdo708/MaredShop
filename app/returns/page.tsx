import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

export function generateMetadata() {
  return policyMetadata("returns_and_exchange");
}

export default function Page() {
  return <PolicyPage policyKey="returns_and_exchange" />;
}
