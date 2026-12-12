import React, { useMemo, useState } from "react";
import { calcArb2, K, font } from "../lib/shared.js";
import { S, In, RR, Nt, Tl, Help, useCalcMemory } from "../ui.jsx";
import { CANONICAL_APP_URL } from "../launchState.js";
import ShareCard from "../components/ShareCard.jsx";
import CalculatorReceipt from "../components/CalculatorReceipt.jsx";
import CalcNextStep from "../components/CalcNextStep.jsx";
import { useCalculatorActivation } from "../lib/useCalculatorActivation.js";

export default function Arb2Way() {
  const [mem, setMem] = useCalcMemory("arb-2way", { o1: "+110", o2: "+105", t: "500" });
  const { o1, o2, t } = mem;
  const setO1 = (v) => setMem("o1", v);
  const setO2 = (v) => setMem("o2", v);
  const setT = (v) => setMem("t", v);
  const r = useMemo(() => calcArb2(o1, o2, t), [o1, o2, t]);
  const activate = useCalculatorActivation("arb-2way", r);
  const [rCopied, setRCopied] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const copyResult = () => {
    if (!r || !r.ok) return;
    const text = `2-Way Arbitrage — PromoGrind\nOutcome 1: ${o1} | Outcome 2: ${o2} | Total stake: $${t}\nStake side 1: $${r.s1} | Stake side 2: $${r.s2}\nPayout if side 1 wins: $${r.p1} | Payout if side 2 wins: $${r.p2}\nLower modeled net: +$${r.pr} | Modeled return: ${r.roi}%\nAssumes both wagers are accepted at the entered prices and cover opposite outcomes with matching settlement rules.\n${new URL('tools/arb-2way', CANONICAL_APP_URL)}`;
    try { navigator.clipboard.writeText(text); } catch {}
    setRCopied(true); setTimeout(() => setRCopied(false), 1500);
  };
  return (
    <div>
      <div style={S.card}>
        <Tl t="2-Way Arbitrage" shareable />
        <div style={S.row} onChangeCapture={activate}><In l="Outcome 1 (Book A)" v={o1} set={setO1} /><In l="Outcome 2 (Book B)" v={o2} set={setO2} /><In l="Total Stake" v={t} set={setT} pre="$" /></div>
        {!r && <p role="status">Enter valid American, decimal, or fractional prices and at least $0.02 in total cash, using cents.</p>}
        {r && (
          <div role="status" aria-live="polite" aria-atomic="false" style={S.res(r.ok)}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={S.big(r.ok ? K.gn : K.rd)}>{Number(r.pr) < 0 ? `-$${Math.abs(Number(r.pr)).toFixed(2)}` : `$${r.pr}`}</span>
              <span>Lower modeled net</span>
              {r.ok && <button onClick={copyResult} style={{ marginLeft: "auto", padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: rCopied ? K.gn : K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📋 {rCopied ? "Copied!" : "Copy"}</button>}
              {r.ok && <button onClick={() => setShowReceipt(true)} style={{ padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📄 Receipt</button>}
            </div>
            <RR l="Stake side 1" v={`$${r.s1}`} c={K.ac} b /><RR l="Payout if side 1 wins" v={`$${r.p1}`} c={K.dm} />
            <RR l="Stake side 2" v={`$${r.s2}`} c={K.ac} b /><RR l="Payout if side 2 wins" v={`$${r.p2}`} c={K.dm} />
            <RR l="Modeled return" v={`${r.roi}%`} c={r.ok ? K.gn : K.rd} />
            <Nt c={r.ok ? K.mt : K.rd}>{r.ok ? 'Verify that both wagers cover opposite outcomes with matching settlement rules and that both stakes are accepted.' : 'These prices and stakes do not produce a positive lower outcome. Check your accepted prices, stakes, and settlement rules.'}</Nt>
            {r.ok && !showShareCard && <button onClick={() => setShowShareCard(true)} style={{ marginTop: 10, width: "100%", padding: "7px 0", background: "transparent", border: `1px dashed ${K.pp}`, color: K.pp, borderRadius: 6, cursor: "pointer", fontSize: 14 }}>🎉 Share this arb</button>}
            {r.ok && showShareCard && <ShareCard title="2-Way Arbitrage" profit={`+$${r.pr} (${r.roi}% ROI)`} onClose={() => setShowShareCard(false)} />}
            {showReceipt && r.ok && (
              <CalculatorReceipt
                calcName="2-Way Arbitrage"
                inputs={[
                  { label: "Outcome 1 Odds (Book A)", value: o1 },
                  { label: "Outcome 2 Odds (Book B)", value: o2 },
                  { label: "Total Stake", value: `$${t}` },
                ]}
                outputs={[
                  { label: "Stake Side 1", value: `$${r.s1}` },
                  { label: "Payout if side 1 wins", value: `$${r.p1}` },
                  { label: "Stake Side 2", value: `$${r.s2}` },
                  { label: "Payout if side 2 wins", value: `$${r.p2}` },
                  { label: "ROI", value: `${r.roi}%` },
                  { label: "Lower modeled net", value: `+$${r.pr}`, highlight: true },
                ]}
                onClose={() => setShowReceipt(false)}
              />
            )}
          </div>
        )}
        {r && r.ok && <CalcNextStep calcKey="arb-2way" />}
      </div>
      <Help entries={[
        ["Arbitrage", "Betting both sides of the same event at different sportsbooks where the combined odds model a return. It works because different books set different odds. A positive model assumes every required wager is accepted at the entered prices and settles under matching rules. Rejections, voids, price changes and costs can cause a loss."],
        ["How to spot one", "The implied probabilities must sum to less than 100%; both prices do not have to be positive. At +105 on each of two exclusive outcomes, the sum is about 97.56%. Equal $500 stakes model a $1,025 payout and $25 net return on $1,000 total, before costs and execution risk."],
        ["Why the outcomes can differ", "Both stakes are rounded to whole cents and settle separately. The modeled net uses the lower of the two payouts after subtracting both stakes."],
      ]} />
    </div>
  );
}
