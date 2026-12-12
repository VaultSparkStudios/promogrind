import React, { useMemo, useState } from "react";
import { calcEV, K, font } from "../lib/shared.js";
import CalculatorReceipt from "../components/CalculatorReceipt.jsx";
import CalcNextStep from "../components/CalcNextStep.jsx";
import { S, In, RR, Nt, Tl, Help, useCalcMemory } from "../ui.jsx";
import { useCalculatorActivation } from "../lib/useCalculatorActivation.js";

export default function PlusEV() {
  const [mem, setMem] = useCalcMemory("ev", { yo: "+120", fo: "+105", s: "100" });
  const { yo, fo, s } = mem;
  const setYo = (v) => setMem("yo", v);
  const setFo = (v) => setMem("fo", v);
  const setS = (v) => setMem("s", v);
  const r = useMemo(() => calcEV(yo, fo, s), [yo, fo, s]);
  const activate = useCalculatorActivation("ev", r);
  const [showReceipt, setShowReceipt] = useState(false);
  return (
    <div>
      <div style={S.card}>
        <Tl t="Expected Value Calculator" badge="+EV" bc={K.gn} shareable />
        <div style={S.row} onChangeCapture={activate}><In l="Sportsbook's Odds" v={yo} set={setYo} ph="+120" /><In l="Fair (No-Vig) Odds" v={fo} set={setFo} ph="+105" /><In l="Bet Size" v={s} set={setS} pre="$" /></div>
        {!r && <p role="status">Enter valid offered and fair odds, and a positive cash stake with up to two decimal places.</p>}
        {r && (
          <div role="status" aria-live="polite" aria-atomic="false" style={S.res(r.ok)}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 12 }}>
              <span style={S.big(r.ok ? K.gn : K.rd)}>{r.ok ? "+" : ""}${r.ev}</span>
              <span style={{ fontSize: 14, color: K.dm }}>expected value per bet</span>
              <button onClick={() => setShowReceipt(true)} style={{ marginLeft: "auto", padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📄 Receipt</button>
            </div>
            <RR l="ROI per bet" v={`${r.roi}%`} c={r.ok ? K.gn : K.rd} b /><RR l="Assumed win probability" v={`${r.fp}%`} /><RR l="Relative price difference" v={`${r.edge}%`} c={r.ok ? K.gn : K.rd} />
            <Nt c={r.ok ? K.gn : K.rd}>{r.ok ? "Positive modeled expected value at the entered prices and assumed probability. A single bet or a series of bets can still lose." : "The entered prices and assumed probability produce no positive expected value."}</Nt>
            {showReceipt && (
              <CalculatorReceipt
                calcName="Expected Value Calculator"
                inputs={[
                  { label: "Sportsbook Odds", value: yo },
                  { label: "Fair (No-Vig) Odds", value: fo },
                  { label: "Bet Size", value: `$${s}` },
                ]}
                outputs={[
                  { label: "Assumed win probability", value: `${r.fp}%` },
                  { label: "Relative price difference", value: `${r.edge}%` },
                  { label: "ROI per Bet", value: `${r.roi}%` },
                  { label: "Expected Value", value: `${r.ok ? "+" : ""}$${r.ev}`, highlight: true },
                ]}
                disclaimer="Expected value depends on the assumed win probability and offered odds. Fees and pricing errors can change the result."
                onClose={() => setShowReceipt(false)}
              />
            )}
          </div>
        )}
        {r && r.ok && <CalcNextStep calcKey="ev" />}
      </div>
      <Help entries={[
        ["Expected Value (EV)", "The mathematical average profit or loss under the entered probability and payout. The probability is an assumption; positive expected value does not guarantee profit or a correct estimate."],
        ["Example", "Fair odds say a team has a 50% chance to win (fair odds: +100). A sportsbook offers +120 on that team. You're getting paid $120 for a $100 bet on something that's actually a coin flip. Over 100 such bets, you'd expect to win 50 of them at +120 = $6,000 in winnings, while losing 50 × $100 = $5,000. Net: +$1,000. That's +EV."],
        ["A modeled average is not a guaranteed outcome", "An individual result can lose, and repeated results can remain below the modeled average. There is no universal number of bets that guarantees convergence. Costs and a mistaken probability can reverse the conclusion."],
        ["Where to get Fair Odds", "A no-vig market estimate can be a reference, but it is not a verified true probability. Expected value compares your probability assumption with the actual offered payout and costs."],
      ]} />
    </div>
  );
}
