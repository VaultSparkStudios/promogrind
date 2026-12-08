export type AiTier = "free" | "scout" | "runner" | "closer" | "house";
export type AiQuotaWindow = "daily" | "lifetime" | "unlimited";

export type AiQuotaPolicy = {
  limit: number | null;
  window: AiQuotaWindow;
  windowKey: string;
};

type QuotaPolicyInput = {
  tier: AiTier;
  isTrial: boolean;
  dailyLimits: Partial<Record<AiTier, number>>;
  lifetimeLimits?: Partial<Record<AiTier, number>>;
  trialLifetimeLimit?: number;
  now?: Date;
};

export type SubscriptionRow = {
  plan?: string | null;
  status?: string | null;
  current_period_end?: string | null;
} | null | undefined;

const PLAN_TIER: Record<string, AiTier> = {
  scout: "scout",
  grinder: "scout",
  concierge: "scout",
  runner: "runner",
  pro: "runner",
  sharp: "runner",
  closer: "closer",
  vault_sparked: "closer",
  house: "house",
  agency: "house",
};

/**
 * The AI tier of a user, from their subscription row alone.
 *
 * Only an active, unexpired paid subscription raises the tier. A trial never
 * does (Studio decision D-S442.6, 2026-12-08): the trial start used to come from
 * user_metadata, which the user can write, and a trial may not include AI the
 * studio pays for. The subscriptions table is written by the stripe-webhook and
 * redeem-beta-code functions with the service role; users can read their own
 * row and cannot write it (RLS allows SELECT only). Fails closed: an
 * unreadable period end or an unknown plan resolves to free.
 */
export function resolveAiTier(sub: SubscriptionRow, now: Date = new Date()): AiTier {
  if (!sub || sub.status !== "active") return "free";
  if (sub.current_period_end) {
    const end = new Date(sub.current_period_end).getTime();
    if (!Number.isFinite(end) || end <= now.getTime()) return "free";
  }
  const plan = sub.plan ?? "";
  return Object.hasOwn(PLAN_TIER, plan) ? PLAN_TIER[plan] : "free";
}

function finiteLimit(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : null;
}

/**
 * Resolve the server-owned spend contract before any provider call.
 *
 * Trials are deliberately non-renewing: a missing trial ceiling resolves to
 * zero instead of inheriting the elevated tier's paid/unlimited allowance.
 * Free tiers may opt into the same lifetime contract. Paid tiers retain their
 * declared daily or unlimited policy.
 */
export function resolveAiQuotaPolicy(input: QuotaPolicyInput): AiQuotaPolicy {
  const now = input.now instanceof Date ? input.now : new Date();

  if (input.isTrial) {
    return {
      limit: finiteLimit(input.trialLifetimeLimit) ?? 0,
      window: "lifetime",
      windowKey: "lifetime",
    };
  }

  const lifetimeLimit = finiteLimit(input.lifetimeLimits?.[input.tier]);
  if (lifetimeLimit !== null) {
    return { limit: lifetimeLimit, window: "lifetime", windowKey: "lifetime" };
  }

  const configuredDaily = input.dailyLimits[input.tier] ?? input.dailyLimits.free ?? 0;
  if (!Number.isFinite(configuredDaily)) {
    return { limit: null, window: "unlimited", windowKey: "unlimited" };
  }

  return {
    limit: Math.max(0, Math.floor(Number(configuredDaily))),
    window: "daily",
    windowKey: now.toISOString().slice(0, 10),
  };
}
