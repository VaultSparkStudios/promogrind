import { describe, expect, it } from "vitest";
import { exportLedgerCsv, exportTrackerCsv, parseBetCsvRows } from "../lib/workspaceCsv.js";

describe("parseBetCsvRows", () => {
  it("maps common sportsbook CSV headers into bet tracker rows", () => {
    const rows = parseBetCsvRows(
      "date,book,odds,stake,status,event\n2026-03-01,DraftKings,+150,$50,win,Chiefs ML",
      "2026-06-30",
    );

    expect(rows).toEqual([
      {
        id: "pg-bet-csv-v1-6d54e3a3f0069cd5",
        date: "2026-03-01",
        book: "DraftKings",
        type: "Moneyline",
        odds: "+150",
        stake: "50",
        toWin: "0",
        status: "won",
        notes: "Chiefs ML",
      },
    ]);

  });

  it("keeps a repeated import idempotent", () => {
    const csv = "date,book,odds,stake,status,event\n2026-03-01,DraftKings,+150,$50,win,Chiefs ML";
    expect(parseBetCsvRows(csv, "2026-06-30")[0].id).toBe(parseBetCsvRows(csv, "2026-08-01")[0].id);
  });

  it("rejects header-only input", () => {
    expect(() => parseBetCsvRows("date,book,odds")).toThrow("Need at least a header row");
  });

  it("preserves logical records, quoted notes, matchups, and empty columns from its own export", () => {
    const first = { date: '2026-12-11', book: 'FanDuel', event: 'Team A, Team B', type: 'Moneyline', odds: '+150', stake: '25', toWin: '37.50', status: 'open', notes: 'Said "go", then\nchecked terms' };
    const second = { ...first, date: '2026-12-12', event: 'Other event', book: '', notes: '' };
    const rows = parseBetCsvRows(exportTrackerCsv([first, second]));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject(first);
    expect(rows[1]).toMatchObject({ ...second, book: 'Imported' });
  });

  it("preserves empty positional fields and reads a BOM and CRLF input", () => {
    const [row] = parseBetCsvRows('\uFEFFdate,book,odds,stake,status\r\n2026-12-11,,+150,25,win\r\n');
    expect(row).toMatchObject({ book: 'Imported', odds: '+150', stake: '25', status: 'won' });
  });

  it("rejects a reporting export whose partial settlement cannot be restored from aggregates", () => {
    const report = exportTrackerCsv([{ date: '2026-12-11', book: 'FanDuel', odds: '+150', stake: '100', status: 'open', settlement: { accepted: 7500, open: 2500, net: 1200, credit: 800 } }]);
    expect(() => parseBetCsvRows(report)).toThrow('Data row 1 has settlement summaries');
  });

  it('rejects a cash ledger export instead of creating a fabricated open bet', () => {
    const ledgerReport = exportLedgerCsv([{ date: '2026-12-11', book: 'FanDuel', type: 'Other', profit: '12' }]);
    expect(() => parseBetCsvRows(ledgerReport)).toThrow('No bet tracker columns');
  });

  it("rejects a truncated quoted note or an extra field", () => {
    expect(() => parseBetCsvRows('odds,notes\n+120,"broken')).toThrow('closing quote');
    expect(() => parseBetCsvRows('odds,notes\n+120,unexpected,comma')).toThrow('more fields than the header');
  });
});
