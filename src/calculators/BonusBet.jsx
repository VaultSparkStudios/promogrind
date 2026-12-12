import React, { useState, useEffect, useMemo, useRef, useContext } from "react";
import { calcBonus, sensitivityBonus, K, font } from "../lib/shared.js";
import { S, In, RR, Tl, Nt, Help, useCalcMemory } from "../ui.jsx";
import { CANONICAL_APP_URL, FEATURE_FLAGS } from "../launchState.js";
import { AppDataCtx } from "../contexts.jsx";
import { supabase } from "../auth.js";
import SensitivityChip from "../components/SensitivityChip.jsx";
import ResultFeedbackCard from "../components/ResultFeedbackCard.jsx";
import CalculatorTrustBadge from "../components/CalculatorTrustBadge.jsx";
import BookCTA from "../components/BookCTA.jsx";
import ShareCard from "../components/ShareCard.jsx";
import CalculatorReceipt from "../components/CalculatorReceipt.jsx";
import CalcNextStep from "../components/CalcNextStep.jsx";
import { createEntityId } from "../lib/entityId.js";
import { useCalculatorActivation } from "../lib/useCalculatorActivation.js";

function parseNL(text) {
  const dollars = text.match(/\$(\d+(?:\.\d+)?)/);
  const posOdds = text.match(/\+(\d+)/);
  const negOdds = text.match(/-(\d+)/);
  return {
    sz: dollars ? dollars[1] : null,
    bo: posOdds ? "+" + posOdds[1] : null,
    ho: negOdds ? "-" + negOdds[1] : null,
  };
}

const example = { sz: '200', bo: '+350', ho: '-400' };

