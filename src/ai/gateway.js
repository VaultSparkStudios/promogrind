import { browserBackend } from '../lib/runtimeBackend.js';

const SUPABASE_URL = browserBackend?.origin ?? '';

export function readDailyUsage(prefix, date = new Date()) {
  const key = `${prefix}_${date.toISOString().slice(0, 10)}`;
  try {
    return Number.parseInt(localStorage.getItem(key) || "0", 10) || 0;
  } catch {
    return 0;
  }
}

export function writeDailyUsage(prefix, value, date = new Date()) {
  const key = `${prefix}_${date.toISOString().slice(0, 10)}`;
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // ignore storage failures
  }
}

export function incrementDailyUsage(prefix, date = new Date()) {
  const next = readDailyUsage(prefix, date) + 1;
  writeDailyUsage(prefix, next, date);
  return next;
}

export function readJsonCache(key, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJsonCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage failures
  }
}

function stableSort(value) {
  if (Array.isArray(value)) return value.map(stableSort);
  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = stableSort(value[key]);
        return acc;
      }, {});
  }
  return value;
}

export function buildCacheKey(prefix, payload = {}) {
  return `${prefix}:${JSON.stringify(stableSort(payload))}`;
}

export function createSessionPromptCache({ maxAgeMs, maxEntries = 12 }) {
  const entries = new Map();
  return {
    read(key) {
      const entry = entries.get(key);
      if (!entry) return null;
      if (Date.now() - entry.at >= maxAgeMs) {
        entries.delete(key);
        return null;
      }
      return entry.value;
    },
    write(key, value) {
      if (!value) return;
      entries.delete(key);
      entries.set(key, { at: Date.now(), value });
      if (entries.size > maxEntries) entries.delete(entries.keys().next().value);
    },
  };
}

export function clearRetiredPromptCaches() {
  try {
    localStorage.removeItem('pg_action_plan_cache');
    localStorage.removeItem('pg_action_plan_date');
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith('promo-advisor:v') || key?.startsWith('promo-chat:{')) localStorage.removeItem(key);
    }
  } catch { /* Storage may be blocked. */ }
}

export function readTimedCache(key, maxAgeMs, fallback = null) {
  const cached = readJsonCache(key, null);
  if (!cached || typeof cached !== "object") return fallback;
  if (!cached.cachedAt || Date.now() - cached.cachedAt > maxAgeMs) return fallback;
  return cached.value ?? fallback;
}

export function writeTimedCache(key, value) {
  writeJsonCache(key, {
    cachedAt: Date.now(),
    value,
  });
}

export async function invokeProjectFunction(supabase, functionName, { session = null, body = {} } = {}) {
  const headers = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
  const { data, error } = await supabase.functions.invoke(functionName, {
    headers,
    body,
  });
  if (error) throw error;
  return data;
}

const RETRY_DELAYS = [1000, 3000];

export async function streamProjectFunction(functionName, {
  session,
  body = {},
  signal = null,
  retry = true,
  onDelta = () => {},
  onDone = () => {},
} = {}) {
  let attempt = 0;

  while (true) {
    if (signal?.aborted) return;

    let response;
    try {
      response = await fetch(`${SUPABASE_URL}/functions/v1/${functionName}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      if (err.name === "AbortError") return;
      if (retry && attempt < RETRY_DELAYS.length) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt++]));
        continue;
      }
      throw err;
    }

    if (!response.ok || !response.body) {
      const errJson = await response.json().catch(() => ({}));
      const err = new Error(errJson?.error || `HTTP ${response.status}`);
      if (retry && response.status >= 500 && attempt < RETRY_DELAYS.length) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt++]));
        continue;
      }
      throw err;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = JSON.parse(line.slice(6));
          if (payload.type === "delta") onDelta(payload);
          if (payload.type === "done") onDone(payload);
        }
      }
    } catch (err) {
      if (err.name === "AbortError") return;
      throw err;
    }

    return;
  }
}

export function hasStreamingGateway() {
  return Boolean(SUPABASE_URL);
}

const WEEKLY_BUDGET_USD = Number.parseFloat(import.meta.env.VITE_AI_WEEKLY_BUDGET_USD ?? "5") || 5;
const SPEND_LEDGER_KEY = "pg_ai_spend_ledger";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function readSpendLedger() {
  return readJsonCache(SPEND_LEDGER_KEY, []);
}

function writeSpendLedger(entries) {
  const trimmed = entries.slice(-200);
  writeJsonCache(SPEND_LEDGER_KEY, trimmed);
}

export function recordAiSpend(usd, opts = {}) {
  if (!Number.isFinite(usd) || usd <= 0) return;
  const entries = readSpendLedger();
  entries.push({
    at: opts.now instanceof Date ? opts.now.getTime() : Date.now(),
    usd: Math.round(usd * 10000) / 10000,
    feature: opts.feature || "unknown",
    source: opts.source || "client-estimate",
  });
  writeSpendLedger(entries);
}

export function estimateAiSpendUsd(payload = {}, fallbackUsd = 0.002) {
  if (payload?.analysisSource === "rule_engine" || payload?.cacheHit) return 0;
  const usage = payload?.usage || payload?.result?.usage || {};
  const input = Number(usage.input_tokens || usage.inputTokens || payload?.input_tokens || 0);
  const output = Number(usage.output_tokens || usage.outputTokens || payload?.output_tokens || 0);
  if (input > 0 || output > 0) {
    // Conservative blended client estimate for small Claude Haiku/Sonnet edge calls.
    return (input / 1_000_000) * 3 + (output / 1_000_000) * 15;
  }
  return fallbackUsd;
}

export function getBudgetState(opts = {}) {
  const now = opts.now instanceof Date ? opts.now.getTime() : Number.isFinite(opts.now) ? opts.now : Date.now();
  const cutoff = now - WEEK_MS;
  const ledger = Array.isArray(opts.ledger) ? opts.ledger : readSpendLedger();
  const window = ledger.filter((e) => Number(e?.at) >= cutoff);
  const spent = window.reduce((sum, e) => sum + (Number(e?.usd) || 0), 0);
  const budget = Number.isFinite(opts.budgetUsd) ? opts.budgetUsd : WEEKLY_BUDGET_USD;
  const pct = budget > 0 ? Math.min(1, spent / budget) : 0;
  const overBudget = spent >= budget;
  return {
    spent: Math.round(spent * 100) / 100,
    budget,
    pct: Math.round(pct * 100),
    overBudget,
    runningLean: overBudget,
    badge: overBudget ? "running lean" : `$${spent.toFixed(2)} / $${budget.toFixed(2)} weekly`,
  };
}
