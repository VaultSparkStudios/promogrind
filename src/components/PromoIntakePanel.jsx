import React, { useContext, useMemo, useState } from "react";
import { K, font, fontD } from "../lib/shared.js";
import { parsePromoText, reviewBoostTerms } from "../intake/parse.js";
import { appendWorkflow } from "../workflows/store.js";
import { AppDataCtx } from "../contexts.jsx";
import { createImportEntityId } from "../lib/entityId.js";
import { cashCents, decimalInput } from '../../supabase/functions/_shared/calculator-inputs.mjs';

/**
 * Paste-and-normalize UI for the Promo Intake Pipeline.
 *
 * User drops freeform promo text (e.g. copied from a sportsbook banner or
 * email) → we parse it into a normalized PromoCard showing the detected
 * book, promo type, headline bonus, and a one-click link to the right
 * calculator. No AI calls, no network: pure client-side regex.
 *
 * Props:
 *   onOpenCalculator(slug) — optional navigation hook; receives calculator
 *                            slug on "Open calculator →" click.
 *   initialText            — seed text (used by the extension capture hook).
 */
export default function PromoIntakePanel({ onOpenCalculator, initialText = "" }) {
  const [text, setText] = useState(initialText);
  const [saveStatus, setSaveStatus] = useState("");
  const [edits, setEdits] = useState({});
  const [uncapped, setUncapped] = useState(false);
  const { appData, syncAppData, user } = useContext(AppDataCtx) || {};
  const card = useMemo(() => (text.trim().length >= 6 ? parsePromoText(text) : null), [text]);
  const boostTerms = useMemo(() => card?.calculator === "profit-boost" ? reviewBoostTerms(text) : [], [card?.calculator, text]);
  const detectedBoost = boostTerms.length ? boostTerms.find(({ key }) => key === 'boost').value : card?.boostPct;
  const parsedExpiry = new Date(card?.expiry ?? '');
  const expiry = Number.isFinite(parsedExpiry.getTime()) && parsedExpiry.toISOString().slice(0, 10) === card?.expiry ? card.expiry : null;
  const preparedTerms = boostTerms.map((term) => {
    const edited = Object.hasOwn(edits, term.key);
    const value = edited ? edits[term.key].trim() : term.inputValue;
    const valid = term.key === 'boost' ? Number.isFinite(decimalInput(value)) : cashCents(value) !== null;
    return { ...term, edited, value, valid };
  });
  const openCalculator = () => {
    const query = new URLSearchParams();
    if (boostTerms.length) {
      for (const key of ["s", "o", "bp", "mx", "ho"]) query.set(key, "");
      const boost = preparedTerms.find(({ key }) => key === "boost");
      const extra = preparedTerms.find(({ key }) => key === "extra");
      if (boost.valid) query.set("bp", boost.value);
      query.set("mx", uncapped ? '' : extra.valid ? extra.value : 'Confirm cap');
    }
    onOpenCalculator?.(card.calculator, query);
  };
  const saveTerms = async () => {
    if (!syncAppData || !boostTerms.length) return;
    const selected = preparedTerms.filter(({ key, valid }) => valid && !(key === 'extra' && uncapped));
    const terms = selected.map(({ label, value }) => `${label} ${value}`);
    if (uncapped) terms.push('No cap reported');
    const summary = terms.length ? terms.join(' · ') : 'Offer terms still need verification.';
    const evidence = selected.map(({ label, edited, evidence, value }) => edited ? `${label} entered by you (${value})` : evidence[0]).filter(Boolean);
    if (uncapped) evidence.push('Uncapped selected by you.');
    const id = createImportEntityId('workflow', 'offer-review', { summary, evidence, book: card.book, expiry });
    const existing = appData?.workflowInbox?.some((workflow) => workflow.id === id);
    if (existing) { setSaveStatus("This terms review is already in the workspace."); return; }
    setSaveStatus("Saving offer review…");
    try {
      const saved = await syncAppData(appendWorkflow(appData, {
        id, calculatorSlug: 'profit-boost', calculatorKey: 'profit-boost', title: 'Profit Boost terms review', summary,
        promoType: 'profit_boost', book: card.book ?? '', expiresAt: expiry, status: 'queued', source: 'offer_review', nextStep: 'Verify the offer and comparable settlement before calculating.',
        assumptions: terms, note: evidence.join(' · '), missingInputs: preparedTerms.filter(({ key, valid }) => !valid && !(key === 'extra' && uncapped)).map(({ label }) => label),
      }));
      setSaveStatus(saved ? `Terms review saved ${user ? 'in your account workspace' : 'on this device'}.` : 'Save could not be confirmed. Check your workspace sync status.');
    } catch { setSaveStatus('Save could not be confirmed. Your review is still open.'); }
  };

  const tone =
    card?.confidence === "high"
      ? K.gn
      : card?.confidence === "medium"
      ? K.ac
      : card?.confidence === "low"
      ? K.yl
      : K.mt;

  return (
    <div
      style={{
        padding: 16,
        background: K.s1,
        border: `1px solid ${K.bd}`,
        borderRadius: 12,
        fontFamily: font,
        color: K.tx,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 10 }}>
        <div style={{ fontSize: 16, fontWeight: 700, fontFamily: fontD, letterSpacing: "-0.3px" }}>
          Promo intake
        </div>
        <div style={{ fontSize: 12, color: K.mt }}>
          Paste a promo → we detect the book, promo type, and open the right calculator.
        </div>
      </div>

      <label htmlFor="promo-intake-text" style={{ display: "block", fontSize: 12, color: K.mt, marginBottom: 4 }}>
        Paste promo text
      </label>
      <textarea
        id="promo-intake-text"
        value={text}
        onChange={(event) => { setText(event.target.value); setEdits({}); setUncapped(false); setSaveStatus(''); }}
        rows={4}
        maxLength={4000}
        placeholder="Example: 50% Profit Boost. Maximum eligible stake $50. Maximum extra winnings $25."
        style={{
          width: "100%",
          padding: 12,
          borderRadius: 10,
          border: `1px solid ${K.bd}`,
          background: K.s2,
          color: K.tx,
          fontFamily: font,
          fontSize: 14,
          boxSizing: "border-box",
          resize: "vertical",
        }}
      />

      {!card ? (
        <div style={{ marginTop: 10, fontSize: 12, color: K.mt, lineHeight: 1.6 }}>
          Waiting for at least 6 characters of promo text…
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          style={{
            marginTop: 12,
            padding: 12,
            borderRadius: 10,
            border: `1px solid ${tone}40`,
            background: `${tone}0d`,
            color: K.tx,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 8, '--intake-accent': K.ac }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: "1.2px",
                textTransform: "uppercase",
                color: tone,
              }}
            >
              {card.confidence} confidence
            </span>
            {card.book && (
              <span style={tagStyle}>{card.book}</span>
            )}
            {card.promoType !== "other" && (
              <span style={tagStyle}>{card.promoType.replace(/_/g, " ")}</span>
            )}
            {card.bonusAmount != null && (
              <span style={tagStyle}>${card.bonusAmount}</span>
            )}
            {detectedBoost != null && (
              <span style={tagStyle}>{detectedBoost}% boost detected</span>
            )}
            {card.minOdds && (
              <span style={tagStyle}>min odds {card.minOdds}</span>
            )}
            {expiry && (
              <span style={tagStyle}>reported expiration {expiry}</span>
            )}
          </div>

          {boostTerms.length > 0 && <section>
            <h2 style={{ fontSize: 16 }}>Verify the offer terms</h2>
            <dl style={{ fontSize: 14, lineHeight: 1.55 }}>
              {preparedTerms.map(({ key, label, state, evidence, value, valid, edited }) => <div key={key}>
                <dt><label htmlFor={`intake-term-${key}`} style={{ fontWeight: 700 }}>{label}</label></dt>
                <dd style={{ margin: '0 0 10px' }}>
                  <input id={`intake-term-${key}`} inputMode="decimal" disabled={key === 'extra' && uncapped}
                    style={{ width: '100%', maxWidth: '15rem', minHeight: 44, padding: 8, color: K.tx, background: K.s2, border: `1px solid ${K.bd2}`, borderRadius: 6 }}
                    value={value} onChange={(event) => { setEdits((prior) => ({ ...prior, [key]: event.target.value })); setSaveStatus(''); }} />
                  <div>{state === 'conflict' ? 'Conflicting terms. Check the original offer.' : edited && !valid ? 'Enter a valid amount.' : state === 'check' ? 'Check the original offer.' : 'Found in the pasted text.'}</div>
                  {evidence.map((excerpt, index) => <div key={index}><q>{excerpt}</q></div>)}
                  {edited && valid && <div>Using your correction.</div>}
                </dd>
              </div>)}
            </dl>
            <label><input type="checkbox" checked={uncapped} onChange={(event) => { setUncapped(event.target.checked); setSaveStatus(''); }} /> The offer explicitly has no cap on extra winnings</label>
            <p>Maximum eligible stake and maximum extra winnings are different limits. Enter the two live prices and check settlement rules before comparing outcomes.</p>
            {syncAppData && <button type="button" onClick={saveTerms} disabled={saveStatus === "Saving offer review…"}
              style={{ ...offerButtonStyle, color: K.tx, background: K.s2, border: `1px solid ${K.bd2}`, marginBottom: 8 }}>
              Save terms review
            </button>}
            {saveStatus && <p role="status">{saveStatus}</p>}
          </section>}
          {card.calculator ? (
            <button
              type="button"
              onClick={openCalculator}
              style={{ ...offerButtonStyle, background: K.gn, color: K.s1, border: "1px solid transparent" }}
            >
              Open {card.calculator.replace(/-/g, " ")} calculator →
            </button>
          ) : (
            <div style={{ fontSize: 12, color: K.mt }}>
              Couldn't match this to a specific calculator. Try adding the promo type (e.g. "bonus bet", "profit boost").
            </div>
          )}

          {!boostTerms.length && card.matches.length > 0 && (
            <div style={{ marginTop: 8, fontSize: 12, color: K.mt, lineHeight: 1.6 }}>
              Signals: {card.matches.join(" · ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const offerButtonStyle = {
  minHeight: 44,
  padding: "8px 12px",
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: font,
};

const tagStyle = {
  display: "inline-flex",
  alignItems: "center",
  padding: "3px 8px",
  borderRadius: 999,
  background: "rgba(96,165,250,0.12)",
  color: 'var(--intake-accent)',
  fontSize: 12,
  letterSpacing: "0.6px",
  textTransform: "uppercase",
  fontWeight: 700,
};
