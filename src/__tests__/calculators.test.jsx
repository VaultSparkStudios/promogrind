// @vitest-environment happy-dom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppDataCtx } from "../contexts.jsx";
import BonusBet from "../calculators/BonusBet.jsx";
import ProfitBoost from "../calculators/ProfitBoost.jsx";
import FirstBet from "../calculators/FirstBet.jsx";
import KellyCriterion from "../calculators/KellyCriterion.jsx";
import Arb2Way from "../calculators/Arb2Way.jsx";
import CalculatorReceipt from "../components/CalculatorReceipt.jsx";

// ── Mocks ──────────────────────────────────────────────────────────────────

vi.mock("../auth.js", () => ({
  supabase: {
    auth: { getSession: vi.fn().mockResolvedValue({ data: { session: null } }) },
    functions: { invoke: vi.fn().mockResolvedValue({ data: null, error: null }) },
  },
}));

vi.mock("../analytics.js", () => ({ trackEvent: vi.fn() }));
vi.mock("../launchTelemetry.js", () => ({
  trackFeatureGateSeen: vi.fn(),
  trackFeatureGateClick: vi.fn(),
}));
vi.mock("../launchState.js", () => ({
  CANONICAL_APP_URL: "https://promogrind.bet",
  FEATURE_FLAGS: { aiScan: false },
  getFeatureState: vi.fn(() => "visible"),
  getProjectAuthHref: vi.fn(() => "/signup"),
}));

// ── Helpers ────────────────────────────────────────────────────────────────

const appDataDefault = {
  bets: [],
  ledger: [],
  done: {},
  userState: "NC",
  bookStatus: {},
  workflowInbox: [],
  resultFeedback: [],
};

function wrap(ui, appData = appDataDefault) {
  return render(
    <MemoryRouter>
      <AppDataCtx.Provider value={{ appData, syncAppData: vi.fn() }}>
        {ui}
      </AppDataCtx.Provider>
    </MemoryRouter>
  );
}

// ── BonusBet ───────────────────────────────────────────────────────────────

describe("BonusBet calculator", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the calculator title", () => {
    wrap(<BonusBet />);
    expect(screen.getByText("Bonus Bet Converter")).toBeDefined();
  });

  it("shows modeled profit result with valid default inputs", () => {
    wrap(<BonusBet />);
    // Default: sz=200, bo=+300, ho=-350 → calcBonus should yield positive profit
    const profitEl = screen.getByText("modeled profit");
    expect(profitEl).toBeDefined();
    // The profit dollar amount should be present as a sibling span
    const card = profitEl.closest("div");
    expect(card?.textContent).toMatch(/\$\d+(\.\d+)?/);
  });

  it("shows an isolated demo with no operator signup links", () => {
    wrap(<BonusBet />);
    fireEvent.click(screen.getByRole('button', { name: 'Try the demo' }));
    expect(screen.getByRole('heading', { name: 'Bonus bet demo' })).toBeDefined();
    expect(document.querySelector('a[rel~="sponsored"]')).toBeNull();
  });

  it("returns from practice to the original calculator inputs", () => {
    wrap(<BonusBet />);
    const amount = screen.getByLabelText('Bonus Bet Size');
    fireEvent.change(amount, { target: { value: '41' } });
    fireEvent.click(screen.getByRole('button', { name: 'Try the demo' }));
    expect(amount.value).toBe('200');
    fireEvent.change(amount, { target: { value: '75' } });
    fireEvent.click(screen.getByRole('button', { name: 'Exit demo' }));
    expect(screen.queryByRole('heading', { name: 'Bonus bet demo' })).toBeNull();
    expect(amount.value).toBe('41');
  });

  it("renders NL parse button and applies detected values", () => {
    wrap(<BonusBet />);
    const textarea = screen.getByPlaceholderText(/Try:/i);
    fireEvent.change(textarea, { target: { value: "I have a $250 bonus bet at +350, hedge at -400" } });
    fireEvent.click(screen.getByText("Parse"));
    expect(screen.getByText(/Detected:/)).toBeDefined();
  });

  it("hides the scan control while image scanning is disabled", () => {
    wrap(<BonusBet />);
    expect(screen.queryByRole('button', { name: /scan/i })).toBeNull();
  });

  it('does not count a practice edit as a valid real calculator run when the demo closes', () => {
    sessionStorage.clear();
    vi.useFakeTimers();
    try {
      wrap(<BonusBet />);
      fireEvent.click(screen.getByRole('button', { name: 'Try the demo' }));
      fireEvent.change(screen.getByLabelText('Bonus Bet Size'), { target: { value: '41' } });
      fireEvent.click(screen.getByRole('button', { name: 'Exit demo' }));
      act(() => vi.advanceTimersByTime(600));
      expect(sessionStorage.getItem('pg_session_valid_calculations')).toBeNull();
    } finally { vi.useRealTimers(); }
  });
});

