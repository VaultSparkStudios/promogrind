import React, { useMemo, useState } from "react";
import CalculatorReceipt from "../components/CalculatorReceipt.jsx";
import { calcKelly, K, font } from "../lib/shared.js";
import { S, In, RR, Nt, Tl, Help, useCalcMemory } from "../ui.jsx";
import { CANONICAL_APP_URL } from "../launchState.js";
import { decimalInput } from '../../supabase/functions/_shared/calculator-inputs.mjs';
import { useCalculatorActivation } from "../lib/useCalculatorActivation.js";

export default function KellyCriterion() {
  const [mem, setMem] = useCalcMemory("kelly", { wp: "55", odds: "+110", br: "1000", frac: "25" });
  const { wp, odds, br, frac } = mem;
  const setWp = (v) => setMem("wp", v);
  const setOdds = (v) => setMem("odds", v);
  const setBr = (v) => setMem("br", v);
  const setFrac = (v) => setMem("frac", v);
  const r = useMemo(() => calcKelly(wp, odds, br, decimalInput(frac) / 100), [wp, odds, br, frac]);
  const activate = useCalculatorActivation("kelly", r);
  const [rCopied, setRCopied] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const copyResult = () => {
    if (!r) return;
    const text = `📊 Kelly Criterion — PromoGrind\nAssumed win probability: ${wp}% | Odds: ${odds} | Bankroll: $${br} | Kelly Fraction: ${frac}%\nModeled stake: $${r.bet}\nFull Kelly: ${r.k}% | Fractional Kelly: ${r.ak}%\n${CANONICAL_APP_URL}`;
    try { navigator.clipboard.writeText(text); } catch {}
    setRCopied(true); setTimeout(() => setRCopied(false), 1500);
  };
  return (
    <div>
      <div style={S.card}>
        <Tl t="Kelly Criterion Bet Sizer" badge="+EV SIZING" bc={K.gn} shareable />
        <div style={S.row} onChangeCapture={activate}><In l="Win Probability %" v={wp} set={setWp} ph="55" /><In l="Odds" v={odds} set={setOdds} ph="+110" /><In l="Bankroll" v={br} set={setBr} pre="$" ph="1000" /><In l="Kelly Fraction %" v={frac} set={setFrac} ph="25" /></div>
        {!r && <p role="status">Enter a win probability between 0% and 100%, a valid price, a positive bankroll with up to two decimal places, and a Kelly fraction from 0% to 100%.</p>}
        {r && (
          <div role="status" aria-live="polite" aria-atomic="false" style={S.res(r.ok)}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 12 }}>
              <span style={S.big(r.ok ? K.gn : K.rd)}>${r.bet}</span>
              <span style={{ fontSize: 14, color: K.dm }}>modeled stake</span>
              <button onClick={copyResult} style={{ marginLeft: "auto", padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: rCopied ? K.gn : K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📋 {rCopied ? "Copied!" : "Copy"}</button>
              <button onClick={() => setShowReceipt(true)} style={{ padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📄 Receipt</button>
            </div>
            <RR l="Full Kelly %" v={`${r.k}%`} c={K.dm} /><RR l={`${frac}% Fractional Kelly`} v={`${r.ak}%`} c={K.ac} b /><RR l="Expected value (% of stake)" v={`${r.ok ? "+" : ""}${r.ev}%`} c={r.ok ? K.gn : K.rd} />
            {showReceipt && r.ok && (
              <CalculatorReceipt
                calcName="Kelly Criterion Bet Sizer"
                inputs={[
                  { label: "Win Probability", value: `${wp}%` },
                  { label: "Odds", value: odds },
                  { label: "Bankroll", value: `$${br}` },
                  { label: "Kelly Fraction", value: `${frac}%` },
                ]}
                outputs={[
                  { label: "Full Kelly %", value: `${r.k}%` },
                  { label: `${frac}% Fractional Kelly`, value: `${r.ak}%` },
                  { label: "Expected Value", value: `${r.ev}%` },
                  { label: "Modeled stake", value: `$${r.bet}`, highlight: true },
                ]}
                onClose={() => setShowReceipt(false)}
              />
            )}
            <Nt c={r.ok ? K.yl : K.rd}>{r.ok ? "A smaller Kelly fraction produces a smaller modeled stake. The result remains sensitive to your win probability estimate." : "The modeled stake is zero because the entered win probability and odds do not produce a positive edge."}</Nt>
          </div>
        )}
      </div>
      <Help entries={[
        ["Full Kelly", "The model computes a bankroll fraction from the assumed win probability and offered odds."],
        ["Fractional Kelly", "The percentage scales the full fraction. For example, 50% Kelly applies half of the full fraction to the bankroll."],
        ["Zero stake", "The modeled stake is zero when the input probability implies no positive edge or the selected Kelly fraction is 0%."],
        ["Assumptions", "Uncertain probabilities, correlated positions, changing prices, and settlement differences can affect outcomes. This calculation does not estimate risk of ruin."],
      ]} />
    </div>
  );
}
