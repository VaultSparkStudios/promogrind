import React, { useEffect, useRef, useState } from 'react';
import { createEntityId } from '../lib/entityId.js';
import { reviewBetSettlement, SETTLEMENT_KINDS, settlementRevision } from '../lib/betSettlement.js';
import { K, S } from '../lib/shared.js';

const centsText = (value) => (value / 100).toFixed(2);
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function newPortion() {
  return { id: createEntityId('settlement'), kind: 'cash', date: new Date().toISOString().slice(0, 10), stake: '', cash: '', credit: '' };
}

export default function BetSettlementPanel({ bet, onSave, onClose }) {
  const prior = bet.settlement?.version === 1 ? bet.settlement : null;
  const [accepted, setAccepted] = useState(prior ? centsText(prior.accepted) : String(bet.stake ?? ''));
  const [parts, setParts] = useState(() => prior ? prior.parts.map((row) => ({ ...row,
    stake: centsText(row.stake), cash: centsText(row.cash), credit: centsText(row.credit),
  })) : [newPortion()]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [startingRevision] = useState(() => settlementRevision(bet));
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const draft = { accepted, parts };
  const review = reviewBetSettlement(bet, draft);
  const changedElsewhere = settlementRevision(bet) !== startingRevision;
  const change = (id, field, value) => setParts((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row));

  async function save(event) {
    event.preventDefault();
    if (review.error || saving || changedElsewhere) return;
    setSaving(true);
    try {
      if (await onSave(draft)) onClose();
      else setNotice('The save could not be confirmed. Your draft remains open.');
    } catch {
      setNotice('The settlement could not be saved.');
    } finally { setSaving(false); }
  }

  return <form aria-label="Reconcile tracked bet" className="bet-settlement" style={{ '--settle-border': K.bd, '--settle-surface': K.s2, '--settle-text': K.tx, '--settle-muted': K.dm, '--settle-accent': K.ac, '--settle-primary': K.gn, '--settle-ink': K.ink }} onSubmit={save}>
    <h2 ref={heading} tabIndex={-1}>Reconcile {bet.event || bet.game || `${bet.book} bet`}</h2>
    <p>Use this review for cash-funded bets. Enter the accepted cash stake and the amounts shown on the final slips. Each settled portion creates one dated ledger entry. Check the ledger first if you already recorded this cash movement.</p>
    <label>Accepted cash stake <input style={S.input} inputMode="decimal" value={accepted} onChange={(event) => setAccepted(event.target.value)} /></label>
    {parts.map(({ id, date, kind, stake, cash, credit }, index) => <fieldset key={id}>
      <legend>Settled portion {index + 1}</legend>
      <div className="bet-settlement__fields">
        <label>Settlement date <input style={S.input} type="date" value={date} onChange={(event) => change(id, 'date', event.target.value)} /></label>
        <label>Outcome <select style={S.input} value={kind} onChange={(event) => change(id, 'kind', event.target.value)}>{Object.entries(SETTLEMENT_KINDS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>Settled cash stake <input style={S.input} inputMode="decimal" value={stake} onChange={(event) => change(id, 'stake', event.target.value)} /></label>
        {kind !== 'void' && <label>Cash returned, including returned stake <input style={S.input} inputMode="decimal" value={cash} onChange={(event) => change(id, 'cash', event.target.value)} /></label>}
        {kind === 'refund' && <label>Promo credit received <input style={S.input} inputMode="decimal" value={credit} onChange={(event) => change(id, 'credit', event.target.value)} placeholder="0" /></label>}
      </div>
      {kind === 'void' && <p>A void returns this portion’s cash stake in full.</p>}
      <button type="button" onClick={() => setParts((current) => current.filter((row) => row.id !== id))}>Remove portion {index + 1}</button>
    </fieldset>)}
    <button type="button" onClick={() => setParts((current) => [...current, newPortion()])}>Add settled portion</button>
    <p className="bet-settlement__totals" role="status">{review.error || `Cash result ${usd.format(review.net / 100)} · Open accepted stake ${usd.format(review.open / 100)} · Promo credit ${usd.format(review.credit / 100)}`}</p>
    {changedElsewhere ? <p role="alert">This settlement changed in another session. Reopen the review to see the current portions.</p> : notice && <p role="status">{notice}</p>}
    <div className="bet-settlement__actions">
      <button type="submit" disabled={Boolean(review.error) || saving || changedElsewhere}>{saving ? 'Saving…' : 'Save to tracker and ledger'}</button>
      <button type="button" onClick={onClose} disabled={saving}>Close settlement review</button>
    </div>
  </form>;
}