// ── ProfitBoost ────────────────────────────────────────────────────────────

describe("ProfitBoost calculator", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the calculator title", () => {
    wrap(<ProfitBoost />);
    expect(screen.getByText("Profit Boost Converter")).toBeDefined();
  });

  it("shows the lower modeled outcome with default inputs", () => {
    wrap(<ProfitBoost />);
    expect(screen.getByText(/lower modeled outcome/i).parentElement.textContent).toContain("$12.50");
  });

  it("asks for a decision using a capped example", () => {
    wrap(<ProfitBoost />);
    fireEvent.click(screen.getByRole("button", { name: "Practice a decision" }));
    fireEvent.click(screen.getByRole("button", { name: "Verify the terms" }));
    expect(screen.getByText(/a positive model is a reason/i)).toBeDefined();
  });

  it("withholds a matched result for mismatched settlement and restores the active draft on exit", () => {
    wrap(<ProfitBoost />);
    const stake = screen.getByLabelText(/your stake/i);
    fireEvent.change(stake, { target: { value: "87.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Practice a decision" }));
    fireEvent.click(screen.getByRole("button", { name: "Next example" }));
    fireEvent.click(screen.getByRole("button", { name: "Next example" }));
    expect(screen.getByText(/a matched result cannot be modeled/i)).toBeDefined();
    expect(screen.queryByText(/lower modeled outcome/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Exit practice" }));
    expect(stake.value).toBe("87.50");
  });

  it("Example button presets inputs and shows result", () => {
    wrap(<ProfitBoost />);
    fireEvent.click(screen.getByText("★ Show Example"));
    expect(screen.getByText(/lower modeled outcome/i).parentElement.textContent).toContain("$4.69");
  });

  it("shows help section with Profit Boost term", () => {
    wrap(<ProfitBoost />);
    expect(screen.getByText("Profit Boost:")).toBeDefined();
  });
});

// ── FirstBet ───────────────────────────────────────────────────────────────

describe("FirstBet calculator", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the calculator title", () => {
    wrap(<FirstBet />);
    expect(screen.getByText("First Bet Safety Net Hedge")).toBeDefined();
  });

  it("shows Hedge Amount result row with default inputs", () => {
    wrap(<FirstBet />);
    expect(screen.getByText("Hedge Amount")).toBeDefined();
  });

  it("shows demo step-by-step block when Demo button is clicked", () => {
    wrap(<FirstBet />);
    fireEvent.click(screen.getByText("▶ Demo"));
    expect(screen.getByText("Step-by-step demo")).toBeDefined();
  });

  it("exits demo mode when Exit Demo is clicked", () => {
    wrap(<FirstBet />);
    fireEvent.click(screen.getByText("▶ Demo"));
    fireEvent.click(screen.getByText("✕ Exit Demo"));
    expect(screen.queryByText("Step-by-step demo")).toBeNull();
  });

  it("Example button updates inputs and shows result", () => {
    wrap(<FirstBet />);
    fireEvent.click(screen.getByText("★ Show Example"));
    expect(screen.getByText("Hedge Amount")).toBeDefined();
  });

  it("shows help section with Safety Net Promo term", () => {
    wrap(<FirstBet />);
    expect(screen.getByText("Safety Net Promo:")).toBeDefined();
  });
});

// ── KellyCriterion ─────────────────────────────────────────────────────────

describe("KellyCriterion calculator", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the calculator title", () => {
    render(<KellyCriterion />);
    expect(screen.getByText("Kelly Criterion Bet Sizer")).toBeDefined();
  });

  it("shows the modeled stake for the default inputs", () => {
    render(<KellyCriterion />);
    expect(screen.getByText("modeled stake")).toBeDefined();
    expect(screen.getByText("$35.23")).toBeDefined();
  });

  it("describes how size scales without publishing a risk-of-ruin percentage", () => {
    render(<KellyCriterion />);
    expect(screen.getByText(/smaller Kelly fraction produces a smaller modeled stake/)).toBeDefined();
    expect(screen.queryByText(/high ruin risk/i)).toBeNull();
  });

  it("shows zero modeled stake when win probability is too low", () => {
    render(<KellyCriterion />);
    // A 40% win probability is below the roughly 47.6% break-even point at +110.
    const wpInput = screen.getByPlaceholderText("55");
    fireEvent.change(wpInput, { target: { value: "40" } });
    expect(screen.getByText("$0.00")).toBeDefined();
    expect(screen.getByText(/do not produce a positive edge/)).toBeDefined();
  });

  it("copy button shows Copied! feedback on click", () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
      writable: true,
    });
    render(<KellyCriterion />);
    const copyBtn = screen.getByText("📋 Copy");
    fireEvent.click(copyBtn);
    expect(screen.getByText("📋 Copied!")).toBeDefined();
  });

  it("shows full help section entries", () => {
    render(<KellyCriterion />);
    // Help renders each term as "{term}:" in a span
    expect(screen.getByText("Full Kelly:")).toBeDefined();
    expect(screen.getByText("Fractional Kelly:")).toBeDefined();
  });
});

