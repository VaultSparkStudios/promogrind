import { normalizeAdvisorResult } from "./advisor-result.ts";
import { parsePromoTextHeuristic } from "./promo-parse.ts";

Deno.test("deterministic offer review reports stated terms and withholds unsupported claims", () => {
  const offer = parsePromoTextHeuristic("25.5% profit boost. Max eligible stake $50. Max extra winnings $0.");
  if (!offer.clearWinner || offer.percentage !== 25.5) throw Error("Expected a deterministic boost classification.");
  const result = normalizeAdvisorResult(offer.result, "", "rule_engine");
  if (!result.assumptions.includes("Maximum extra winnings: $0 in the pasted offer.")) throw Error("Zero cap was lost.");
  if (result.ev !== null || result.positiveOutcomeProbability !== null || result.opportunityScore !== null || result.rating !== null) {
    throw Error("The rule path rated or priced an offer without verified terms.");
  }
  if (result.evidenceGrade !== "partial" || result.missingInputs.length === 0) throw Error("Missing uncertainty.");
});

Deno.test("normalization preserves a specific stake conflict ahead of generic checks", () => {
  const offer = parsePromoTextHeuristic("Profit boost. Maximum eligible stake $50. Maximum eligible stake $100.");
  const result = normalizeAdvisorResult(offer.result, "", "rule_engine");
  if (!result.missingInputs.includes("Resolve conflicting maximum eligible stake terms.")) throw Error("Specific conflict lost.");
});

Deno.test("pasted ranges leave boost and cash terms unfilled", () => {
  const boost = parsePromoTextHeuristic("Between 20% and 50% profit boost. Max extra winnings $20 to $50. Maximum eligible stake $25–$50.");
  if (boost.percentage !== null || boost.result.assumptions.length !== 0) throw Error("Range became an exact term.");
  const bonus = parsePromoTextHeuristic("Between $50 and $200 in bonus bets.");
  if (bonus.amount !== null || bonus.clearWinner) throw Error("Bonus range became a fixed amount.");
  const distinct = parsePromoTextHeuristic("Max extra winnings $20 and 50% profit boost.");
  if (distinct.percentage !== 50 || !distinct.result.assumptions.includes("Maximum extra winnings: $20 in the pasted offer.")) {
    throw Error("Separately labelled terms were mistaken for a range.");
  }
});

Deno.test("the provider payload cannot declare itself a deterministic response", () => {
  const result = normalizeAdvisorResult({ analysisSource: "rule_engine", opportunityScore: 72 });
  if (result.analysisSource !== "ai" || result.opportunityScore !== 72) throw Error("Model payload controlled provenance.");
});
