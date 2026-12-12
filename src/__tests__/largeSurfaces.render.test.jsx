// @vitest-environment happy-dom
// Smoke-level render/interaction coverage for the largest UI surfaces
// (S113 component-render-tests): TodayDashboardPanel, ProfilePanel,
// UserMenu, Ledger. Logic libs already have deep unit coverage — these
// assert the composition renders with seeded data and key flows respond.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AppDataCtx, ToastCtx } from "../contexts.jsx";
import { getDashboardSnapshot } from "../dashboard/today.js";
import { PROMO_SCHED } from "../data/promoSchedule.js";
import { exportLedgerCsv, exportTrackerCsv, parseBetCsvRows } from '../lib/workspaceCsv.js';
import { computeDisciplineScore } from '../lib/discipline.js';

vi.mock("../auth.js", () => ({
  supabase: {
    auth: { getSession: vi.fn().mockResolvedValue({ data: { session: null } }) },
    functions: { invoke: vi.fn().mockResolvedValue({ data: null, error: null }) },
  },
  signOut: vi.fn(),
  startCheckout: vi.fn(),
  manageBilling: vi.fn(),
  getTierName: (plan) => (plan ? "Pro" : "Free"),
  redeemBetaCode: vi.fn(),
  saveSharedDisplayName: vi.fn(),
}));
vi.mock("../sync.js", () => ({ onLedgerEntry: vi.fn() }));
vi.mock("../analytics.js", () => ({ trackEvent: vi.fn() }));

import TodayDashboardPanel from "../components/dashboard/TodayDashboardPanel.jsx";
import ProfilePanel from "../components/ProfilePanel.jsx";
import UserMenu from "../components/UserMenu.jsx";
import Ledger from "../components/Ledger.jsx";
import BetTracker from "../components/BetTracker.jsx";

const APP_DATA = {
  bets: [
    { id: "b1", status: "settled", stake: 50, odds: -110, profit: 20, placedAt: "2026-06-28T12:00:00Z", date: "2026-06-28", book: "DraftKings", promoType: "profit_boost" },
    { id: "b2", status: "open", stake: 25, odds: 120, placedAt: "2026-06-30T12:00:00Z", date: "2026-06-30", book: "FanDuel" },
  ],
  ledger: [
    { id: "l1", date: "2026-06-27", book: "DraftKings", type: "bonus_bet", bonus: 100, hedge: 80, profit: 25, notes: "" },
  ],
  done: {},
  bookStatus: { DraftKings: "active" },
  resultFeedback: [],
  workflowInbox: [],
  bankroll: "1000",
};

