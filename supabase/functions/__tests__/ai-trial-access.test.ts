/**
 * A trial never grants AI the studio pays for (Studio decision D-S442.6, 2026-12-08).
 * Before this, requireAiAccess trusted user_metadata.trial_start, which the user can
 * write with auth.updateUser, so anyone could start or extend a closer-tier AI trial.
 * The tier now comes from resolveAiTier, which takes only the subscription row.
 * Run with: deno test --allow-env supabase/functions/__tests__/ai-trial-access.test.ts
 */

import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { AI_ENTITLEMENTS } from "../_shared/ai-entitlements.ts";
import { resolveAiQuotaPolicy, resolveAiTier } from "../_shared/ai-policy.ts";

const NOW = new Date("2026-12-08T12:00:00Z");

Deno.test("no subscription row means the free tier", () => {
  assertEquals(resolveAiTier(null, NOW), "free");
  assertEquals(resolveAiTier(undefined, NOW), "free");
});

Deno.test("a trial-shaped or inactive row never raises the tier", () => {
  assertEquals(resolveAiTier({ plan: "vault_sparked", status: "trial" }, NOW), "free");
  assertEquals(resolveAiTier({ plan: "closer", status: "trialing" }, NOW), "free");
  assertEquals(resolveAiTier({ plan: "closer", status: "canceled" }, NOW), "free");
  assertEquals(resolveAiTier({ plan: "closer", status: null }, NOW), "free");
});

Deno.test("an active, unexpired subscription sets the paid tier", () => {
  assertEquals(resolveAiTier({ plan: "closer", status: "active", current_period_end: "2026-12-31T00:00:00Z" }, NOW), "closer");
  assertEquals(resolveAiTier({ plan: "pro", status: "active", current_period_end: null }, NOW), "runner");
  assertEquals(resolveAiTier({ plan: "agency", status: "active" }, NOW), "house");
});

Deno.test("an expired or unknown plan falls back to free", () => {
  assertEquals(resolveAiTier({ plan: "closer", status: "active", current_period_end: "2026-12-01T00:00:00Z" }, NOW), "free");
  assertEquals(resolveAiTier({ plan: "made_up", status: "active" }, NOW), "free");
});

Deno.test("fails closed on an unreadable end date or an inherited key", () => {
  assertEquals(resolveAiTier({ plan: "closer", status: "active", current_period_end: "not a date" }, NOW), "free");
  assertEquals(resolveAiTier({ plan: "constructor", status: "active" }, NOW), "free");
  assertEquals(resolveAiTier({ plan: "toString", status: "active" }, NOW), "free");
});

Deno.test("no entitlement carries a trial allowance", () => {
  for (const [name, ent] of Object.entries(AI_ENTITLEMENTS)) {
    assertEquals((ent as Record<string, unknown>).trialLifetimeLimit, undefined, `${name} has a trial allowance`);
  }
});

Deno.test("an unpaid user resolves to the free policy", () => {
  const advisor = resolveAiQuotaPolicy({ tier: "free", isTrial: false, ...AI_ENTITLEMENTS.promoAdvisor });
  assertEquals(advisor, { limit: 3, window: "lifetime", windowKey: "lifetime" });
  const chat = resolveAiQuotaPolicy({ tier: "free", isTrial: false, ...AI_ENTITLEMENTS.promoChat, now: NOW });
  assertEquals(chat.limit, 0);
});
