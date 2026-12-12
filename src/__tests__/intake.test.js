import { describe, expect, it } from "vitest";
import { calculatorForPromo, parsePromoText, reviewBoostTerms } from "../intake/parse.js";

describe("parsePromoText", () => {
  it("detects a DraftKings bonus-bet promo with expiry", () => {
    const card = parsePromoText(
      "DraftKings: Bet $5, get $200 in Bonus Bets. Minimum odds -200. Expires 04/30/2026.",
    );
    expect(card).not.toBeNull();
    expect(card.book).toBe("draftkings");
    expect(card.promoType).toBe("bonus_bet");
    expect(card.calculator).toBe("bonus-bet");
    expect(card.bonusAmount).toBe(200);
    expect(card.minOdds).toBe("-200");
    expect(card.expiry).toBe("2026-04-30");
    expect(card.confidence).toBe("high");
  });

  it("detects a FanDuel safety-net / bet reset promo", () => {
    const card = parsePromoText(
      "FanDuel — Up to $300/day Bet Reset for 10 days if your first bet loses.",
    );
    expect(card.book).toBe("fanduel");
    expect(card.promoType).toBe("safety_net");
    expect(card.calculator).toBe("first-bet");
    expect(card.bonusAmount).toBe(300);
  });

  it("detects a profit boost with percentage and cap", () => {
    const card = parsePromoText(
      "Caesars 100% Profit Boost token up to $25 — ends November 12",
    );
    expect(card.book).toBe("caesars");
    expect(card.promoType).toBe("profit_boost");
    expect(card.boostPct).toBe(100);
    expect(card.maxBoost).toBe(25);
    expect(card.calculator).toBe("profit-boost");
    expect(card.expiry).toMatch(/-11-12$/);
  });

  it("classifies BetMGM deposit match", () => {
    const card = parsePromoText(
      "BetMGM 25% deposit match up to $100 weekly.",
    );
    expect(card.book).toBe("betmgm");
    expect(card.promoType).toBe("deposit_match");
    expect(card.calculator).toBe("deposit-match-calculator");
    expect(card.boostPct).toBeNull(); // percent isn't carried for deposit match
  });

  it("returns low confidence for garbage input", () => {
    const card = parsePromoText("hi there pls bet");
    expect(card.confidence).toBe("low");
    expect(card.promoType).toBe("other");
    expect(card.calculator).toBeNull();
  });

  it("returns null for inputs that are too short", () => {
    expect(parsePromoText("")).toBeNull();
    expect(parsePromoText("bet$5")).toBeNull();
  });

  it("exposes calculator slug lookup without re-parsing", () => {
    expect(calculatorForPromo("bonus_bet")).toBe("bonus-bet");
    expect(calculatorForPromo("nope")).toBeNull();
  });
});

describe("reviewBoostTerms", () => {
  it("keeps the eligible stake and extra-winnings cap distinct", () => {
    expect(reviewBoostTerms("50% Profit Boost. Maximum eligible stake: $50. Max extra winnings $25.")).toMatchObject([
      { key: "boost", value: 50, state: "matched" },
      { key: "extra", value: 25, state: "matched" },
      { key: "stake", value: 50, state: "matched" },
    ]);
  });
  it("requires review for an ambiguous or conflicting cap and preserves an explicit zero", () => {
    expect(reviewBoostTerms("50% Profit Boost up to $100")[1]).toMatchObject({ value: null, state: "check" });
    expect(reviewBoostTerms("Max profit $10.")[1]).toMatchObject({ value: null, state: "check" });
    expect(reviewBoostTerms("Max extra profit $10. Max extra winnings $25.")[1]).toMatchObject({ value: null, state: "conflict" });
    expect(reviewBoostTerms("Max extra winnings $0.")[1]).toMatchObject({ value: 0, state: "matched" });
  });

  it('reads a leading decimal as one token and leaves negative boost terms unfilled', () => {
    expect(reviewBoostTerms('.5% Profit Boost')[0]).toMatchObject({ value: 0.5, state: 'matched' });
    expect(reviewBoostTerms('−50% Profit Boost')[0]).toMatchObject({ value: null, state: 'check' });
    expect(reviewBoostTerms('-50% Profit Boost')[0]).toMatchObject({ value: null, state: 'check' });
  });

  it('validates the original cash token before accepting a cap or a maximum stake', () => {
    const values = reviewBoostTerms('Maximum extra winnings $25.0000000000000001. Maximum eligible stake $12,34.50.');
    expect(values.slice(1)).toMatchObject([{ state: 'check', value: null }, { state: 'check', value: null }]);
    const normal = reviewBoostTerms('Maximum extra winnings $25.50. Maximum eligible stake $1,234.50.');
    expect(normal.slice(1)).toMatchObject([{ state: 'matched', inputValue: '25.50' }, { state: 'matched', inputValue: '1234.50' }]);
  });
});
