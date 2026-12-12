import React, { useState, useEffect, useMemo } from "react";
import { Link } from 'react-router-dom';
import { calcBoost, sensitivityBoost, K, font, fontD, f, downloadFile } from "../lib/shared.js";
import { AppDataCtx } from '../contexts.jsx';
import { S, In, RR, Tl, Nt, Help, useCalcMemory } from "../ui.jsx";
import { CANONICAL_APP_URL } from "../launchState.js";
import SensitivityChip from "../components/SensitivityChip.jsx";
import ResultFeedbackCard from "../components/ResultFeedbackCard.jsx";
import CalculatorTrustBadge from "../components/CalculatorTrustBadge.jsx";
import BookCTA from "../components/BookCTA.jsx";
import ShareCard from "../components/ShareCard.jsx";
import CalculatorReceipt from "../components/CalculatorReceipt.jsx";
import { assessProfitBoostFill, modelProfitBoost } from "../../supabase/functions/_shared/profit-boost.mjs";
import { useCalculatorActivation } from "../lib/useCalculatorActivation.js";
import { buildProfitBoostReceipt, normalizeProfitBoostReceipt, profitBoostReceiptDraft, profitBoostReceiptMatches, profitBoostReceiptWorkflow } from '../lib/profitBoostReceipt.js';
import { appendWorkflow } from '../workflows/store.js';

const usd = (value) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));
const practiceCases = [
  { title: "Positive at the entered prices", values: ["50", "+200", "50", "25", "-220"], expected: "check", reason: "A positive model is a reason to verify both prices, the cap, and settlement. It does not establish that either stake will be accepted." },
  { title: "The cap removes the boost", values: ["50", "+200", "50", "0", "-220"], expected: "skip", reason: "A zero extra-winnings cap removes the boost value. Both modeled outcomes are below zero after the hedge." },
  { title: "Two markets settle differently", values: ["50", "+200", "50", "25", "-220"], expected: "skip", reason: "One side includes overtime and the other is regulation only. The two prices do not cover the same set of outcomes." },
];

