import { clientKey, getCorsHeaders, inMemoryRateLimit, json, rateLimitResponse } from "../_shared/http.ts";
import { calcArb2, calcBonus, calcEV, calcKelly, calcNV, toD } from "../_shared/public-calculators.mjs";
import { modelProfitBoost } from "../_shared/profit-boost.mjs";
import { decimalInput as inputNumber } from "../_shared/calculator-inputs.mjs";
import CALCULATOR_CONTRACT from "./calculator-contract.json" with { type: "json" };

const number = Number;
const MAX_BODY_BYTES = 4096;

const CALCS: Record<string, (b: Record<string, unknown>) => unknown> = {
  "bonus-bet": (b) => {
    const r = calcBonus(b.bonusBetSize, b.bonusOdds, b.hedgeOdds);
    return r && { hedgeStake: number(r.hs), profitIfBonusWins: number(r.pBW), profitIfHedgeWins: number(r.pHW), modeledMinimum: number(r.g), guaranteedProfit: number(r.g), conversionRate: number(r.r) };
  },
  "arb": (b) => {
    const r = calcArb2(b.odds1, b.odds2, b.totalStake);
    return r && { isArb: r.ok, marginPct: number(r.mg), stake1: number(r.s1), stake2: number(r.s2), payout: number(r.p), outcome1Payout: number(r.p1), outcome2Payout: number(r.p2), profit: number(r.pr), roi: number(r.roi) };
  },
  "arb-2way": (b) => CALCS["arb"](b),
  "ev": (b) => {
    const r = calcEV(b.yourOdds, b.fairOdds, b.stake);
    if (!r) return null;
    const probabilityPointEdge = (1 / toD(b.fairOdds) - 1 / toD(b.yourOdds)) * 100;
    return { ev: number(r.ev), roi: number(r.roi), fairProb: number(r.fp), edge: number(probabilityPointEdge.toFixed(1)), relativeOddsEdge: number(r.edge), isPositiveEV: r.ok };
  },
  "profit-boost": (b) => {
    const result = modelProfitBoost(b as Parameters<typeof modelProfitBoost>[0]);
    if ('error' in result) return null;
    return { ...result, guaranteedProfit: result.modeledMinimum };
  },
  "no-vig": (b) => {
    const r = calcNV(b.odds1, b.odds2);
    return r && { vigPct: number(r.v), impliedProb1: number(r.fp1), impliedProb2: number(r.fp2), fairOdds1: r.fo1, fairOdds2: r.fo2 };
  },
  "kelly": (b) => {
    const fraction = inputNumber(b.fraction ?? 1);
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return null;
    const r = calcKelly(b.winProb, b.odds, b.bankroll, b.fraction ?? 1);
    return r && { fullKellyPct: number(r.k), fractionalKellyPct: number(r.ak), recommendedBet: number(r.bet), ev: number(r.ev), isPositive: r.ok };
  },
};

async function readBoundedJson(req: Request) {
  if (!req.body) return { error: "Missing request body", status: 400 } as const;
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) return { error: "Request body exceeds 4096 bytes", status: 413 } as const;
  const reader = req.body.getReader();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.byteLength > MAX_BODY_BYTES) {
      void reader.cancel().catch(() => {});
      return { error: "Request body exceeds 4096 bytes", status: 413 } as const;
    }
    bytes.set(value, length);
    length += value.byteLength;
  }
  const body = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.values(body).some((value) => value !== null && typeof value !== "number" && typeof value !== "string")) {
    return { error: "Expected a JSON object with scalar calculator inputs", status: 400 } as const;
  }
  return { body } as const;
}

export async function handleCalculatorRequest(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });
  if (req.method === "GET") return json(req, CALCULATOR_CONTRACT);
  if (req.method !== "POST") return json(req, { error: "POST required" }, 405);

  const endpoint = new URL(req.url).pathname.split("/").filter(Boolean).at(-1) ?? "";
  const calc = Object.hasOwn(CALCS, endpoint) ? CALCS[endpoint] : null;
  if (!calc) return json(req, { error: "Unknown calculator. GET /calc-api for available calculators." }, 404);
  const burst = inMemoryRateLimit(clientKey(req, "calc_api").slice(0, 96), 90, 60_000);
  if (!burst.allowed) return rateLimitResponse(req, burst.retryAfterMs / 1000);

  try {
    const payload = await readBoundedJson(req);
    if (payload.error) return json(req, { error: payload.error }, payload.status);
    const result = calc(payload.body);
    if (!result || Object.values(result).some((value) => typeof value === "number" && !Number.isFinite(value))) {
      return json(req, { error: "Invalid inputs. Check parameter types and values." }, 400);
    }
    return json(req, { ok: true, result, attribution: "PromoGrind Calculator API — promogrind.bet" });
  } catch {
    return json(req, { error: "Invalid JSON body or input values" }, 400);
  }
}
