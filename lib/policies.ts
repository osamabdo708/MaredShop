import type { Store } from "./api";
import type { MessageKey } from "./i18n/messages";

export type PolicyKey = "returns_and_exchange" | "privacy_policy" | "terms_and_conditions";

export const POLICIES: { key: PolicyKey; path: string; title: MessageKey; intro: MessageKey }[] = [
  {
    key: "returns_and_exchange",
    path: "/returns",
    title: "policy.returns",
    intro: "policy.returnsIntro",
  },
  {
    key: "privacy_policy",
    path: "/privacy",
    title: "policy.privacy",
    intro: "policy.privacyIntro",
  },
  {
    key: "terms_and_conditions",
    path: "/terms",
    title: "policy.terms",
    intro: "policy.termsIntro",
  },
];

export function getPolicy(key: PolicyKey) {
  return POLICIES.find((p) => p.key === key)!;
}

// Policies the store has filled in
export function availablePolicies(store: Store) {
  return POLICIES.filter((p) => store[p.key]?.trim());
}
