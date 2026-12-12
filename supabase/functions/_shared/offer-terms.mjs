import { cashCents, decimalInput } from './calculator-inputs.mjs';

export function normalizeOfferText(input) {
  return String(input || "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[\u00a0]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const NUMBER = String.raw`\$?\s*(?:\d[\d,]*(?:\.\d+)?|\.\d+)\s*%?`;
const RANGE_BEFORE = new RegExp(String.raw`(?:${NUMBER}\s*(?:\bto\b|[–—-])|\bbetween\s+${NUMBER}\s+and)\s*$`, 'i');
const RANGE_AFTER = new RegExp(String.raw`^\s*%?\s*(?:\bto\b|[–—-])\s*${NUMBER}`, 'i');

export function offerNumberQualifier(text, start, end) {
  const prefix = text.slice(Math.max(0, start - 90), start);
  const suffix = text.slice(end, end + 90);
  if (RANGE_BEFORE.test(prefix) || RANGE_AFTER.test(suffix)) return 'uncertain';
  if (/(?:\bup\s+to|\bat\s+most|\bno\s+more\s+than|\bmaximum)\s*(?:(?:an?|the)\s*)?$/i.test(prefix)) return 'ceiling';
  if (/(?:\b(?:about|roughly|around|approximately|at\s+least|more\s+than|between)|[+−-])\s*$/i.test(prefix)) return 'uncertain';
  return 'exact';
}

const BOOST_TERMS = [
  { key: "boost", label: "Boost percentage", pattern: /(?<![\w.+−-])(\d+(?:\.\d+)?|\.\d+)\s*%\s*(?:profit\s+|odds\s+)?boost\b/gi },
  { key: "extra", label: "Maximum extra winnings", pattern: /\bmax(?:imum)?\s+(?:extra|additional)\s+(?:winnings|profit)\s*(?:of|:|is)?\s*\$(\d[\d,]*(?:\.\d+)?)(?![\w,]|\.\d)|\bup\s+to\s+\$(\d[\d,]*(?:\.\d+)?)\s+(?:in\s+)?(?:extra|additional)\s+(?:winnings|profit)\b/gi },
  { key: "stake", label: "Maximum eligible stake", pattern: /\bmax(?:imum)?\s+(?:eligible\s+)?(?:stake|bet|wager)\s*(?:of|:|is)?\s*\$(\d[\d,]*(?:\.\d+)?)(?![\w,]|\.\d)/gi },
];

export function reviewBoostTerms(text) {
  const normalized = normalizeOfferText(text);
  return BOOST_TERMS.map(({ key, label, pattern }) => {
    const matches = [...normalized.matchAll(pattern)];
    const values = new Map();
    let invalid = false;
    for (const match of matches) {
      const raw = match[1] || match[2];
      const amountText = key === 'boost' ? raw : `$${raw}`;
      const start = match.index + match[0].indexOf(amountText);
      const qualifier = offerNumberQualifier(normalized, start, start + amountText.length);
      if (key === 'boost') {
        if (qualifier !== 'exact') { invalid = true; continue; }
        const amount = decimalInput(raw);
        if (!Number.isFinite(amount)) { invalid = true; continue; }
        const token = raw.replace(/^\./, '0.').replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
        values.set(token, { value: amount, inputValue: token });
      } else {
        const grouped = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw);
        const token = raw.replaceAll(',', '');
        const cents = grouped ? cashCents(token) : null;
        if (cents === null || qualifier === 'uncertain') { invalid = true; continue; }
        values.set(cents, { value: Number(cents) / 100, inputValue: token });
      }
    }
    const state = values.size > 1 ? 'conflict' : !invalid && values.size === 1 ? 'matched' : 'check';
    const accepted = state === 'matched' ? values.values().next().value : { value: null, inputValue: '' };
    return { key, label, ...accepted, evidence: matches.slice(0, 2).map((match) => match[0]), state };
  });
}
