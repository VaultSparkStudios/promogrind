import { resolveRealizedOutcome } from './realizedOutcome.js';

function csvCell(value = '') {
  let text = String(value ?? '');
  if (/^[=+\-@]/.test(text.trimStart()) && !/^[+-]?\d+(?:\.\d+)?$/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function rowCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}

const formatCents = (amount) => Number.isSafeInteger(amount) ? (amount / 100).toFixed(2) : '';

export function exportLedgerCsv(entries) {
  const headers = ['Date', 'Book', 'Type', 'Bonus', 'Hedge', 'Profit', 'EV%', 'Notes', 'Settled cash stake', 'Cash returned', 'Promo credit', 'Tracker record'];
  return rowCsv(headers, entries.flatMap((entry) => {
    const outcome = resolveRealizedOutcome(entry);
    if (outcome.state !== 'resolved') return [];
    return [[entry.date, entry.book, entry.type, entry.bonus, entry.hedge, outcome.value.toFixed(2), entry.ev, entry.notes,
      ...['stake', 'cash', 'credit'].map((key) => formatCents(entry.settlementPart?.[key])), entry.betId]];
  }));
}

export function exportTrackerCsv(bets) {
  const headers = ['Date', 'Book', 'Event / Matchup', 'Type', 'Odds', 'Stake', 'To Win', 'Status', 'Notes', 'Accepted stake', 'Open accepted stake', 'Net cash result', 'Promo credit'];
  return rowCsv(headers, bets.map((bet) => [bet.date, bet.book, bet.event || bet.game, bet.type, bet.odds, bet.stake, bet.toWin, bet.status, bet.notes,
    ...['accepted', 'open', 'net', 'credit'].map((key) => formatCents(bet.settlement?.[key]))]));
}
