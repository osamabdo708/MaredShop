import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

export function generateMetadata() {
  return policyMetadata("terms_and_conditions");
}

export default function Page() {
  return <PolicyPage policyKey="terms_and_conditions" />;
}
