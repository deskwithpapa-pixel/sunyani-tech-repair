export const POLICY_LAST_UPDATED = "1 November 2026";

export const POLICY_VERSIONS = {
  privacy: "2026-11-01",
  terms: "2026-11-01",
} as const;

export type PolicyType = keyof typeof POLICY_VERSIONS;
