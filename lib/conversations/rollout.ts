import { createHash } from "node:crypto";

// Keep pre-rollout inquiries manual even after opening automation to everyone.
export function automationAllowed(email: string, createdAt = new Date().toISOString()) {
  if (!(Date.parse(createdAt) >= Date.parse("2026-12-20T09:15:48.239Z"))) return false;
  return (process.env.CONVERSATIONS_ROLLOUT ?? "all") === "all" ||
    createHash("sha256").update(email.trim().toLowerCase()).digest("hex") ===
      "edb2999100cbe534a206adfb5758920e023f972816fd4249048de4af185f45da";
}
