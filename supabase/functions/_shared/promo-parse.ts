import { cashCents } from "./calculator-inputs.mjs";
import { normalizeOfferText, offerNumberQualifier, reviewBoostTerms } from "./offer-terms.mjs";

const calculators: Record<string, { slug: string; label: string }> = {
  bonus_bet: { slug: "bonus-bet", label: "Bonus Bet Converter" },
  profit_boost: { slug: "profit-boost", label: "Profit Boost Calculator" },
  safety_net: { slug: "first-bet", label: "First Bet Converter" },
  deposit_match: { slug: "deposit-match", label: "Deposit Match Calculator" },
  insurance: { slug: "insurance", label: "Insurance Calculator" },
  parlay: { slug: "parlay", label: "Parlay Calculator" },
  arb: { slug: "arb-2way", label: "2-Way Arbitrage Calculator" },
};

const descriptions: Record<string, string> = {
  bonus_bet: "Check whether the bonus stake is returned and enter both accepted prices before estimating cash conversion.",
  profit_boost: "Confirm the boost applies to profit, the maximum eligible stake, and any separate cap on extra winnings.",
  safety_net: "Confirm which losses qualify and whether the refund is cash or a bonus credit.",
  deposit_match: "Verify deposit eligibility, rollover and withdrawal restrictions before modeling the offer.",
  insurance: "Confirm the covered loss, refund type and qualifying market.",
  parlay: "Check eligible legs, minimum odds, and how a void or push affects the offer.",
  arb: "Confirm both prices cover opposing outcomes under the same settlement rules.",
};

function getBonusAmount(text: string) {
  const matches = [...text.matchAll(/(?<![-−])\$\s*(\d[\d,]*(?:\.\d+)?)(?![\w,]|\.\d)\s+(?:in\s+)?(?:bonus|free)\s+bets?\b/gi)];
  const amounts = new Set<bigint>();
  const ceilings = new Set<bigint>();
  let invalid = false;
  for (const match of matches) {
    const token = match[1];
    const grouped = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(token);
    const cents = grouped ? cashCents(token.replaceAll(",", "")) : null;
    const end = match.index + match[0].indexOf(token) + token.length;
    const qualifier = offerNumberQualifier(text, match.index, end);
    if (cents === null || cents === 0n || qualifier === "uncertain") invalid = true;
    else if (qualifier === "ceiling") ceilings.add(cents);
    else amounts.add(cents);
  }
  const conflict = amounts.size + ceilings.size > 1;
  const amount = !conflict && !invalid && amounts.size === 1 ? Number([...amounts][0]) / 100 : null;
  const ceiling = !conflict && !invalid && ceilings.size === 1 ? Number([...ceilings][0]) / 100 : null;
  return { amount, ceiling, conflict, invalid };
}

function scoreTypeSignals(text: string) {
  return {
    safety_net: (/(first bet loses|lose your first bet|get it back if your first|stake back as bonus bet|second chance bet)/.test(text) ? 4 : 0)
      + (/(refund|stake back|bonus back)/.test(text) ? 2 : 0),
    bonus_bet: (/(bonus|free) bets?\b/.test(text) ? 3 : 0) + (/(wager|bet)\s+\$\d/.test(text) ? 1 : 0),
    profit_boost: (/(profit boost|odds boost|boosted odds)/.test(text) ? 4 : 0) + (/\d\s?%/.test(text) ? 1 : 0),
    deposit_match: (/(deposit match|match your deposit|deposit bonus|deposit and get)/.test(text) ? 4 : 0) + (/deposit/.test(text) ? 1 : 0),
    insurance: (/(insurance|insured|parlay insurance|sgp insurance|refund if .* loses|no sweat)/.test(text) ? 4 : 0)
      + (/(parlay|sgp)/.test(text) ? 1 : 0),
    parlay: (/same game parlay|sgp|parlay/.test(text) ? 2 : 0),
    arb: (/arbitrage|\barb\b/.test(text) ? 4 : 0),
  };
}

