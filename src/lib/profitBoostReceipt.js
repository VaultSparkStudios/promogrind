import { assessProfitBoostFill, modelProfitBoost } from '../../supabase/functions/_shared/profit-boost.mjs';
import { createImportEntityId } from './entityId.js';

const VERSION = 1;
const INPUT_KEYS = ['stake', 'odds', 'boostPct', 'maxExtra', 'hedgeOdds'];
const OUTPUT_KEYS = ['boostedPayout', 'hedgeStake', 'cashRequired', 'profitIfBoostedWins', 'profitIfHedgeWins', 'modeledMinimum'];
const FILL_KEYS = ['profitIfBoostedWins', 'profitIfHedgeWins', 'modeledMinimum'];
const INPUT = /^[-+./\s\d]{0,64}$/;
const copyFields = (record, keys) => Object.fromEntries(keys.map((key) => [key, record[key]]));
const validInput = (value) => typeof value === 'string' && INPUT.test(value);
const validResults = (record, keys) => record && keys.every((key) => Number.isFinite(record[key]));

export function normalizeProfitBoostReceipt(receipt) {
  if (receipt?.schemaVersion !== VERSION || !/^profit-boost\/\d{1,5}$/.test(receipt.formula ?? '')) return null;
  const { inputs, outcomes, accepted, capturedAt } = receipt;
  if (typeof capturedAt !== 'string' || !Number.isFinite(Date.parse(capturedAt))) return null;
  if (!inputs || !INPUT_KEYS.every((key) => validInput(inputs[key])) || !validResults(outcomes, OUTPUT_KEYS)) return null;
  if (!['unknown', 'matching', 'different'].includes(accepted?.settlement)) return null;
  if (accepted.results && (accepted.settlement !== 'matching' || !validResults(accepted.results, FILL_KEYS)
      || !validInput(accepted.stake) || !validInput(accepted.odds))) return null;
  return {
    schemaVersion: VERSION,
    formula: receipt.formula,
    capturedAt: new Date(capturedAt).toISOString(),
    inputs: copyFields(inputs, INPUT_KEYS),
    outcomes: copyFields(outcomes, OUTPUT_KEYS),
    accepted: {
      settlement: accepted.settlement,
      ...(accepted.results ? { stake: accepted.stake, odds: accepted.odds, results: copyFields(accepted.results, FILL_KEYS) } : {}),
    },
  };
}

export function buildProfitBoostReceipt(input, fill, capturedAt = new Date()) {
  const model = modelProfitBoost(input);
  if ('error' in model) return null;
  const accepted = assessProfitBoostFill(input, fill);
  return normalizeProfitBoostReceipt({
    schemaVersion: VERSION,
    formula: model.formula,
    capturedAt: capturedAt.toISOString(),
    inputs: Object.fromEntries(INPUT_KEYS.map((key) => [key, String(input[key] ?? '').trim()])),
    outcomes: model,
    accepted: {
      settlement: fill.settlement,
      ...(!('error' in accepted) ? { stake: String(fill.hedgeStake).trim(), odds: Number(fill.hedgeStake) ? String(fill.hedgeOdds).trim() : '', results: accepted } : {}),
    },
  });
}

export function profitBoostReceiptWorkflow(receipt) {
  const { inputs, accepted, formula, capturedAt } = receipt;
  const { settlement, stake = '', odds = '' } = accepted;
  return {
    id: createImportEntityId('workflow', 'profit-boost-receipt', { inputs, settlement, stake, odds, formula }),
    source: 'offer_receipt', calculatorSlug: 'profit-boost', calculatorLabel: 'Profit Boost Converter',
    promoType: 'profit_boost', title: 'Profit Boost decision receipt',
    summary: `Entered ${inputs.boostPct}% boost · ${inputs.odds} / ${inputs.hedgeOdds}`,
    nextStep: 'Check current terms and settlement rules before using these prices.',
    status: 'queued', createdAt: capturedAt, decisionReceipt: receipt,
  };
}

export function profitBoostReceiptMatches(receipt) {
  const current = modelProfitBoost(receipt.inputs);
  if ('error' in current || current.formula !== receipt.formula || !OUTPUT_KEYS.every((key) => current[key] === receipt.outcomes[key])) return false;
  const { results, odds, stake, settlement } = receipt.accepted;
  if (!results) return true;
  const accepted = assessProfitBoostFill(receipt.inputs, { settlement, hedgeStake: stake, hedgeOdds: odds });
  return !('error' in accepted) && FILL_KEYS.every((key) => accepted[key] === results[key]);
}

export const profitBoostReceiptDraft = ({ stake, odds, boostPct, maxExtra, hedgeOdds }) => ({ s: stake, o: odds, bp: boostPct, mx: maxExtra, ho: hedgeOdds });
