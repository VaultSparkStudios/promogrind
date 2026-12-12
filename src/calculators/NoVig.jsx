import React, { useMemo, useState } from "react";
import { calcNV, K, font } from "../lib/shared.js";
import CalculatorReceipt from "../components/CalculatorReceipt.jsx";
import { S, In, RR, Nt, Tl, Help, useCalcMemory } from "../ui.jsx";
import { useCalculatorActivation } from "../lib/useCalculatorActivation.js";

export default function NoVig() {
  const [mem, setMem] = useCalcMemory("no-vig", { o1: "-110", o2: "-110" });
  const { o1, o2 } = mem;
  const setO1 = (v) => setMem("o1", v);
  const setO2 = (v) => setMem("o2", v);
  const r = useMemo(() => calcNV(o1, o2), [o1, o2]);
  const activate = useCalculatorActivation("no-vig", r);
  const [showReceipt, setShowReceipt] = useState(false);
  return (
    <div>
      <div style={S.card}>
        <Tl t="No-Vig Fair Odds Calculator" badge="DEVIG" bc={K.pp} shareable />
        <div style={S.row} onChangeCapture={activate}><In l="Side 1 Odds" v={o1} set={setO1} ph="-110" /><In l="Side 2 Odds" v={o2} set={setO2} ph="-110" /></div>
        {!r && <p role="status">Enter valid prices for both sides of the same two-outcome market.</p>}
        {r && (
          <div role="status" aria-live="polite" aria-atomic="false" style={S.res(true)}>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
              <button onClick={() => setShowReceipt(true)} style={{ padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📄 Receipt</button>
            </div>
            <RR l="Sportsbook Vig (Juice)" v={`${r.v}%`} c={K.rd} b />
            <div style={{ marginTop: 8, marginBottom: 2, fontSize: 12, color: K.mt }}>SIDE 1</div>
            <RR l="Implied probability (with vig)" v={`${r.ip1}%`} c={K.dm} /><RR l="Normalized probability (no vig)" v={`${r.fp1}%`} c={K.gn} /><RR l="Fair Odds" v={r.fo1} c={K.pp} b />
            <div style={{ marginTop: 8, marginBottom: 2, fontSize: 12, color: K.mt }}>SIDE 2</div>
            <RR l="Implied probability (with vig)" v={`${r.ip2}%`} c={K.dm} /><RR l="Normalized probability (no vig)" v={`${r.fp2}%`} c={K.gn} /><RR l="Fair Odds" v={r.fo2} c={K.pp} b />
            <Nt c={K.ac}>Compare offers using the same market and settlement rules. Expected value may be positive if the offered price is better and the normalized probability is a good estimate.</Nt>
            {showReceipt && (
              <CalculatorReceipt
                calcName="No-Vig Fair Odds Calculator"
                inputs={[
                  { label: "Side 1 Odds", value: o1 },
                  { label: "Side 2 Odds", value: o2 },
                ]}
                outputs={[
                  { label: "Vig (Juice)", value: `${r.v}%` },
                  { label: "Side 1 Fair Odds", value: r.fo1 },
                  { label: "Side 1 normalized probability", value: `${r.fp1}%` },
                  { label: "Side 2 Fair Odds", value: r.fo2 },
                  { label: "Side 2 normalized probability", value: `${r.fp2}%` },
                ]}
                disclaimer="Fair odds are derived from the two prices entered. They estimate a benchmark for this market."
                onClose={() => setShowReceipt(false)}
              />
            )}
          </div>
        )}
      </div>
      <Help entries={[
        ["Vig (vigorish)", "The excess of the two implied probabilities over 100%. This measures the margin in the quoted prices."],
        ["Example", "At −110 on both sides, each price implies 52.4%. Together they imply 104.8%, which gives a 4.8% margin. Normalizing divides each implied probability by the total and gives 50% per side."],
        ["Fair odds", "The calculator converts the normalized estimates back into odds. Compare only prices on the same market under the same settlement rules."],
      ]} />
    </div>
  );
}