function listedExpiry(text: string) {
  const days = new Set([...text.matchAll(/\bexpires?\s+(?:in\s+)?(\d{1,3})\s+days?\b/gi)]
    .map(([, value]) => Number(value)));
  return days.size === 1 ? [...days][0] : null;
}

export function parsePromoTextHeuristic(text = "") {
  const raw = normalizeOfferText(text);
  const normalized = raw.toLowerCase();
  const ranked = Object.entries(scoreTypeSignals(normalized)).sort((a, b) => b[1] - a[1]);
  const [match, score] = ranked[0];
  const type = score >= 3 ? match : "other";
  const bonus = type === "bonus_bet" ? getBonusAmount(raw) : null;
  const clearWinner = (score >= 4 || bonus?.amount != null) && score >= ranked[1][1] + 2;
  const confidence = clearWinner ? "high" : score >= 3 ? "medium" : "low";
  const calculator = calculators[type];
  const expiryDays = listedExpiry(raw);
  const assumptions: string[] = [];
  const missingInputs = ["Confirm current prices and settlement rules before modeling a cash outcome."];
  const riskFlags: string[] = [];
  let amount: number | null = null;
  let percentage: number | null = null;

  if (type === "profit_boost") {
    const terms = reviewBoostTerms(raw);
    percentage = terms.find(({ key }) => key === "boost")?.value ?? null;
    for (const term of terms) {
      if (term.state === "matched") {
        const value = term.key === "boost" ? `${term.inputValue}%` : `$${term.inputValue}`;
        assumptions.push(`${term.label}: ${value} in the pasted offer.`);
      } else if (term.state === "conflict") missingInputs.unshift(`Resolve conflicting ${term.label.toLowerCase()} terms.`);
      else missingInputs.push(`Confirm the ${term.label.toLowerCase()}.`);
    }
  }

  if (bonus) {
    amount = bonus.amount;
    if (amount !== null) assumptions.push(`Listed bonus credit: $${amount.toFixed(2)}. Check the award conditions.`);
    else if (bonus.ceiling !== null) {
      assumptions.push(`Listed bonus credit cap: $${bonus.ceiling.toFixed(2)}.`);
      missingInputs.push("Confirm the amount awarded under the offer terms.");
    } else if (bonus.conflict) missingInputs.unshift("Resolve conflicting bonus credit amounts.");
    else if (bonus.invalid) missingInputs.push("Confirm one exact bonus credit amount with valid cents.");
    else missingInputs.push("Confirm the separately stated bonus credit.");
  }

  if (expiryDays !== null) riskFlags.push(`expires in ${expiryDays}d`);
  else missingInputs.push("Confirm the offer's expiry.");
  if (/rollover|playthrough/.test(normalized)) riskFlags.push("Check rollover terms");
  if (/min(?:imum)? odds/.test(normalized)) riskFlags.push("Check the minimum qualifying odds");

  return {
    type, confidence, score, clearWinner, amount, percentage, expiryDays,
    result: {
      verdict: calculator ? `Likely offer type: ${type.replaceAll("_", " ")}` : "Offer terms need review",
      rating: null,
      confidence,
      promoType: type,
      calculatorSlug: calculator?.slug ?? null,
      explanation: descriptions[type] ?? "The pasted text does not identify a clear offer type.",
      ev: null,
      opportunityScore: null,
      positiveOutcomeProbability: null,
      action: "Check the original offer and confirm the missing terms.",
      hedge: null,
      nextStep: calculator ? `Use ${calculator.label} when the necessary terms and prices are known.` : "Review the offer terms before choosing a calculator.",
      riskFlags,
      opsTags: [type, "terms_check"],
      assumptions,
      missingInputs,
      sensitivityTriggers: ["Review again if the offer limits, prices, or settlement rules change."],
      evidenceGrade: "partial",
      analysisSource: "rule_engine",
    },
  };
}
