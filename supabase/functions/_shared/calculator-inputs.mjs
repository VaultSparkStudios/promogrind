// Retain cent resolution when the public response converts the amount to a JSON number.
const MAX_SAFE_CENTS = BigInt(Number.MAX_SAFE_INTEGER) / 2n;

export function decimalRatio(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const text = String(value).trim();
  if (text.length > 32 || !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  return { numerator: BigInt(whole + fraction), denominator: 10n ** BigInt(fraction.length) };
}

export function decimalInput(value) {
  const ratio = decimalRatio(value);
  return ratio ? Number(ratio.numerator) / Number(ratio.denominator) : NaN;
}

export function oddsRatio(value) {
  const text = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  if (text.length > 64) return null;
  if (text.includes('/')) {
    const pieces = text.split('/');
    if (pieces.length !== 2) return null;
    const [win, stake] = pieces.map(decimalRatio);
    if (!win?.numerator || !stake?.numerator) return null;
    const denominator = win.denominator * stake.numerator;
    return { numerator: denominator + win.numerator * stake.denominator, denominator };
  }

  const sign = text.startsWith('+') || text.startsWith('-') ? text[0] : '';
  const price = decimalRatio(sign ? text.slice(1) : text);
  if (!price) return null;
  const evenMoneyScale = 100n * price.denominator;
  if (sign && price.numerator < evenMoneyScale) return null;
  if (sign === '-') return { numerator: price.numerator + evenMoneyScale, denominator: price.numerator };
  if (price.numerator >= evenMoneyScale) return { numerator: price.numerator + evenMoneyScale, denominator: evenMoneyScale };
  return price.numerator > price.denominator ? price : null;
}

export function decimalOdds(value) {
  const ratio = oddsRatio(value);
  return ratio ? Number(ratio.numerator) / Number(ratio.denominator) : NaN;
}

export function cashCents(value) {
  const ratio = decimalRatio(value);
  if (!ratio) return null;
  const scaled = ratio.numerator * 100n;
  if (scaled % ratio.denominator !== 0n) return null;
  const cents = scaled / ratio.denominator;
  return cents <= MAX_SAFE_CENTS ? cents : null;
}

export const isSafeCents = (value) => value <= MAX_SAFE_CENTS && value >= -MAX_SAFE_CENTS;
export const roundCents = (numerator, denominator) => (2n * numerator + denominator) / (2n * denominator);
export const lower = (a, b) => a < b ? a : b;
