import { calcArb2, calcBonus, calcBoost, calcEV, calcKelly, calcNV } from "../lib/shared.js";
import { decimalInput } from '../../supabase/functions/_shared/calculator-inputs.mjs';
import { widgetTools } from "./routes.js";
import "./widget.css";

const configurations = {
  "profit-boost": ["Profit Boost Calculator", calcBoost,
    [["Stake", "50"], ["Original odds", "+200"], ["Boost percentage", "50"], ["Max extra winnings", "25"], ["Hedge odds", "-220"]],
    [["Hedge stake", "hs", "$"], ["Net if boosted bet wins", "pBW", "$"], ["Net if hedge wins", "pHW", "$"], ["Lower modeled outcome", "g", "$"]]],
  "bonus-bet": ["Bonus Bet Converter", calcBonus,
    [["Bonus bet size", "200"], ["Bonus odds", "+300"], ["Hedge odds", "-350"]],
    [["Hedge stake", "hs", "$"], ["Lower modeled outcome", "g", "$"], ["Conversion", "r", "%"]]],
  "arb-2way": ["Two-Way Arbitrage Calculator", calcArb2,
    [["First outcome odds", "+110"], ["Second outcome odds", "+105"], ["Total cash stake", "100"]],
    [["First stake", "s1", "$"], ["Second stake", "s2", "$"], ["Modeled net", "pr", "$"]]],
  "no-vig": ["No-Vig Calculator", calcNV, [["First outcome odds", "-110"], ["Second outcome odds", "-110"]],
    [["Market margin", "v", "%"], ["First fair price", "fo1"], ["Second fair price", "fo2"]]],
  "kelly": ["Kelly Criterion Calculator", (p, odds, bank, fraction) => calcKelly(p, odds, bank, decimalInput(fraction) / 100),
    [["Win probability (%)", "55"], ["Offered odds", "+110"], ["Bankroll", "1000"], ["Kelly fraction (%)", "25"]],
    [["Full Kelly fraction", "k", "%"], ["Modeled stake", "bet", "$"]]],
  "ev": ["Expected Value Calculator", calcEV,
    [["Offered odds", "+120"], ["Fair odds", "+105"], ["Cash stake", "100"]],
    [["Expected value", "ev", "$"], ["Modeled return", "roi", "%"]]],
};

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const form = document.querySelector('form');
const result = document.querySelector('[role="status"]');
const title = document.querySelector('h1');
const tool = new URLSearchParams(location.search).get('tool') || 'profit-boost';
const configuration = widgetTools.has(tool) ? configurations[tool] : null;
if (!configuration) {
  title.textContent = 'Calculator unavailable';
  result.textContent = 'Choose a supported tool using the link below.';
} else {
  const [name, calculate, fields, output] = configuration;
  title.textContent = name;
  document.querySelector('a').href = `https://promogrind.bet/tools/${tool}`;
  const inputs = fields.map(([labelText, value]) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    label.textContent = labelText;
    input.value = value;
    input.maxLength = 24;
    input.autocomplete = 'off';
    label.append(input);
    form.append(label);
    return input;
  });
  function render() {
    const values = calculate(...inputs.map((input) => input.value));
    result.replaceChildren();
    if (!values || output.some(([, key, unit]) => unit && !Number.isFinite(Number(values[key])))) {
      result.textContent = 'Check the stake, odds, and other requested values.';
      return;
    }
    const list = document.createElement('dl');
    for (const [key, property, unit] of output) {
      const value = values[property];
      const label = document.createElement('dt');
      const display = document.createElement('dd');
      label.textContent = key;
      display.textContent = unit === '$' ? currency.format(Number(value)) : `${value}${unit || ''}`;
      list.append(label, display);
    }
    result.append(list);
  }
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', render);
  render();
}
