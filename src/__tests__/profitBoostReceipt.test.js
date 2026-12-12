import { describe, expect, it } from 'vitest';
import { buildProfitBoostReceipt, normalizeProfitBoostReceipt, profitBoostReceiptMatches, profitBoostReceiptWorkflow } from '../lib/profitBoostReceipt.js';
import { appendWorkflow, patchWorkflowState } from '../workflows/store.js';

const terms = { stake: '50', odds: '+200', boostPct: '50', maxExtra: '25', hedgeOdds: '-220' };
const fill = { settlement: 'matching', hedgeStake: '20', hedgeOdds: '-220' };

describe('profit boost decision receipts', () => {
  it('keeps the modeled and accepted outcomes and reproduces them after a workspace update', () => {
    const receipt = buildProfitBoostReceipt(terms, fill, new Date('2026-12-11T22:00:00.000Z'));
    expect(receipt.outcomes.modeledMinimum).toBe(4.69);
    expect(receipt.accepted.results.modeledMinimum).toBe(-40.91);

    const workflow = profitBoostReceiptWorkflow(receipt);
    const data = appendWorkflow({}, workflow);
    const updated = patchWorkflowState(data, data.workflowInbox[0], { status: 'skipped' });
    const restored = JSON.parse(JSON.stringify(updated)).workflowInbox[0];
    expect(restored.status).toBe('skipped');
    expect(restored.decisionReceipt).toEqual(receipt);
    expect(profitBoostReceiptMatches(normalizeProfitBoostReceipt(restored.decisionReceipt))).toBe(true);
    expect(profitBoostReceiptWorkflow(buildProfitBoostReceipt(terms, fill)).id).toBe(workflow.id);
  });

  it('stores only the stated settlement condition when an accepted hedge is incomparable', () => {
    const receipt = buildProfitBoostReceipt(terms, { settlement: 'different', hedgeStake: 'discard pasted value', hedgeOdds: '-220' });
    expect(receipt.accepted).toEqual({ settlement: 'different' });
    expect(JSON.stringify(receipt)).not.toContain('discard pasted value');
    expect(profitBoostReceiptMatches(receipt)).toBe(true);
  });

  it('detects a stored formula or amount that differs from the replayed result', () => {
    const receipt = buildProfitBoostReceipt(terms, fill);
    expect(profitBoostReceiptMatches({ ...receipt, formula: 'profit-boost/999' })).toBe(false);
    expect(profitBoostReceiptMatches({ ...receipt, outcomes: { ...receipt.outcomes, modeledMinimum: 88 } })).toBe(false);
    expect(normalizeProfitBoostReceipt({ ...receipt, inputs: { ...receipt.inputs, odds: 'non-numeric notes' } })).toBeNull();
  });
});
