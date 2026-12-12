import { cashCents as cents, decimalRatio, isSafeCents, lower, oddsRatio, roundCents } from './calculator-inputs.mjs';

export const PROFIT_BOOST_FORMULA = "profit-boost/2";
export { decimalOdds as profitBoostDecimalOdds } from './calculator-inputs.mjs';

function cashOutcomes(hedge, total, stake, opposing) {
  const boostedWins = total - stake - hedge;
  const hedgeWins = roundCents(hedge * opposing.numerator, opposing.denominator) - hedge - stake;
  return { hedge, boostedWins, hedgeWins, minimum: lower(boostedWins, hedgeWins) };
}

const dollars = (amount) => Number(amount) / 100;

function boostedTerms({ stake, odds, boostPct, maxExtra }) {
  const stakeCents = cents(stake);
  const original = oddsRatio(odds);
  const boost = decimalRatio(boostPct);
  const uncapped = maxExtra == null || (typeof maxExtra === "string" && maxExtra.trim() === "");
  const capCents = uncapped ? null : cents(maxExtra);
  if (!stakeCents) return { error: "Enter a positive cash stake with up to two decimal places." };
  if (!original) return { error: "Enter valid decimal, American, or fractional odds for the boosted side." };
  if (!boost) return { error: "Enter a nonnegative boost percentage. Use zero to model the original price." };
  if (!uncapped && capCents === null) return { error: "Enter a nonnegative max extra winnings amount with up to two decimal places, or leave it blank if uncapped." };

  const normalProfit = stakeCents * (original.numerator - original.denominator);
  const calculatedExtra = roundCents(normalProfit * boost.numerator, original.denominator * boost.denominator * 100n);
  const extra = capCents === null ? calculatedExtra : lower(calculatedExtra, capCents);
  const total = stakeCents + roundCents(normalProfit, original.denominator) + extra;
  if (!isSafeCents(total) || total <= stakeCents) return { error: "The payout is outside this model’s supported range." };
  return { total, stakeCents, extra, uncapped };
}

export function modelProfitBoost(input) {
  const terms = boostedTerms(input);
  if ('error' in terms) return { error: terms.error };
  const opposing = oddsRatio(input.hedgeOdds);
  if (!opposing) return { error: "Enter valid decimal, American, or fractional odds for the hedge." };
  const { total, stakeCents, extra, uncapped } = terms;

  const idealHedge = total * opposing.denominator / opposing.numerator;
  const candidates = [idealHedge, idealHedge + 1n]
    .map((hedge) => cashOutcomes(hedge, total, stakeCents, opposing));
  const best = candidates[1].minimum > candidates[0].minimum ? candidates[1] : candidates[0];
  if (![best.hedgeWins, best.boostedWins, stakeCents + best.hedge].every(isSafeCents)) return { error: "The hedge payout is outside this model’s supported range." };
  return {
    formula: PROFIT_BOOST_FORMULA,
    effectiveOdds: Number(total) / Number(stakeCents),
    boostValue: dollars(extra),
    boostedPayout: dollars(total),
    hedgeStake: dollars(best.hedge),
    profitIfBoostedWins: dollars(best.boostedWins),
    profitIfHedgeWins: dollars(best.hedgeWins),
    modeledMinimum: dollars(best.minimum),
    cashRequired: dollars(stakeCents + best.hedge),
    uncapped,
  };
}

export function assessProfitBoostFill(input, { settlement, hedgeStake, hedgeOdds }) {
  if (settlement !== 'matching') return { error: settlement === 'different'
    ? 'These markets settle differently. A matched result cannot be modeled.'
    : 'Confirm that the markets cover opposite outcomes under the same settlement rules.' };
  const placed = cents(hedgeStake);
  if (placed === null) return { error: 'Enter the accepted hedge stake, or zero if no hedge was accepted.' };
  const terms = boostedTerms(input);
  if ('error' in terms) return { error: terms.error };
  const price = oddsRatio(placed === 0n ? '2.0' : hedgeOdds);
  if (!price) return { error: 'Enter valid odds for the accepted hedge.' };
  const result = cashOutcomes(placed, terms.total, terms.stakeCents, price);
  if (![result.boostedWins, result.hedgeWins].every(isSafeCents)) return { error: 'The accepted payout is outside this model’s supported range.' };
  return {
    profitIfBoostedWins: dollars(result.boostedWins),
    profitIfHedgeWins: dollars(result.hedgeWins),
    modeledMinimum: dollars(result.minimum),
  };
}
