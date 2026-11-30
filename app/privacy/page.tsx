import MarketPolicyPage, { marketPolicyMetadata } from "@/components/MarketPolicyPage";

export function generateMetadata() {
  return marketPolicyMetadata("privacy");
}

export default function PrivacyPage() {
  return <MarketPolicyPage policyKey="privacy" />;
}