export default function ProfitBoost({ calculatorReceipt, onExitReceipt } = {}) {
  const { appData, syncAppData, user } = React.useContext(AppDataCtx) || {};
  const [replay, setReplay] = useState(() => {
    const receipt = normalizeProfitBoostReceipt(calculatorReceipt);
    return receipt ? { receipt, draft: profitBoostReceiptDraft(receipt.inputs), matches: profitBoostReceiptMatches(receipt) } : null;
  });
  const [mem, setMem] = useCalcMemory("profit-boost", { s: "50", o: "+200", bp: "50", mx: "250", ho: "-220" });
  const [demoMode, setDemoMode] = useState(() => new URLSearchParams(window.location.search).has("demo"));
  const [practice, setPractice] = useState({ s: "50", o: "+200", bp: "50", mx: "25", ho: "-220" });
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const { s, o, bp, mx, ho } = demoMode ? practice : replay?.draft ?? mem;
  const setField = (key, value) => {
    if (demoMode) setPractice((current) => ({ ...current, [key]: value }));
    else if (replay) setReplay((current) => ({ ...current, draft: { ...current.draft, [key]: value } }));
    else setMem(key, value);
  };
  const setS = (v) => setField("s", v);
  const setO = (v) => setField("o", v);
  const setBp = (v) => setField("bp", v);
  const setMx = (v) => setField("mx", v);
  const setHo = (v) => setField("ho", v);
  const r = useMemo(() => calcBoost(s, o, bp, mx, ho), [s, o, bp, mx, ho]);
  const error = r ? "" : modelProfitBoost({ stake: s, odds: o, boostPct: bp, maxExtra: mx, hedgeOdds: ho }).error;
  const sens = useMemo(() => sensitivityBoost(s, o, bp, mx, ho), [s, o, bp, mx, ho]);
  const [showHist, setShowHist] = useState(false);
  const [hist, setHist] = useState(() => { try { return JSON.parse(localStorage.getItem("pg_hist_profit-boost") || "[]"); } catch { return []; } });
  useEffect(() => {
    if (!r || demoMode || replay) return;
    const entry = { ts: Date.now(), s, o, bp, mx, ho, profit: r.g, hs: r.hs };
    setHist((prev) => {
      const recent = prev[0];
      if (recent && ["s", "o", "bp", "mx", "ho"].every((key) => recent[key] === entry[key])) return prev;
      const next = [entry, ...prev].slice(0, 20);
      try { localStorage.setItem("pg_hist_profit-boost", JSON.stringify(next)); } catch {}
      return next;
    });
  }, [r?.g, r?.hs, demoMode, replay]);
  const activate = useCalculatorActivation("profit-boost", r, Boolean(demoMode || replay));
  const [rCopied, setRCopied] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [fillStake, setFillStake] = useState(() => replay?.receipt.accepted.stake ?? '');
  const [fillOdds, setFillOdds] = useState(() => replay?.receipt.accepted.odds ?? '');
  const [settlement, setSettlement] = useState(() => replay?.receipt.accepted.settlement ?? 'unknown');
  const terms = { stake: s, odds: o, boostPct: bp, maxExtra: mx, hedgeOdds: ho };
  const hedge = { settlement, hedgeStake: fillStake, hedgeOdds: fillOdds };
  const fill = assessProfitBoostFill(terms, hedge);
  const openReceipt = () => { setSaveStatus(''); setReceipt(buildProfitBoostReceipt(terms, hedge)); };
  const leaveReplay = () => {
    if (onExitReceipt) { onExitReceipt(); return; }
    setReplay(null); setFillStake(''); setFillOdds(''); setSettlement('unknown');
  };
  const saveReceipt = async () => {
    if (!receipt || !syncAppData) return;
    const workflow = profitBoostReceiptWorkflow(receipt);
    if (appData?.workflowInbox?.some(({ id }) => id === workflow.id)) {
      setSaveStatus('Receipt already saved in your workspace.');
      return;
    }
    setSaveStatus('Saving receipt…');
    try {
      const saved = await syncAppData(appendWorkflow(appData, workflow), { requireCloudConfirmation: true });
      setSaveStatus(saved ? `Receipt saved ${user ? 'in your account workspace' : 'on this device'}.` : 'Save could not be confirmed. Your receipt is still open.');
    } catch { setSaveStatus('Save could not be confirmed. Your receipt is still open.'); }
  };
  const applyPractice = (index) => {
    const [stake, odds, boost, cap, hedge] = practiceCases[index].values;
    setPractice({ s: stake, o: odds, bp: boost, mx: cap, ho: hedge });
    setPracticeIndex(index); setPracticeAnswer(""); setDemoMode(true);
  };
  const copyResult = async () => {
    if (!r) return;
    const max = r.uncapped ? "Uncapped" : usd(mx);
    const text = `Profit Boost Converter — PromoGrind\nStake: ${usd(s)} | Odds: ${o} | Boost: ${bp}% | Max extra: ${max} | Hedge odds: ${ho}\nEffective boost odds: ${r.eo}\nHedge amount: ${usd(r.hs)}\nIf boosted bet wins: ${usd(r.pBW)}\nIf hedge wins: ${usd(r.pHW)}\nLower modeled outcome: ${usd(r.g)}\nModel: ${r.formula}. Assumes two exclusive outcomes and both stakes accepted at the entered prices.\n${new URL("tools/profit-boost", CANONICAL_APP_URL)}`;
    try { await navigator.clipboard.writeText(text); setRCopied("Copied"); }
    catch { setRCopied("Copy unavailable"); }
    setTimeout(() => setRCopied(false), 1500);
  };
  return (
    <div>
      <div style={S.card}>
        <Tl t="Profit Boost Converter" shareable={!demoMode} getParams={() => ({ s, o, bp, mx, ho })} />
        {replay && !demoMode && <section style={S.note(K.ac)} aria-label="Saved receipt replay">
          <p>{replay.matches ? 'This formula reproduces the saved result.' : 'The saved result differs from the current formula. Review the original receipt before relying on the recalculation.'} These prices were entered on {new Date(replay.receipt.capturedAt).toLocaleDateString()}.</p>
          <button type="button" onClick={leaveReplay}>Return to my calculator inputs</button>{' · '}<Link to="/workspace/offers">Saved offers</Link>
        </section>}
        <div style={S.row} onChangeCapture={activate}><In l="Your Stake (cash)" v={s} set={setS} pre="$" ph="50" /><In l="Original Odds" v={o} set={setO} ph="+200" /><In l="Boost Percentage" v={bp} set={setBp} ph="50" /></div>
        <div style={S.row} onChangeCapture={activate}><In l="Max Extra Winnings" v={mx} set={setMx} pre="$" ph="Blank if uncapped" /><In l="Hedge Odds (other book)" v={ho} set={setHo} ph="-220" /></div>
        <div style={{ marginBottom: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button onClick={() => { setS("50"); setO("+200"); setBp("50"); setMx("25"); setHo("-220"); }} style={{ padding: "4px 10px", background: `${K.ac}10`, border: `1px solid ${K.ac}30`, borderRadius: 4, color: K.ac, fontSize: 12, cursor: "pointer", fontFamily: font }}>★ Show Example</button>
          <button onClick={() => demoMode ? setDemoMode(false) : applyPractice(0)} style={{ padding: "4px 10px", background: demoMode ? `${K.gn}15` : `${K.gn}08`, border: `1px solid ${demoMode ? K.gn : K.gn + "30"}`, borderRadius: 4, color: K.gn, fontSize: 12, cursor: "pointer", fontFamily: font }}>{demoMode ? "Exit practice" : "Practice a decision"}</button>
          <span style={{ fontSize: 12, color: K.mt }}>$50 stake, 50% boost capped at $25, hedge at -220</span>
        </div>
        {demoMode && (
          <div style={{ ...S.note(K.ac), marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, margin: "0 0 6px" }}>{practiceCases[practiceIndex].title}</h2>
            <p>{practiceIndex === 2 ? "The boosted side includes overtime. The other side settles at the end of regulation." : "Use the shown prices and cap. Would you stop here or verify the offer terms?"}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" onClick={() => setPracticeAnswer("check")}>Verify the terms</button>
              <button type="button" onClick={() => setPracticeAnswer("skip")}>Skip this offer</button>
              <button type="button" onClick={() => applyPractice((practiceIndex + 1) % practiceCases.length)}>Next example</button>
            </div>
            {practiceAnswer && <p role="status">{practiceAnswer === practiceCases[practiceIndex].expected ? "Yes. " : "Recheck the conditions. "}{practiceCases[practiceIndex].reason}</p>}
          </div>
        )}
        {!demoMode && hist.length > 0 && <div style={{ marginBottom: 8, display: "flex", justifyContent: "flex-end" }}><button onClick={() => setShowHist((h) => !h)} style={{ padding: "3px 10px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.dm, fontSize: 12, cursor: "pointer", fontFamily: font }}>🕐 History ({hist.length})</button></div>}
        {!demoMode && showHist && hist.length > 0 && (
          <div style={{ marginBottom: 12, padding: 10, background: K.s2, borderRadius: 6, border: `1px solid ${K.bd}`, maxHeight: 180, overflowY: "auto" }}>
            <div style={{ fontSize: 12, color: K.mt, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 6 }}>Last {hist.length} Calculations</div>
            {hist.map((h, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: K.dm, padding: "3px 0", borderBottom: i < hist.length - 1 ? `1px solid ${K.bd}` : "none" }}>
                <span>${h.s} @ {h.o} +{h.bp}% boost</span>
                <span style={{ color: Number(h.profit) < 0 ? K.rd : K.tx, fontWeight: 600 }}>{usd(h.profit)}</span>
                <span style={{ color: K.mt }}>{new Date(h.ts).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
        {error && <p role="status" style={S.note(K.yl)}>{error}</p>}
        {demoMode && practiceIndex === 2 && <Nt c={K.yl}>The markets do not cover the same outcomes. A matched result cannot be modeled.</Nt>}
        {r && !(demoMode && practiceIndex === 2) && (
          <div role="status" aria-live="polite" aria-atomic="false" style={S.res(parseFloat(r.g) > 0)}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 10, marginBottom: 12 }}>
              <span style={S.big(Number(r.g) < 0 ? K.rd : K.tx)}>{usd(r.g)}</span>
              <span style={{ fontSize: 14, color: K.dm }}>lower modeled outcome</span>
              {!demoMode && <>
                <button onClick={copyResult} style={{ marginLeft: "auto", padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.dm, fontSize: 12, cursor: "pointer", fontFamily: font }}>{rCopied || "Copy result"}</button>
                <button onClick={openReceipt} style={{ padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📄 Receipt</button>
              </>}
            </div>
            <RR l="Effective boosted odds" v={`${r.eo} (${r.ed2} decimal)`} c={K.pp} b />
            <RR l="Value added by boost" v={usd(r.bv)} /><RR l="Payout if boosted bet wins" v={usd(r.tp)} />
            <RR l="Modeled hedge stake" v={usd(r.hs)} c={K.ac} b /><RR l="Total cash required" v={usd(r.cashRequired)} />
            <RR l="Net if boosted bet wins" v={usd(r.pBW)} c={Number(r.pBW) < 0 ? K.rd : K.tx} />
            <RR l="Net if hedge wins" v={usd(r.pHW)} c={Number(r.pHW) < 0 ? K.rd : K.tx} />
            <Nt c={K.yl}>Assumes two exclusive outcomes, both stakes accepted at the entered prices, and no fees or voids. The calculator rounds base and added boost winnings separately, with half-cents rounded up. Check how your operator settles the payout. {r.uncapped && "The current model assumes no cap on extra winnings."}</Nt>
            {!demoMode && <details style={{ marginBlock: 12 }}>
              <summary>Recheck an accepted or partial hedge</summary>
              <p>Use the price and stake actually accepted. Confirm whether both sides settle under the same rules.</p>
              <label htmlFor="pg-boost-settlement">Settlement coverage</label>{" "}
              <select id="pg-boost-settlement" value={settlement} onChange={(event) => setSettlement(event.target.value)}>
                <option value="unknown">Still checking</option><option value="matching">Opposite outcomes, matching rules</option><option value="different">Different settlement rules</option>
              </select>
              <div style={S.row}><In l="Accepted hedge stake" v={fillStake} set={setFillStake} pre="$" ph="0 if none" /><In l="Accepted hedge price" v={fillOdds} set={setFillOdds} ph={ho} /></div>
              {fill.error ? <p role="status">{fill.error}</p> : <div role="status">
                <RR l="Net if boosted bet wins at accepted stake" v={usd(fill.profitIfBoostedWins)} />
                <RR l="Net if hedge wins at accepted stake" v={usd(fill.profitIfHedgeWins)} />
                <RR l="Lower outcome at accepted stake" v={usd(fill.modeledMinimum)} />
              </div>}
            </details>}
            {!demoMode && <BookCTA promoType="boost" />}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <CalculatorTrustBadge calculatorKey="profit-boost" promoType="profit_boost" />
              <SensitivityChip summary={sens} />
            </div>
            {!demoMode && parseFloat(r.g) > 0 && (
              <ResultFeedbackCard calculatorKey="profit-boost" calculatorLabel="Profit Boost Converter" promoType="profit_boost" expectedProfit={r.g} />
            )}
            {!demoMode && parseFloat(r.g) > 0 && !showShareCard && (
              <button onClick={() => setShowShareCard(true)} style={{ marginTop: 8, width: "100%", padding: "7px 0", background: "transparent", border: `1px dashed ${K.gn}`, color: K.gn, borderRadius: 6, cursor: "pointer", fontSize: 14 }}>
                Share modeled result
              </button>
            )}
            {!demoMode && showShareCard && parseFloat(r.g) > 0 && (
              <ShareCard title="Profit Boost Calculator" profit={`$${r.g}`} onClose={() => setShowShareCard(false)} />
            )}
            {!demoMode && receipt && (
              <CalculatorReceipt
                calcName="Profit Boost Converter"
                inputs={[
                  { label: "Stake", value: `$${s}` },
                  { label: "Original Odds", value: o },
                  { label: "Boost %", value: `${bp}%` },
                  { label: "Max Extra Winnings", value: r.uncapped ? "Uncapped" : usd(mx) },
                  { label: "Hedge Odds", value: ho },
                  { label: "Settlement coverage", value: settlement === 'matching' ? 'Matching rules reported' : settlement === 'different' ? 'Different rules reported' : 'Unverified' },
                  ...(!fill.error ? [{ label: "Accepted hedge", value: Number(fillStake) === 0 ? 'No hedge accepted' : `${usd(fillStake)} at ${fillOdds}` }] : []),
                ]}
                outputs={[
                  { label: "Boosted Odds", value: r.eo },
                  { label: "Boost Value Added", value: `+$${r.bv}` },
                  { label: "Hedge Amount", value: `$${r.hs}` },
                  { label: "If Boosted Wins", value: usd(r.pBW) },
                  { label: "If Hedge Wins", value: usd(r.pHW) },
                  { label: "Lower modeled outcome", value: usd(r.g), highlight: true },
                  { label: "Formula", value: r.formula },
                  ...(!fill.error ? [
                    { label: "Accepted: boosted win", value: usd(fill.profitIfBoostedWins) },
                    { label: "Accepted: hedge win", value: usd(fill.profitIfHedgeWins) },
                    { label: "Accepted: lower outcome", value: usd(fill.modeledMinimum) },
                  ] : []),
                ]}
                disclaimer="Modeled cash outcomes depend on the accepted prices and stakes, eligibility, and matching settlement rules."
                onClose={() => setReceipt(null)}
                onTrack={syncAppData ? saveReceipt : undefined}
                trackLabel="Save receipt to workspace"
                trackDisabled={saveStatus === 'Saving receipt…'}
                trackStatus={saveStatus}
                onDownload={() => downloadFile(JSON.stringify(receipt, null, 2), 'promogrind-profit-boost-receipt.json', 'application/json')}
              />
            )}
          </div>
        )}
      </div>
      <Help entries={[
        ["Profit Boost", "A sportsbook promo that adds a percentage to your winnings IF your bet wins. A 50% profit boost on a bet that would win $100 now wins $150 instead. Unlike bonus bets, you're using your OWN money — the boost just sweetens the payout."],
        ["How the math works", "The boost changes the modeled payout if the bet wins. We estimate a hedge stake that balances the two outcomes using your inputs. A positive result depends on the odds, cap, eligibility, accepted stakes, and matching settlement rules."],
        ["Max Extra Winnings", "Most boosts have a cap. A '50% boost, max $250 extra' means even if your normal winnings would be $600, the boost only adds up to $250. Always enter this cap — it affects the hedge calculation."],
        ["Why recurring boosts matter", "Welcome promos are one-time, while boosts can recur. Frequency and value vary by account, book, limits, and market conditions, so track realized outcomes instead of projecting a fixed monthly return."],
        ["Step-by-Step", "1) Read the boost terms and eligibility. 2) Enter its odds, percentage, and maximum extra winnings. 3) Enter the opposing price and compare both modeled outcomes. 4) Check accepted stake limits and matching settlement rules. 5) Recheck prices before making any decision. A hedge can still produce a loss."],
      ]} />
    </div>
  );
}