export default function BonusBet() {
  const { appData: bbAppData, syncAppData: bbSyncAppData } = useContext(AppDataCtx) || {};
  const [mem, setMem] = useCalcMemory("bonus-bet", { sz: "200", bo: "+300", ho: "-350" });
  const [demoMode, setDemoMode] = useState(() => new URLSearchParams(window.location.search).has("demo"));
  const [demoValues, setDemoValues] = useState(example);
  const { sz, bo, ho } = demoMode ? demoValues : mem;
  const setField = (key, value) => demoMode ? setDemoValues((current) => ({ ...current, [key]: value })) : setMem(key, value);
  const setSz = (v) => setField("sz", v);
  const setBo = (v) => setField("bo", v);
  const setHo = (v) => setField("ho", v);
  const r = useMemo(() => calcBonus(sz, bo, ho), [sz, bo, ho]);
  const sens = useMemo(() => sensitivityBonus(parseFloat(sz), bo, ho), [sz, bo, ho]);
  const [showHist, setShowHist] = useState(false);
  const [hist, setHist] = useState(() => { try { return JSON.parse(localStorage.getItem("pg_hist_bonus-bet") || "[]"); } catch { return []; } });
  useEffect(() => {
    if (demoMode || !r || !parseFloat(r.g)) return;
    const entry = { ts: Date.now(), sz, bo, ho, profit: r.g, hs: r.hs, rate: r.r };
    setHist((prev) => {
      if (prev[0] && ['sz', 'bo', 'ho'].every((key) => prev[0][key] === entry[key])) return prev;
      const next = [entry, ...prev].slice(0, 20);
      try { localStorage.setItem("pg_hist_bonus-bet", JSON.stringify(next)); } catch {}
      return next;
    });
  }, [r, sz, bo, ho, demoMode]);
  const [nlText, setNlText] = useState("");
  const [nlPreview, setNlPreview] = useState(null);
  const activate = useCalculatorActivation("bonus-bet", r, demoMode);
  const [rCopied, setRCopied] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const fileInputRef = useRef(null);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const applyNL = () => {
    const p = parseNL(nlText);
    if (p.sz) setSz(p.sz);
    if (p.bo) setBo(p.bo);
    if (p.ho) setHo(p.ho);
    setNlPreview(p);
  };
  const applyDemo = () => { setDemoValues(example); setDemoMode(true); };
  const scanBetSlip = async (file) => {
    setScanLoading(true); setScanResult(null);
    try {
      const toBase64 = (fl) => new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result.split(",")[1]); rd.onerror = rej; rd.readAsDataURL(fl); });
      const base64 = await toBase64(file);
      const { data: { session } } = await supabase.auth.getSession();
      const { data: parsed, error } = await supabase.functions.invoke("parse-bet-slip", {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
        body: { imageBase64: base64, mimeType: file.type },
      });
      if (error) throw error;
      if (parsed) {
        if (parsed.stake) setSz(String(parsed.stake));
        if (parsed.odds) setBo(String(parsed.odds));
        if (parsed.hedgeOdds) setHo(String(parsed.hedgeOdds));
        setScanResult(parsed);
      }
    } catch (e) { console.error("[BetSlipScan]", e); setScanResult({ error: true }); }
    finally { setScanLoading(false); }
  };
  const copyResult = () => {
    if (!r) return;
    const text = `Bonus Bet Converter — PromoGrind\nBonus size: $${sz} | Bonus odds: ${bo} | Hedge odds: ${ho}\nCash hedge: $${r.hs}\nNet if bonus wins: $${r.pBW} | Net if hedge wins: $${r.pHW}\nLower modeled net: $${r.g} (${r.r}% conversion)\nAssumes the bonus stake is excluded from winnings and both positions are accepted with matching settlement rules.\n${new URL('tools/bonus-bet', CANONICAL_APP_URL)}`;
    try { navigator.clipboard.writeText(text); } catch {}
    setRCopied(true); setTimeout(() => setRCopied(false), 1500);
  };
  return (
    <div>
      <div style={S.card}>
        <Tl t="Bonus Bet Converter" shareable={!demoMode} getParams={() => ({ sz, bo, ho })} />
        {!demoMode && <div style={{ marginBottom: 12 }}>
          <label htmlFor="bonus-bet-natural-input" style={S.label}>Quick Input (natural language)</label>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <textarea id="bonus-bet-natural-input" value={nlText} onChange={(e) => { setNlText(e.target.value); setNlPreview(parseNL(e.target.value)); }} placeholder='Try: "I have a $200 bonus bet at +350, hedge at -400"' style={{ ...S.input, height: 48, resize: "none", flex: 1, lineHeight: 1.5, fontSize: 14 }} />
            <button onClick={applyNL} style={{ padding: "8px 14px", background: `${K.ac}15`, border: `1px solid ${K.ac}30`, borderRadius: 4, color: K.ac, fontSize: 12, cursor: "pointer", fontFamily: font, whiteSpace: "nowrap" }}>Parse</button>
            {FEATURE_FLAGS.aiScan ? (
              <>
                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { if (e.target.files?.[0]) scanBetSlip(e.target.files[0]); e.target.value = ""; }} />
                <button onClick={() => fileInputRef.current?.click()} disabled={scanLoading} title="Upload a bet slip screenshot — Claude AI will auto-fill the fields" style={{ padding: "8px 12px", background: scanLoading ? `${K.mt}15` : `${K.pp}15`, border: `1px solid ${scanLoading ? K.mt : K.pp}30`, borderRadius: 4, color: scanLoading ? K.mt : K.pp, fontSize: 12, cursor: scanLoading ? "not-allowed" : "pointer", fontFamily: font, whiteSpace: "nowrap" }}>{scanLoading ? "Scanning…" : "📷 Scan"}</button>
              </>
            ) : null}
          </div>
          {FEATURE_FLAGS.aiScan && <div style={{ fontSize: 12, color: K.mt, marginTop: 4 }}>Your selected image is sent to the configured AI provider for this scan; PromoGrind does not store the uploaded image.</div>}
          {scanResult && !scanResult.error && <div style={{ fontSize: 12, color: K.gn, marginTop: 4 }}>✓ Scanned: {[scanResult.book, scanResult.betType?.replace(/_/g, " "), scanResult.odds && `${scanResult.odds} odds`, scanResult.stake && `$${scanResult.stake} stake`].filter(Boolean).join(" · ")}</div>}
          {scanResult && !scanResult.error && bbSyncAppData && (
            <button
              onClick={() => {
                const newBet = { id: createEntityId("bet"), date: new Date().toISOString().split("T")[0], book: scanResult.book || "", sport: "", description: scanResult.promoName || scanResult.betType || "Scanned bet", betType: scanResult.betType || "straight", stake: parseFloat(scanResult.stake) || 0, odds: scanResult.odds || "", result: "pending", payout: 0, profit: 0, notes: "Added via AI scan", tags: ["scanned"] };
                const updatedBets = [...(bbAppData?.bets || []), newBet];
                bbSyncAppData({ ...bbAppData, bets: updatedBets });
                alert("Bet added to Tracker!");
              }}
              style={{ marginTop: 8, padding: "6px 14px", background: "#1e3a2f", border: "1px solid #4ade80", color: "#4ade80", borderRadius: 6, cursor: "pointer", fontSize: 14 }}
            >➕ Add to Tracker</button>
          )}
          {scanResult?.error && <div style={{ fontSize: 12, color: K.rd, marginTop: 4 }}>⚠ Scan failed — try entering manually or use a clearer screenshot</div>}
          {nlPreview && (nlPreview.sz || nlPreview.bo || nlPreview.ho) && <div style={{ fontSize: 12, color: K.gn, marginTop: 4 }}>Detected: {[nlPreview.sz && `$${nlPreview.sz} bonus`, nlPreview.bo && `${nlPreview.bo} odds`, nlPreview.ho && `${nlPreview.ho} hedge`].filter(Boolean).join(", ")}</div>}
        </div>}
        <div style={S.row} onChangeCapture={activate}><In l="Bonus Bet Size" v={sz} set={setSz} pre="$" ph="200" /><In l="Bonus Bet Odds" v={bo} set={setBo} ph="+300" /><In l="Hedge Odds" v={ho} set={setHo} ph="-350" /></div>
        <div style={{ marginBottom: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button onClick={() => demoMode ? setDemoMode(false) : applyDemo()} style={{ padding: "4px 10px", background: demoMode ? `${K.gn}15` : `${K.gn}08`, border: `1px solid ${demoMode ? K.gn : K.gn + "30"}`, borderRadius: 4, color: K.gn, fontSize: 12, cursor: "pointer", fontFamily: font }}>{demoMode ? 'Exit demo' : 'Try the demo'}</button>
        </div>
        {demoMode && (
          <div style={{ ...S.note(K.ac), marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, margin: '0 0 4px' }}>Bonus bet demo</h2>
            <p>Try a hypothetical bonus bet at +350 with an opposite cash hedge at −400. Change one price and compare the two outcomes before deciding whether the offer is worth verifying.</p>
          </div>
        )}
        {!r && <p role="status">Enter a positive bonus amount with up to two decimal places and valid American, decimal, or fractional prices.</p>}
        {!demoMode && hist.length > 0 && <div style={{ marginBottom: 8, display: "flex", justifyContent: "flex-end" }}><button onClick={() => setShowHist((h) => !h)} style={{ padding: "3px 10px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.dm, fontSize: 12, cursor: "pointer", fontFamily: font }}>🕐 History ({hist.length})</button></div>}
        {!demoMode && showHist && hist.length > 0 && (
          <div style={{ marginBottom: 12, padding: 10, background: K.s2, borderRadius: 6, border: `1px solid ${K.bd}`, maxHeight: 180, overflowY: "auto" }}>
            <div style={{ fontSize: 12, color: K.mt, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 6 }}>Last {hist.length} Calculations</div>
            {hist.map((h, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: K.dm, padding: "3px 0", borderBottom: i < hist.length - 1 ? `1px solid ${K.bd}` : "none" }}>
                <span>${h.sz} @ {h.bo} → {h.ho}</span>
                <span style={{ color: K.gn, fontWeight: 600 }}>+${h.profit} ({h.rate}%)</span>
                <span style={{ color: K.mt }}>{new Date(h.ts).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
        {r && (
          <div role="status" aria-live="polite" aria-atomic="false" style={S.res(parseFloat(r.g) > 0)}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 12 }}>
              <span style={S.big(parseFloat(r.g) > 0 ? K.gn : K.rd)}>${r.g}</span>
              <span style={{ fontSize: 14, color: K.dm }}>modeled profit</span>
              {!demoMode && <><button onClick={copyResult} style={{ marginLeft: "auto", padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: rCopied ? K.gn : K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📋 {rCopied ? "Copied!" : "Copy"}</button>
              <button onClick={() => setShowReceipt(true)} style={{ padding: "2px 8px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 4, color: K.mt, fontSize: 12, cursor: "pointer", fontFamily: font }}>📄 Receipt</button></>}
            </div>
            <RR l="Hedge Bet Amount (real cash)" v={`$${r.hs}`} c={K.ac} b /><RR l="If Bonus Bet Wins" v={`+$${r.pBW}`} c={K.gn} /><RR l="If Hedge Bet Wins" v={`+$${r.pHW}`} c={K.gn} /><RR l="Conversion Rate" v={`${r.r}%`} c={parseFloat(r.r) >= 70 ? K.gn : K.yl} b />
            {S.meter(parseFloat(r.r), parseFloat(r.r) >= 70 ? K.gn : parseFloat(r.r) >= 50 ? K.yl : K.rd)}
            <Nt c={K.mt}>Verify matching settlement rules and stake acceptance. This model assumes the bonus stake is excluded from winnings.</Nt>
            {!demoMode && <BookCTA promoType="bonus" />}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              {!demoMode && <CalculatorTrustBadge calculatorKey="bonus-bet" promoType="bonus_bet" />}
              <SensitivityChip summary={sens} />
            </div>
            {!demoMode && parseFloat(r.g) > 0 && (
              <ResultFeedbackCard calculatorKey="bonus-bet" calculatorLabel="Bonus Bet Converter" promoType="bonus_bet" expectedProfit={r.g} />
            )}
            {!demoMode && parseFloat(r.g) > 0 && !showShareCard && (
              <button onClick={() => setShowShareCard(true)} style={{ marginTop: 8, width: "100%", minHeight: 44, padding: "7px 0", background: "transparent", border: `1px dashed ${K.gn}`, color: K.gn, borderRadius: 6, cursor: "pointer", fontSize: 14 }}>
                Share modeled result
              </button>
            )}
            {!demoMode && showShareCard && parseFloat(r.g) > 0 && (
              <ShareCard title="Bonus Bet Converter" profit={`$${r.g}`} onClose={() => setShowShareCard(false)} />
            )}
            {!demoMode && showReceipt && (
              <CalculatorReceipt
                calcName="Bonus Bet Converter"
                inputs={[
                  { label: "Bonus Bet Size", value: `$${sz}` },
                  { label: "Bonus Bet Odds", value: bo },
                  { label: "Hedge Odds", value: ho },
                ]}
                outputs={[
                  { label: "Hedge Stake", value: `$${r.hs}` },
                  { label: "If Bonus Wins", value: `+$${r.pBW}` },
                  { label: "If Hedge Wins", value: `+$${r.pHW}` },
                  { label: "Conversion Rate", value: `${r.r}%` },
                  { label: "Lower modeled net", value: `$${r.g}`, highlight: true },
                ]}
                onClose={() => setShowReceipt(false)}
              />
            )}
          </div>
        )}
        {r && !demoMode && <CalcNextStep calcKey="bonus-bet" />}
      </div>
      <Help entries={[
        ["Bonus Bet", "A free bet credit given by a sportsbook. If it wins, you only get the PROFIT — the original bonus amount is NOT returned. For example, a $200 bonus bet at +300 odds that wins pays you $600 in profit, but the $200 credit disappears."],
        ["Underdog / Favorite", "The underdog is the team expected to lose (shown with + odds like +300). The favorite is expected to win (shown with - odds like -350). For a conversion model, enter the actual bonus price and opposite cash price; the best pair depends on both prices and the terms."],
        ["Hedge", "A second bet on the opposite outcome at a DIFFERENT sportsbook. By betting both sides, you model a return regardless of who wins."],
        ["Conversion Rate", "Modeled net return divided by bonus face value. For example, a modeled $140 return on a $200 bonus is 70%. Both prices, costs and settlement assumptions affect the result."],
        ["Which odds should I compare?", "Compare the exact bonus odds and opposite cash odds. No universal odds range produces the best conversion, and a favorable model does not establish acceptance or settlement."],
        ["Step-by-Step", "1) Verify the offer terms and eligibility. 2) Enter the bonus amount and both current prices. 3) Compare modeled outcomes and cash required. 4) Check acceptance limits and matching settlement rules. 5) Choose whether to proceed or skip. 6) Record actual accepted wagers and their settlement. Rejections, voids and price changes can cause a loss."],
      ]} />
    </div>
  );
}
