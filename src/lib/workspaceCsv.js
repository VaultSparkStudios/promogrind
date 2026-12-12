import { resolveRealizedOutcome } from './realizedOutcome.js';
import { createImportEntityId } from './entityId.js';

const trackerFields = new Set(['odds', 'price', 'bet odds', 'stake', 'risk', 'wager', 'status', 'result']);
const settlementFields = ['accepted stake', 'open accepted stake', 'net cash result', 'promo credit'];

function readCsvRecords(raw) {
  const text = raw.replace(/^\uFEFF/, '');
  const records = [];
  let record = [];
  let cell = '';
  let state = 'field';

  function finishCell() {
    record.push(cell);
    cell = '';
    state = 'field';
  }

  function finishRecord() {
    finishCell();
    if (record.some((value) => value.trim())) records.push(record);
    record = [];
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (state === 'quoted') {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        state = 'closed';
      } else {
        cell += char;
      }
    } else if (char === ',') {
      finishCell();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      finishRecord();
    } else if (state === 'closed') {
      if (char !== ' ' && char !== '\t') throw new Error('Unexpected text after a quoted field.');
    } else if (char === '"' && !cell.trim()) {
      cell = '';
      state = 'quoted';
    } else {
      cell += char;
    }
  }
  if (state === 'quoted') throw new Error('A quoted field is missing its closing quote.');
  finishRecord();
  return records;
}

export function parseBetCsvRows(raw, today = new Date().toISOString().split('T')[0]) {
  const [header, ...rows] = readCsvRecords(raw);
  if (!rows.length) throw new Error('Need at least a header row and one data row.');
  const headers = header.map((value) => value.trim().toLowerCase());
  if (!headers.some((value) => trackerFields.has(value))) throw new Error('No bet tracker columns were found in the header.');
  const namedHeaders = headers.filter(Boolean);
  if (new Set(namedHeaders).size !== namedHeaders.length) throw new Error('The CSV contains duplicate column names.');

  return rows.map((columns, index) => {
    if (columns.length > headers.length) throw new Error(`Data row ${index + 1} has more fields than the header.`);
    const record = Object.fromEntries(headers.map((key, column) => [key, columns[column] ?? '']));
    if (settlementFields.some((key) => record[key]?.trim())) {
      throw new Error(`Data row ${index + 1} has settlement summaries. Remove rows with settlement summaries before importing. The CSV does not include the underlying settlement records.`);
    }
    const value = (key) => record[key]?.trim();
    const event = record['event / matchup'];
    const normalized = {
      date: value('date') || value('settled date') || value('place date') || today,
      book: value('book') || value('sportsbook') || 'Imported',
      type: value('type') || value('bet type') || 'Moneyline',
      odds: value('odds') || value('price') || value('bet odds') || '+100',
      stake: (value('stake') || value('risk') || value('wager') || '0').replace('$', ''),
      toWin: (value('to win') || value('towin') || value('profit') || '0').replace('$', ''),
      status: (value('status') || value('result') || 'open').toLowerCase().replace('win', 'won').replace('loss', 'lost'),
      notes: record.description || record.notes || record.event || '',
      ...(event?.trim() ? { event } : {}),
    };
    return { id: createImportEntityId('bet', 'csv-v1', normalized, index), ...normalized };
  });
}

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
