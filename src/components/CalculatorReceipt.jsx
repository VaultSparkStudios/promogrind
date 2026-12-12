import React, { useId, useRef, useState } from "react";
import { createPortal } from 'react-dom';
import { CANONICAL_APP_URL } from "../launchState.js";
import { K } from '../lib/shared.js';
import { useFocusTrap } from '../lib/focus-trap.js';

const RECEIPT_STYLE = `
  @media print {
    body > *:not(#pg-receipt-root) { display: none !important; }
    #pg-receipt-root { display: block !important; }
    #pg-receipt-root * { color: #1a1a1a !important; }
    @page { margin: 0.5in; size: 3.5in auto; }
  }
  #pg-receipt-root {
    font-family: 'JetBrains Mono', 'Courier New', monospace;
    font-size: 11px;
    color: #1a1a1a;
    max-width: 320px;
    margin: 0 auto;
  }
`;

export default function CalculatorReceipt({ calcName, inputs = [], outputs = [], disclaimer, onClose, onTrack, trackLabel = 'Track this play', trackDisabled = false, trackStatus, onDownload }) {
  const ref = useRef(null);
  const modal = useRef(null);
  const titleId = useId();
  const [copyStatus, setCopyStatus] = useState('');
  const [ts] = useState(() => new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }));
  useFocusTrap(true, modal);

  const handlePrint = () => {
    const style = document.createElement("style");
    style.textContent = RECEIPT_STYLE;
    document.head.appendChild(style);
    const root = document.createElement("div");
    root.id = "pg-receipt-root";
    root.append(...Array.from(ref.current.childNodes, (node) => node.cloneNode(true)));
    document.body.appendChild(root);
    try { window.print(); }
    finally { style.remove(); root.remove(); }
  };

  const handleCopy = async () => {
    const lines = [
      `── ${calcName} Receipt ──`,
      `${ts}`,
      "",
      "INPUTS",
      ...inputs.map(({ label, value }) => `  ${label.padEnd(20)} ${value}`),
      "",
      "RESULTS",
      ...outputs.map(({ label, value, highlight }) => `  ${(highlight ? "▶ " : "  ") + label.padEnd(18)} ${value}`),
      "",
      disclaimer || "Results are estimates. Verify odds before placing bets.",
      `promogrind.bet — free calculator suite`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopyStatus('Receipt copied.');
    } catch { setCopyStatus('Copy unavailable. You can print or save the receipt instead.'); }
  };

  return createPortal(
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 9999,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
    }}
      data-backdrop-dismiss
      onClick={onClose}
    >
      <div
        ref={modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose?.(); } }}
        data-click-shield
        onClick={(e) => e.stopPropagation()}
        style={{
          background: K.s1, border: `1px solid ${K.bd2}`, borderRadius: 12, maxWidth: 440, width: "100%",
          maxHeight: '90dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden', color: K.tx, position: "relative",
        }}
      >
        <button
          type="button" onClick={onClose} aria-label="Close calculator receipt"
          style={{ position: 'absolute', top: 5, right: 9, zIndex: 1, minWidth: 44, background: K.s1, border: `1px solid ${K.bd2}`, borderRadius: 6, cursor: 'pointer', fontSize: 22, color: K.tx }}
        >×</button>

        <div ref={ref} style={{ minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: 20 }}>
          {/* Receipt header */}
          <div style={{ textAlign: "center", borderBottom: "1px dashed #ccc", paddingBottom: 10, marginBottom: 10 }}>
            <div style={{ fontSize: 12, letterSpacing: "2px", textTransform: "uppercase", color: K.dm, marginBottom: 2 }}>PromoGrind Calculator</div>
            <h2 id={titleId} style={{ fontSize: 16, fontWeight: 700, margin: '4px 18px' }}>{calcName} receipt</h2>
            <div style={{ fontSize: 12, color: K.dm, marginTop: 2 }}>{ts}</div>
          </div>

          {/* Inputs */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 12, letterSpacing: "1.5px", textTransform: "uppercase", color: K.dm, marginBottom: 6 }}>Inputs</div>
            {inputs.map(({ label, value }, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: K.dm }}>{label}</span>
                <span style={{ fontWeight: 600, textAlign: 'right', overflowWrap: 'anywhere' }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Outputs */}
          <div style={{ borderTop: "1px dashed #ccc", paddingTop: 10, marginBottom: 10 }}>
            <div style={{ fontSize: 12, letterSpacing: "1.5px", textTransform: "uppercase", color: K.dm, marginBottom: 6 }}>Results</div>
            {outputs.map(({ label, value, highlight }, i) => (
              <div key={i} style={{
                display: "flex", justifyContent: "space-between", gap: 12, fontSize: highlight ? 15 : 13,
                fontWeight: highlight ? 800 : 400, color: K.tx, marginBottom: highlight ? 6 : 4,
              }}>
                <span>{label}</span>
                <span style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Disclaimer */}
          <div style={{ borderTop: `1px dashed ${K.bd2}`, paddingTop: 8, fontSize: 13, color: K.dm, lineHeight: 1.5 }}>
            {disclaimer || "Verify the prices, costs, and settlement terms before using the modeled result."}
            <br />
            {CANONICAL_APP_URL.replace(/^https?:\/\//, "")} — free sportsbook promo tools
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', flexShrink: 0, gap: 8, padding: '12px 16px', flexWrap: 'wrap', borderTop: `1px solid ${K.bd2}` }}>
          {typeof onTrack === "function" && (
            <button type="button" disabled={trackDisabled}
              data-testid="receipt-track-play"
              onClick={onTrack}
              style={{ flex: '1 1 9rem', padding: '8px 6px', background: K.gn, border: 'none', borderRadius: 6, color: K.ink, fontWeight: 700, cursor: 'pointer' }}
            >{trackLabel}</button>
          )}
          <button
            type="button" onClick={handleCopy}
            style={{ flex: '1 1 8.5rem', padding: '8px 6px', background: K.s2, border: `1px solid ${K.bd2}`, borderRadius: 6, color: K.tx, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            Copy receipt
          </button>
          <button
            type="button" onClick={handlePrint}
            style={{ flex: '1 1 8.5rem', padding: '8px 6px', background: K.s2, border: `1px solid ${K.bd2}`, borderRadius: 6, color: K.tx, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            Print / Save PDF
          </button>
          {onDownload && <button type="button" onClick={onDownload} style={{ flex: '1 1 8.5rem', padding: '8px 6px', background: K.s2, border: `1px solid ${K.bd2}`, borderRadius: 6, color: K.tx, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Download receipt file</button>}
          {(trackStatus || copyStatus) && <p role="status" style={{ flex: '1 0 100%', margin: 0, fontSize: 13 }}>{trackStatus || copyStatus}</p>}
        </div>
      </div>
    </div>, document.body
  );
}
