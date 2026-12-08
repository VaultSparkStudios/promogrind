import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { resolveAiQuotaPolicy, resolveAiTier } from "./ai-policy.ts";

export type Tier = "free" | "scout" | "runner" | "closer" | "house";

export type AccessOptions = {
  feature: string;
  minTier: Tier;
  dailyLimits: Partial<Record<Tier, number>>;
  lifetimeLimits?: Partial<Record<Tier, number>>;
  corsHeaders?: HeadersInit;
};

export type AiEntitlement = Omit<AccessOptions, "corsHeaders">;

const TIER_RANK: Record<Tier, number> = {
  free: 0,
  scout: 1,
  runner: 2,
  closer: 3,
  house: 4,
};

export function jsonResponse(body: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

export function createServiceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );
}

// 2026-12-08 (Studio decision D-S442.6, CANON-029): a trial never grants AI the
// studio pays for. The trial used to be read from user_metadata.trial_start,
// which the user can write with auth.updateUser, so anyone could start, restart
// or extend their own trial (a far-future date never expired) and unlock the
// closer tier's AI. AI access now comes only from a paid subscription row that
// the Stripe webhook writes. The trial still unlocks the app's own features in
// the browser, and the in-app copy already says AI helpers are unavailable during
// a trial. The tier decision itself is resolveAiTier in ai-policy.ts, which takes
// only the subscription row, so no user-held value can reach it.

export async function requireAiAccess(req: Request, options: AccessOptions) {
  const supabase = createServiceClient();
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: jsonResponse({ error: "Unauthorized" }, 401, options.corsHeaders), supabase };
  }

  const jwt = authHeader.replace("Bearer ", "");
  const { data: { user }, error: authErr } = await supabase.auth.getUser(jwt);
  if (authErr || !user) {
    return { error: jsonResponse({ error: "Unauthorized" }, 401, options.corsHeaders), supabase };
  }

  // Never true: trials carry no AI (see above). Kept so responses keep their shape.
  const isTrial = false;
  const { data: sub, error: subErr } = await supabase
    .from("subscriptions")
    .select("plan, status, current_period_end")
    .eq("user_id", user.id)
    .maybeSingle();

  if (subErr) {
    console.error(`[${options.feature}] subscription lookup failed:`, subErr.message);
    return { error: jsonResponse({ error: "Could not verify subscription" }, 500, options.corsHeaders), supabase };
  }

  const tier: Tier = resolveAiTier(sub);

  if (TIER_RANK[tier] < TIER_RANK[options.minTier]) {
    return {
      error: jsonResponse({
        error: `${options.minTier} tier required`,
        required_tier: options.minTier,
        current_tier: tier,
      }, 403, options.corsHeaders),
      supabase,
    };
  }

  const quota = resolveAiQuotaPolicy({
    tier,
    isTrial,
    dailyLimits: options.dailyLimits,
    lifetimeLimits: options.lifetimeLimits,
  });

  if (quota.limit === null) {
    return {
      supabase,
      user,
      tier,
      isTrial,
      limit: null,
      used: null,
      remaining: null,
      quotaWindow: quota.window,
    };
  }

  const { data: claimRows, error: claimErr } = await supabase.rpc("claim_ai_quota", {
    p_user_id: user.id,
    p_feature: options.feature,
    p_window: quota.window,
    p_window_key: quota.windowKey,
    p_limit: quota.limit,
  });
  if (claimErr) {
    console.error(`[${options.feature}] quota claim failed:`, claimErr.message);
    return {
      error: jsonResponse({ error: "Could not reserve AI usage quota" }, 503, options.corsHeaders),
      supabase,
    };
  }

  const claim = Array.isArray(claimRows) ? claimRows[0] : claimRows;
  const allowed = claim?.allowed === true;
  const used = Number.isFinite(Number(claim?.used)) ? Number(claim.used) : quota.limit;
  if (!allowed) {
    return {
      error: jsonResponse({
        error: quota.window === "lifetime" ? "Lifetime AI allowance used" : "Daily AI allowance used",
        limit: quota.limit,
        remaining: 0,
        tier,
        trial: isTrial,
        quota_window: quota.window,
      }, 429, options.corsHeaders),
      supabase,
    };
  }

  return {
    supabase,
    user,
    tier,
    isTrial,
    limit: quota.limit,
    used,
    remaining: Math.max(0, quota.limit - used),
    quotaWindow: quota.window,
  };
}

export async function recordAiUsage(
  supabase: ReturnType<typeof createClient<any>>,
  userId: string,
  feature: string,
  metadata: Record<string, unknown> = {},
) {
  const { error } = await supabase.from("vault_events").insert({
    user_id: userId,
    event_type: feature,
    points: 0,
    metadata,
  });
  if (error) console.error(`[${feature}] usage insert failed:`, error.message);
}
