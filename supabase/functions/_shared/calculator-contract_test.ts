import contract from "../calc-api/calculator-contract.json" with { type: "json" };
import { assessProfitBoostFill, modelProfitBoost, PROFIT_BOOST_FORMULA } from "./profit-boost.mjs";
import { handleCalculatorRequest } from "../calc-api/handler.ts";

for (const endpoint of contract.endpoints) {
  Deno.test(`public ${endpoint.slug} requests reproduce the versioned contract`, async () => {
    const target = "aliasFor" in endpoint ? contract.endpoints.find(({ path }) => path === endpoint.aliasFor) : endpoint;
    if (!target || !("examples" in target) || !target.examples?.length) throw new Error(`Missing fixture for ${endpoint.path}`);
    for (const example of target.examples) {
      const request = new Request(`http://localhost/calc-api${endpoint.path}`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(example.input),
      });
      const response = await handleCalculatorRequest(request);
      if (!response.ok) throw new Error(`${endpoint.path} returned HTTP ${response.status}`);
      const body = await response.json();
      for (const [field, expected] of Object.entries(example.expected)) {
        if (body.result?.[field] !== expected) throw new Error(`${endpoint.path} expected ${field}=${expected} but received ${body.result?.[field]}`);
      }
      if (JSON.stringify(body).includes("account_id")) throw new Error("Public response contained workspace identity.");
    }
  });
}

Deno.test("the Edge handler preserves exact input validation for odds and cash strings", async () => {
  const base = { odds1: "+110", odds2: "2.4", totalStake: "10.00" };
  for (const input of [
    { ...base, odds1: "+110example" }, { ...base, totalStake: "1.0000000000000001" },
    { ...base, totalStake: "1e2" }, { ...base, totalStake: "0x10" },
  ]) {
    const request = new Request("http://localhost/calc-api/arb-2way", { method: "POST", body: JSON.stringify(input) });
    if ((await handleCalculatorRequest(request)).status !== 400) throw new Error(`Invalid input passed the public contract: ${JSON.stringify(input)}`);
  }
});

Deno.test("public Profit Boost contract examples replay against the shared formula", () => {
  const boost = contract.endpoints.find((endpoint) => endpoint.slug === "profit-boost");
  if (boost?.formulaVersion !== PROFIT_BOOST_FORMULA || boost?.examples?.length !== 3) {
    throw new Error("Missing versioned Profit Boost fixtures.");
  }
  for (const { input, expected } of boost.examples) {
    const result = modelProfitBoost(input);
    if ('error' in result) throw new Error(result.error);
    if (result.modeledMinimum !== expected.modeledMinimum) {
      throw new Error(`Expected ${expected.modeledMinimum} at cap ${input.maxExtra}; received ${result.modeledMinimum}.`);
    }
  }
});

Deno.test("an accepted partial hedge has an asymmetric lower result and needs matching settlement", () => {
  const input = { stake: 50, odds: '+200', boostPct: 50, maxExtra: 25 };
  const fill = { hedgeStake: 20, hedgeOdds: '-220' };
  const result = assessProfitBoostFill(input, { ...fill, settlement: 'matching' });
  if ('error' in result || result.profitIfBoostedWins !== 105 || result.profitIfHedgeWins !== -40.91 || result.modeledMinimum !== -40.91) {
    throw new Error('Partial-fill result must use the actual accepted stake.');
  }
  const mismatched = assessProfitBoostFill(input, { ...fill, settlement: 'different' });
  if (!('error' in mismatched) || !mismatched.error) {
    throw new Error('Mismatched settlement must abstain.');
  }
  const unfilled = assessProfitBoostFill(input, { hedgeStake: 0, hedgeOdds: '', settlement: 'matching' });
  if ('error' in unfilled || unfilled.modeledMinimum !== -50) {
    throw new Error('An unfilled hedge does not need an opposing price.');
  }
});
