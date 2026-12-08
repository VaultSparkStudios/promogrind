import type { AiEntitlement } from "./ai-access.ts";

/**
 * Server-owned AI entitlements. Every provider-backed edge function consumes
 * this registry so tier and lifetime ceilings cannot drift by copy.
 *
 * No trial ceilings: since 2026-12-08 a trial grants no AI the studio pays for
 * (Studio decision D-S442.6), and requireAiAccess never treats a user as on trial.
 */
export const AI_ENTITLEMENTS = {
  promoAdvisor: {
    feature: "promo_advisor",
    minTier: "free",
    dailyLimits: { scout: 10, runner: Infinity, closer: Infinity, house: Infinity },
    lifetimeLimits: { free: 3 },
  },
  promoChat: {
    feature: "promo_chat",
    minTier: "scout",
    dailyLimits: { scout: 20, runner: 50, closer: Infinity, house: Infinity },
  },
  aiActionPlan: {
    feature: "ai_action_plan",
    minTier: "runner",
    dailyLimits: { runner: 1, closer: 1, house: 3 },
  },
  stackBuilder: {
    feature: "stack_builder",
    minTier: "closer",
    dailyLimits: { closer: 5, house: 20 },
  },
  parseBetSlip: {
    feature: "parse_bet_slip",
    minTier: "closer",
    dailyLimits: { closer: 5, house: 20 },
  },
} satisfies Record<string, AiEntitlement>;
