// Deterministic calculator functions shared by the app, stateless widgets, and Edge API.
import { cashCents, decimalInput, decimalOdds, isSafeCents, lower, oddsRatio, roundCents } from './calculator-inputs.mjs';

export const toD = (v) => {
  const price = decimalOdds(v);
  return Number.isFinite(price) && price > 1 ? price : 0;
};

export const toA = (d) => {
  if (d >= 2) return "+" + Math.round((d - 1) * 100);
  if (d > 1) return "" + Math.round(-100 / (d - 1));
  return "0";
};

export const f = (n, dp = 2) =>
  (typeof n === "number" ? n : parseFloat(n || 0)).toFixed(dp);

export const calcBonus = (sz, bO, hO) => {
  const bonus = oddsRatio(bO), opposing = oddsRatio(hO);
  const face = cashCents(sz);
  if (!bonus || !opposing || !face) return null;
  const bonusPayout = roundCents(face * (bonus.numerator - bonus.denominator), bonus.denominator);
  const ideal = bonusPayout * opposing.denominator / opposing.numerator;
  const candidates = [ideal, ideal + 1n].map((hedge) => {
    const bonusNet = bonusPayout - hedge;
    const hedgeNet = roundCents(hedge * opposing.numerator, opposing.denominator) - hedge;
    return { hedge, bonusNet, hedgeNet, minimum: lower(bonusNet, hedgeNet) };
  });
  const best = candidates[1].minimum > candidates[0].minimum ? candidates[1] : candidates[0];
  if (![bonusPayout, best.hedge, best.hedgeNet].every(isSafeCents)) return null;
  return { hs: f(Number(best.hedge) / 100), pBW: f(Number(best.bonusNet) / 100), pHW: f(Number(best.hedgeNet) / 100), g: f(Number(best.minimum) / 100), r: f((Number(best.minimum) / Number(face)) * 100, 1) };
};

export const calcArb2 = (o1, o2, t) => {
  const firstPrice = oddsRatio(o1), secondPrice = oddsRatio(o2);
  const total = cashCents(t);
  if (!firstPrice || !secondPrice || total === null || total < 2n) return null;
  const weight1 = firstPrice.denominator * secondPrice.numerator;
  const weight2 = secondPrice.denominator * firstPrice.numerator;
  const ideal = total * weight1 / (weight1 + weight2);
  const candidates = [ideal, ideal + 1n].map((proposed) => {
    const first = proposed === 0n ? 1n : lower(proposed, total - 1n);
    const second = total - first;
    const payout1 = roundCents(first * firstPrice.numerator, firstPrice.denominator);
    const payout2 = roundCents(second * secondPrice.numerator, secondPrice.denominator);
    return { first, second, payout1, payout2, payout: lower(payout1, payout2) };
  });
  const best = candidates[1].payout > candidates[0].payout ? candidates[1] : candidates[0];
  if (![best.payout1, best.payout2].every(isSafeCents)) return null;
  const profit = best.payout - total;
  const margin = 1 - Number(weight1 + weight2) / Number(firstPrice.numerator * secondPrice.numerator);
  return { ok: profit > 0n, mg: f(margin * 100), s1: f(Number(best.first) / 100), s2: f(Number(best.second) / 100), p: f(Number(best.payout) / 100), p1: f(Number(best.payout1) / 100), p2: f(Number(best.payout2) / 100), pr: f(Number(profit) / 100), roi: f((Number(profit) / Number(total)) * 100) };
};

export const calcNV = (o1, o2) => {
  const d1 = toD(o1), d2 = toD(o2);
  if (!Number.isFinite(d1) || !Number.isFinite(d2) || d1 <= 1 || d2 <= 1) return null;
  const p1 = 1 / d1, p2 = 1 / d2, t = p1 + p2, v = (t - 1) * 100,
    f1 = p1 / t, f2 = p2 / t;
  return { v: f(v, 1), ip1: f(p1 * 100, 1), ip2: f(p2 * 100, 1), fp1: f(f1 * 100, 1), fp2: f(f2 * 100, 1), fo1: toA(1 / f1), fo2: toA(1 / f2) };
};

export const calcEV = (yo, fo, stake) => {
  const yd = toD(yo), fd = toD(fo);
  const cents = cashCents(stake);
  if (yd <= 1 || fd <= 1 || !cents) return null;
  const s = Number(cents) / 100;
  const fp = 1 / fd, ev = fp * (yd - 1) * s - (1 - fp) * s;
  return { ev: f(ev), roi: f((ev / s) * 100, 1), fp: f(fp * 100, 1), edge: f(((yd - fd) / fd) * 100, 1), ok: ev > 0 };
};

export const calcKelly = (wp, odds, br, frac) => {
  const p = decimalInput(wp) / 100, d = toD(odds), b = d - 1, fr = frac == null || frac === '' ? 1 : decimalInput(frac);
  const bankroll = cashCents(br);
  if (!p || p <= 0 || p >= 1 || d <= 1 || !bankroll || !Number.isFinite(fr) || fr < 0 || fr > 1) return null;
  const q = 1 - p, k = (p * b - q) / b, ak = k * fr, bet = Number(bankroll) / 100 * Math.max(0, ak);
  return { k: f(k * 100, 2), ak: f(ak * 100, 2), bet: f(bet), ev: f((p * b - q) * 100, 2), ok: k > 0 };
};