function wrap(ui, appData = APP_DATA) {
  return render(
    <ToastCtx.Provider value={vi.fn()}>
      <AppDataCtx.Provider value={{ appData, syncAppData: vi.fn(), syncDiagnostics: {}, syncStatus: "idle", isOnline: true }}>
        {ui}
      </AppDataCtx.Provider>
    </ToastCtx.Provider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe("TodayDashboardPanel", () => {
  it("shows personal decision tools without internal growth telemetry", async () => {
    const snapshot = getDashboardSnapshot(APP_DATA, PROMO_SCHED, new Date("2026-07-01T12:00:00Z"), "1000");
    const { container } = wrap(
      <TodayDashboardPanel snapshot={snapshot} navigate={vi.fn()} appData={APP_DATA} />,
    );
    expect(container.textContent.length).toBeGreaterThan(100);
    expect(container.textContent).toMatch(/workflow/i);
    expect(container.textContent).not.toMatch(/Observability|AI telemetry unavailable|users are activating|growth work/i);
  });
});

describe("BetTracker", () => {
  it('sends the reviewed CSV records through the guarded import path and invalidates edited previews', async () => {
    const csv = 'date,book,odds,stake,status\n2026-12-11,FanDuel,+150,25,win\n2026-12-11,FanDuel,+150,30,win\n2026-12-11,FanDuel,+150,40,win';
    const rows = parseBetCsvRows(csv);
    const appData = { bets: [] };
    const syncAppData = vi.fn().mockResolvedValue(1);
    render(<AppDataCtx.Provider value={{ appData, syncAppData }}><BetTracker /></AppDataCtx.Provider>);
    fireEvent.click(screen.getByRole('button', { name: 'Import CSV' }));
    const input = screen.getByLabelText('CSV contents');
    const change = (value) => fireEvent.change(input, { target: { value } });
    const parse = () => fireEvent.click(screen.getByRole('button', { name: 'Parse CSV' }));
    change(csv);
    parse();
    expect(screen.getByRole('button', { name: 'Import 3 Bets' })).toBeTruthy();
    change(`${csv}\n`);
    expect(screen.queryByRole('button', { name: 'Import 3 Bets' })).toBeNull();
    parse();
    fireEvent.click(screen.getByRole('button', { name: 'Import 3 Bets' }));
    await waitFor(() => expect(screen.queryByText('Import Bets from CSV')).toBeNull());
    expect(syncAppData).toHaveBeenCalledExactlyOnceWith(appData, { trackerImport: rows });
  });

  it("captures event metadata required for concentration analysis", () => {
    const syncAppData = vi.fn();
    render(
      <ToastCtx.Provider value={vi.fn()}>
        <AppDataCtx.Provider value={{ appData: { bets: [] }, syncAppData }}>
          <BetTracker />
        </AppDataCtx.Provider>
      </ToastCtx.Provider>,
    );
    fireEvent.change(screen.getByLabelText(/event \/ matchup/i), { target: { value: "Chiefs vs Bills" } });
    fireEvent.change(screen.getByText("Stake").parentElement.querySelector("input"), { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: /add/i }));
    expect(syncAppData).toHaveBeenCalledWith(expect.objectContaining({
      bets: [expect.objectContaining({ event: "Chiefs vs Bills", type: "Moneyline", stake: "25" })],
    }));
  });

  it('reconciles a partial fill with split cash, void and refund portions across tracker, dashboard and export', async () => {
    const syncAppData = vi.fn().mockResolvedValue(true);
    const bet = { id: 'split-bet', date: '2026-06-30', event: 'Fixture market', stake: '100', toWin: '100', book: 'FanDuel', status: 'open' };
    render(<AppDataCtx.Provider value={{ appData: { bets: [bet], ledger: [] }, syncAppData }}><BetTracker /></AppDataCtx.Provider>);
    fireEvent.click(screen.getByRole('button', { name: 'Reconcile Fixture market' }));
    const change = (label, value, index = 0) => fireEvent.change(screen.getAllByLabelText(label)[index], { target: { value } });
    const add = () => fireEvent.click(screen.getByRole('button', { name: 'Add settled portion' }));
    change('Accepted cash stake', '75');
    change('Settlement date', '2026-06-30');
    change('Settled cash stake', '25');
    change('Cash returned, including returned stake', '45');
    add();
    change('Settlement date', '2026-07-01', 1);
    change('Outcome', 'void', 1);
    change('Settled cash stake', '15', 1);
    add();
    change('Settlement date', '2026-07-02', 2);
    change('Outcome', 'refund', 2);
    change('Settled cash stake', '10', 2);
    change('Cash returned, including returned stake', '2', 1);
    change('Promo credit received', '8');
    expect(screen.getByRole('status').textContent).toContain('Cash result $12.00 · Open accepted stake $25.00 · Promo credit $8.00');
    fireEvent.click(screen.getByRole('button', { name: 'Save to tracker and ledger' }));
    await waitFor(() => expect(syncAppData).toHaveBeenCalledTimes(1));
    const [saved] = syncAppData.mock.lastCall;
    const reload = JSON.parse(JSON.stringify(saved));
    expect(getDashboardSnapshot(reload, [], new Date('2026-07-03T12:00:00Z'))).toMatchObject({ totalProfit: 12, monthProfit: -8, openStake: 25 });
    expect(computeDisciplineScore(reload).openStake).toBe(25);
    expect(exportLedgerCsv(reload.ledger).split('\n').slice(1).map((row) => row.split(',')[5])).toEqual(['"20.00"', '"0.00"', '"-8.00"']);
    expect(exportTrackerCsv(reload.bets)).toContain('"75.00","25.00","12.00","8.00"');
  });
});

describe("ProfilePanel", () => {
  const props = {
    user: { email: "operator@promogrind.bet" },
    proStatus: null,
    darkMode: true,
    toggleTheme: vi.fn(),
    compactMode: false,
    toggleCompact: vi.fn(),
    currency: "USD",
    setCurrency: vi.fn(),
    onClose: vi.fn(),
  };

  it("renders identity and the data controls section", () => {
    wrap(<ProfilePanel {...props} />);
    expect(screen.getByText("operator@promogrind.bet")).toBeTruthy();
    expect(screen.getByText("Data Controls")).toBeTruthy();
    expect(screen.getByText("Restore")).toBeTruthy();
  });

  it("restore flow validates pasted JSON and rejects garbage", () => {
    wrap(<ProfilePanel {...props} />);
    fireEvent.click(screen.getByText("Restore"));
    const box = screen.getByLabelText(/paste promogrind export json/i);
    fireEvent.change(box, { target: { value: "not json at all" } });
    expect(screen.getByRole("status").textContent).toMatch(/not valid json/i);
  });

  it("restore flow previews and applies a valid export", () => {
    localStorage.setItem("pg_currency", "USD");
    wrap(<ProfilePanel {...props} />);
    fireEvent.click(screen.getByText("Restore"));
    const payload = {
      product: "PromoGrind",
      type: "local-data-export",
      generatedAt: "2026-07-01T00:00:00Z",
      data: { pg_missions: JSON.stringify({ streak: 3 }) },
    };
    const box = screen.getByLabelText(/paste promogrind export json/i);
    fireEvent.change(box, { target: { value: JSON.stringify(payload) } });
    expect(screen.getByRole("status").textContent).toMatch(/ready: 1 item/i);
    fireEvent.click(screen.getByText("Merge Into This Device"));
    expect(localStorage.getItem("pg_missions")).toContain("streak");
  });
});

describe("UserMenu", () => {
  const props = {
    user: { email: "operator@promogrind.bet" },
    proStatus: null,
    darkMode: true,
    toggleTheme: vi.fn(),
    compactMode: false,
    toggleCompact: vi.fn(),
    currency: "USD",
    setCurrency: vi.fn(),
    syncStatus: "idle",
    onSessionClick: vi.fn(),
  };

  it("renders the trigger and opens the menu", () => {
    const { container } = wrap(<UserMenu {...props} />);
    const trigger = container.querySelector("button");
    expect(trigger).toBeTruthy();
    fireEvent.click(trigger);
    expect(container.textContent).toMatch(/operator@promogrind.bet|Theme|Sign/i);
  });
});

describe("Ledger", () => {
  it('preserves untouched legacy ledger shapes when adding a cash entry', () => {
    const legacy = { id: 'legacy', date: '2026-06-01', book: 'DraftKings', type: 'Other', actualProfit: '$1,250.125', notes: 'Original record' };
    const unclassified = { id: 'unclassified', book: 'Test book', profit: '?' };
    const syncAppData = vi.fn();
    render(<AppDataCtx.Provider value={{ appData: { ledger: [legacy, unclassified] }, syncAppData }}><Ledger /></AppDataCtx.Provider>);
    fireEvent.change(screen.getByLabelText('Net Profit'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: '+ ADD' }));
    const [saved] = syncAppData.mock.lastCall;
    expect(saved.ledger).toEqual([expect.objectContaining({ profit: '10' }), legacy, unclassified]);
  });

  it("renders seeded entries with P/L totals", () => {
    const { container } = wrap(<Ledger />);
    expect(container.textContent).toMatch(/P\/?L|Ledger/i);
    expect(container.textContent).toContain("DraftKings");
  });

  it("toggles the P/L heatmap grid", () => {
    wrap(<Ledger />);
    const toggle = screen.getByText(/Show.*P\/L Heatmap/);
    fireEvent.click(toggle);
    expect(screen.getByText(/Hide.*P\/L Heatmap/)).toBeTruthy();
  });

  it("previews a synthetic example without writing it into canonical app data", () => {
    const syncAppData = vi.fn();
    render(
      <ToastCtx.Provider value={vi.fn()}>
        <AppDataCtx.Provider value={{ appData: { ledger: [] }, syncAppData, syncDiagnostics: {}, syncStatus: "idle", isOnline: true }}>
          <Ledger />
        </AppDataCtx.Provider>
      </ToastCtx.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Preview an example" }));
    expect(screen.getByRole("note").textContent).toMatch(/Example only · never saved/);
    expect(syncAppData).not.toHaveBeenCalled();
  });

  it("surfaces quarantined rows as excluded evidence with an explicit cleanup", () => {
    const syncAppData = vi.fn();
    const appData = {
      ledger: [],
      _ledgerQuarantine: [{ key: "ledger-demo", reason: "legacy-demo-id", entry: { id: "ledger-demo", profit: "138.60" } }],
      _tombstones: { ledger: { "ledger-demo": Date.now() } },
    };
    render(
      <ToastCtx.Provider value={vi.fn()}>
        <AppDataCtx.Provider value={{ appData, syncAppData, syncDiagnostics: {}, syncStatus: "idle", isOnline: true }}>
          <Ledger />
        </AppDataCtx.Provider>
      </ToastCtx.Provider>,
    );
    expect(screen.getByRole("status").textContent).toMatch(/excluded from every total/);
    fireEvent.click(screen.getByRole("button", { name: "Remove quarantined examples" }));
    expect(syncAppData).toHaveBeenCalledWith(expect.objectContaining({
      _ledgerQuarantine: [],
      _tombstones: appData._tombstones,
    }));
  });
});
