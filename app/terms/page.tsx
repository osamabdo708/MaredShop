import MarketPolicyPage, { marketPolicyMetadata } from "@/components/MarketPolicyPage";

export function generateMetadata() {
  return marketPolicyMetadata("terms");
}

export default function TermsPage() {
  return <MarketPolicyPage policyKey="terms" />;
}
