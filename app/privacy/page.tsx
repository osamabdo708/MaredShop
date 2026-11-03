import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

export function generateMetadata() {
  return policyMetadata("privacy_policy");
}

export default function Page() {
  return <PolicyPage policyKey="privacy_policy" />;
}