// ── CalculatorReceipt ─────────────────────────────────────────────────────

describe("CalculatorReceipt component", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const defaultProps = {
    calcName: "Test Calculator",
    inputs: [{ label: "Stake", value: "$200" }, { label: "Odds", value: "+300" }],
    outputs: [
      { label: "Hedge Amount", value: "$150" },
      { label: "Guaranteed Profit", value: "$42", highlight: true },
    ],
    onClose: vi.fn(),
  };

  it("renders the calculator name in the receipt header", () => {
    render(<CalculatorReceipt {...defaultProps} />);
    expect(screen.getByRole('dialog', { name: 'Test Calculator receipt' })).toBeDefined();
  });

  it("renders all input labels and values", () => {
    render(<CalculatorReceipt {...defaultProps} />);
    expect(screen.getByText("Stake")).toBeDefined();
    expect(screen.getByText("$200")).toBeDefined();
    expect(screen.getByText("Odds")).toBeDefined();
    expect(screen.getByText("+300")).toBeDefined();
  });

  it("renders all output rows including highlighted profit row", () => {
    render(<CalculatorReceipt {...defaultProps} />);
    expect(screen.getByText("Hedge Amount")).toBeDefined();
    expect(screen.getByText("Guaranteed Profit")).toBeDefined();
    expect(screen.getByText("$42")).toBeDefined();
  });

  it("calls onClose when the × close button is clicked", () => {
    const onClose = vi.fn();
    render(<CalculatorReceipt {...defaultProps} onClose={onClose} />);
    fireEvent.click(screen.getByText("×"));
    expect(onClose).toHaveBeenCalled();
  });

  it("renders Copy and Print buttons", () => {
    render(<CalculatorReceipt {...defaultProps} />);
    expect(screen.getByRole('button', { name: 'Copy receipt' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Print / Save PDF' })).toBeDefined();
  });

  it("uses custom disclaimer when provided", () => {
    render(<CalculatorReceipt {...defaultProps} disclaimer="Custom disclaimer text." />);
    expect(screen.getByText(/Custom disclaimer text/)).toBeDefined();
  });
});

// ── Receipt button integration ────────────────────────────────────────────

describe("Receipt button in ProfitBoost", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows Receipt button in result section with default inputs", () => {
    render(<ProfitBoost />);
    expect(screen.getByText("📄 Receipt")).toBeDefined();
  });

  it("opens CalculatorReceipt modal when Receipt button clicked", () => {
    render(<ProfitBoost />);
    fireEvent.click(screen.getByText("📄 Receipt"));
    expect(screen.getByRole('dialog', { name: 'Profit Boost Converter receipt' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Print / Save PDF' })).toBeDefined();
  });
});

describe("Receipt button in Arb2Way", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows Receipt button when arb exists (both + odds)", () => {
    render(<MemoryRouter><Arb2Way /></MemoryRouter>);
    // Default inputs: o1=+110, o2=+105 → arb exists
    expect(screen.getByText("📄 Receipt")).toBeDefined();
  });
});

// ── Accessibility (S113 calculator-a11y-pass) ──────────────────────────────

describe("calculator accessibility", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("announces BonusBet results through a polite live region", () => {
    wrap(<BonusBet />);
    const regions = screen.getAllByRole("status");
    const resultRegion = regions.find((el) => /modeled profit|Hedge Bet Amount/i.test(el.textContent));
    expect(resultRegion).toBeDefined();
    expect(resultRegion.getAttribute("aria-live")).toBe("polite");
  });

  it("associates BonusBet inputs with their labels via the In atom", () => {
    wrap(<BonusBet />);
    const input = screen.getByLabelText(/Bonus Bet Size/i);
    expect(input).toBeDefined();
    expect(input.tagName).toBe("INPUT");
  });

  it("announces ProfitBoost results through a polite live region", () => {
    wrap(<ProfitBoost />);
    const regions = screen.getAllByRole("status");
    expect(regions.some((el) => el.getAttribute("aria-live") === "polite")).toBe(true);
  });
});
