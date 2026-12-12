import { describe, expect, it } from "vitest";
import { parsePromoTextHeuristic } from "../lib/promoParse.js";

describe("parsePromoTextHeuristic", () => {
  it("recognizes a bonus-bet offer as a high-confidence instant parse", () => {
    const parsed = parsePromoTextHeuristic("DraftKings: Bet $5, get a $200 bonus bet. Bonus bet expires in 7 days.");
    expect(parsed.type).toBe("bonus_bet");
    expect(parsed.confidence).toBe("high");
    expect(parsed.clearWinner).toBe(true);
    expect(parsed.result.calculatorSlug).toBe("bonus-bet");
    expect(parsed.result.analysisSource).toBe("rule_engine");
    expect(parsed.result.riskFlags).toContain("expires in 7d");
    expect(parsed.amount).toBe(200);
    expect(parsed.result.assumptions).toContain("Listed bonus credit: $200.00. Check the award conditions.");
    expect(parsed.result.ev).toBeNull();
  });

  it("recognizes a profit boost offer and keeps the mapped calculator", () => {
    const parsed = parsePromoTextHeuristic("FanDuel 50% profit boost token on any MLB bet up to $25.");
    expect(parsed.type).toBe("profit_boost");
    expect(parsed.result.calculatorSlug).toBe("profit-boost");
    expect(parsed.percentage).toBe(50);
    expect(parsed.result.assumptions).toContain("Boost percentage: 50% in the pasted offer.");
    expect(parsed.result.missingInputs).toContain("Confirm the maximum extra winnings.");
    expect(parsed.result.ev).toBeNull();
  });

  it("recognizes safety-net phrasing before generic bonus-bet language", () => {
    const parsed = parsePromoTextHeuristic("Get a $250 bonus bet back if your first bet loses.");
    expect(parsed.type).toBe("safety_net");
    expect(parsed.result.calculatorSlug).toBe("first-bet");
  });

  it("falls back to a lower-confidence parse when the promo is vague", () => {
    const parsed = parsePromoTextHeuristic("Special offer available this weekend. Terms apply.");
    expect(parsed.confidence).toBe("low");
    expect(parsed.clearWinner).toBe(false);
  });

  it("can review an explicitly stated bonus credit without calling a provider", () => {
    const parsed = parsePromoTextHeuristic("Offer: $12.34 in bonus bets. Eligibility restrictions apply.");
    expect(parsed.clearWinner).toBe(true);
    expect(parsed.amount).toBe(12.34);
    expect(parsed.result.evidenceGrade).toBe("partial");
    expect(parsed.result.opportunityScore).toBeNull();
  });

  it("keeps incompatible amounts and descriptions uncertain", () => {
    const bonus = parsePromoTextHeuristic("Offer: $35.0001 in bonus bets. Eligibility restrictions apply.");
    expect(bonus.clearWinner).toBe(false);
    expect(bonus.amount).toBeNull();
    const boost = parsePromoTextHeuristic("30% profit boost. Max eligible stake $50. Max extra winnings $20 and max extra winnings $25.");
    expect(boost.result.missingInputs).toContain("Resolve conflicting maximum extra winnings terms.");
    expect(boost.result.assumptions).toContain("Maximum eligible stake: $50 in the pasted offer.");
    expect(boost.result.assumptions).not.toContain("Maximum extra winnings: $20 in the pasted offer.");
  });

  it("distinguishes listed reward caps from fixed credit and refuses bounded or negative numbers", () => {
    const cap = parsePromoTextHeuristic("Bet $5 and get up to $200 in bonus bets.");
    expect(cap.amount).toBeNull();
    expect(cap.result.assumptions).toContain("Listed bonus credit cap: $200.00.");
    for (const text of ["Offer: $50 to $200 in bonus bets.", "Offer: - $200 in bonus bets.", "Between $50 and $200 in bonus bets."]) {
      const parsed = parsePromoTextHeuristic(text);
      expect(parsed.amount).toBeNull();
      expect(parsed.clearWinner).toBe(false);
    }
    const boost = parsePromoTextHeuristic("Up to 50% profit boost with max eligible stake $200.");
    expect(boost.percentage).toBeNull();
    expect(boost.result.missingInputs).toContain("Confirm the boost percentage.");
  });
});
