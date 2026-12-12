import { createEntityId, createImportEntityId } from './entityId.js';
import { parseRealizedOutcomeValue } from './realizedOutcome.js';

export const SETTLEMENT_SOURCE = 'tracked_bet_settlement';
export const SETTLEMENT_KINDS = { cash: 'Cash settlement', void: 'Void', refund: 'Refund' };

export const settlementRevision = (bet) => bet?.settlement?.version === 1 ? bet.settlement.revision ?? 'unversioned' : null;
const rows = (bets) => Array.isArray(bets) ? bets : [];
const settlementState = (bet) => bet ? settlementRevision(bet) ?? 'unsettled' : 'absent';

export function settlementEdits(before, after) {
  const observed = new Map(rows(before).map((bet) => [bet.id, bet]));
  const proposed = new Map(rows(after).map((bet) => [bet.id, bet]));
  const edits = new Map();
  for (const [id, bet] of proposed) {
    const expected = settlementState(observed.get(id));
    const current = settlementState(bet);
    if (settlementRevision(bet) && expected !== current) edits.set(id, { expected, current });
  }
  if (Array.isArray(after)) {
    for (const [id, bet] of observed) {
      if (!proposed.has(id)) edits.set(id, { expected: settlementState(bet), current: 'absent' });
    }
  }
  return edits;
}

export function conflictingSettlement(edits, bets) {
  if (!edits.size) return false;
  const revisions = new Map(rows(bets).map((bet) => [bet.id, settlementState(bet)]));
  return [...edits].some(([id, { expected, current }]) => {
    const actual = revisions.get(id) ?? 'absent';
    return actual !== expected && actual !== current;
  });
}

function moneyCents(value) {
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(String(value ?? '').trim())) return null;
  const cents = Math.round(Number(value) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function reviewBetSettlement(bet, draft) {
  const accepted = moneyCents(draft.accepted);
  const requested = moneyCents(bet.stake);
  if (accepted === null || (requested !== null && accepted > requested)) {
    return { error: 'Enter the accepted cash stake. It can be lower than the requested stake.' };
  }
  const parts = [];
  const partIds = new Set();
  let settled = 0;
  let cash = 0;
  let credit = 0;
  for (const [index, row] of draft.parts.entries()) {
    const { id, date, kind } = row;
    const stake = moneyCents(row.stake);
    const returned = kind === 'void' ? stake : moneyCents(row.cash);
    const promo = kind === 'refund' ? moneyCents(row.credit || '0') : 0;
    if (!Object.hasOwn(SETTLEMENT_KINDS, kind) || stake === null || stake === 0 || returned === null || promo === null) {
      return { error: `Enter the settled stake and cash returned for portion ${index + 1}. Enter zero where applicable.` };
    }
    if (!id || partIds.has(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      return { error: `Enter a valid settlement date for portion ${index + 1}.` };
    }
    if (kind === 'refund' && returned + promo > stake) return { error: `The refund for portion ${index + 1} exceeds its settled stake. Use Cash settlement for an ordinary payout.` };
    partIds.add(id);
    parts.push({ id, date, kind, stake, cash: returned, credit: promo });
    settled += stake;
    cash += returned;
    credit += promo;
  }
  if (settled > accepted) return { error: 'The settled portions exceed the accepted stake.' };
  if (![cash, credit].every(Number.isSafeInteger)) return { error: 'The returns exceed the supported amount.' };
  return { version: 1, accepted, settled, cash, credit, open: accepted - settled, net: cash - settled, parts };
}

export function reconcileSettlementLedger(bets, ledger) {
  const settled = rows(bets).filter(({ settlement }) => settlement?.version === 1 && Array.isArray(settlement.parts));
  if (!settled.length) return ledger;
  const ids = new Set(settled.map(({ id }) => id));
  const linked = settled.flatMap((bet) => bet.settlement.parts.map((part) => ({
    id: createImportEntityId('ledger', 'bet-settlement', { betId: bet.id, partId: part.id }),
    source: SETTLEMENT_SOURCE, betId: bet.id, date: part.date, book: bet.book, type: SETTLEMENT_KINDS[part.kind],
    profit: ((part.cash - part.stake) / 100).toFixed(2), notes: bet.event || bet.game || '', settlementPart: part,
  })));
  return [...linked, ...(Array.isArray(ledger) ? ledger : []).filter((entry) => entry.source !== SETTLEMENT_SOURCE || !ids.has(entry.betId))];
}

export function saveBetSettlement(workspace, betId, draft) {
  const bet = (workspace.bets ?? []).find((item) => item.id === betId);
  if (!bet) return { error: 'This tracker record is no longer available.' };
  const receipt = reviewBetSettlement(bet, draft);
  if (receipt.error) return receipt;
  receipt.revision = createEntityId('settlement');
  if (['won', 'lost'].includes(bet.status)) receipt.outcomeTag = bet.status;
  else if (bet.settlement?.outcomeTag) receipt.outcomeTag = bet.settlement.outcomeTag;
  const status = receipt.open > 0 ? 'open' : receipt.settled > 0 ? 'settled' : 'unfilled';
  const bets = workspace.bets.map((item) => item.id === betId ? { ...item, status, settlement: receipt } : item);
  return { data: { ...workspace, bets, ledger: reconcileSettlementLedger(bets, workspace.ledger) } };
}

export function openTrackedBets(bets) {
  return rows(bets).filter((bet) => {
    return bet.settlement?.version === 1 ? bet.settlement.open > 0 : ['', 'open', 'pending', 'placed'].includes(String(bet.status ?? '').toLowerCase());
  }).map((bet) => {
    if (bet.settlement?.version !== 1) return bet;
    const stake = bet.settlement.open / 100;
    const originalStake = parseRealizedOutcomeValue(bet.stake);
    const toWin = parseRealizedOutcomeValue(bet.toWin);
    return { ...bet, stake, toWin: originalStake > 0 && toWin !== null ? (toWin * stake / originalStake).toFixed(2) : '' };
  });
}
