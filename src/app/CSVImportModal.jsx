import React, { useState } from "react";
import { K, S, font, fontD } from "../lib/shared.js";
import { parseBetCsvRows } from "../lib/workspaceCsv.js";

export function CSVImportModal({ onImport, onClose }) {
  const [raw, setRaw] = useState("");
  const [parsedRows, setParsedRows] = useState([]);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const preview = parsedRows.slice(0, 5);
  const rowCount = parsedRows.length;

  const parse = () => {
    try {
      setParsedRows(parseBetCsvRows(raw));
      setError(null);
    } catch (err) {
      setParsedRows([]);
      setError(`Parse error: ${err.message}`);
    }
  };

  const confirm = async () => {
    if (saving || !rowCount) return;
    setSaving(true);
    try {
      await onImport(parsedRows);
      onClose();
    } catch (err) {
      setError(`Import failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-backdrop-dismiss onClick={(event) => { if (!saving && event.target === event.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: K.s1, border: `1px solid ${K.bd2}`, borderRadius: 12, padding: 24, width: "100%", maxWidth: 560, maxHeight: "80vh", overflow: "auto", boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: K.tx, marginBottom: 4, fontFamily: fontD }}>Import Bets from CSV</div>
        <div style={{ fontSize: 12, color: K.dm, marginBottom: 16 }}>Paste a sportsbook or PromoGrind tracker CSV.</div>
        <textarea aria-label="CSV contents" value={raw} disabled={saving} onChange={(event) => { setRaw(event.target.value); setParsedRows([]); setError(null); }} placeholder={"date,book,odds,stake,status\n2026-03-01,DraftKings,+150,50,won"} style={{ ...S.input, height: 120, resize: "vertical", marginBottom: 8, fontFamily: "monospace", fontSize: 12 }} />
        {error && <div role="alert" style={{ fontSize: 12, color: K.rd, marginBottom: 8 }}>{error}</div>}
        {preview.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: K.mt, marginBottom: 6, textTransform: "uppercase", letterSpacing: "1.5px" }}>Preview ({preview.length} of {rowCount} rows)</div>
            {preview.map((row, index) => (
              <div key={index} style={{ fontSize: 12, color: K.dm, padding: "4px 0", borderBottom: `1px solid ${K.bd}` }}>{row.date} - {row.book} - {row.odds} - ${row.stake} - <span style={{ color: row.status === "won" ? K.gn : row.status === "lost" ? K.rd : K.yl }}>{row.status}</span></div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button disabled={saving} onClick={parse} style={{ flex: 1, padding: "9px", background: K.ac, border: "none", borderRadius: 6, color: K.ink, fontWeight: 700, cursor: "pointer", fontFamily: font }}>Parse CSV</button>
          {rowCount > 0 && <button disabled={saving} onClick={confirm} style={{ flex: 1, padding: "9px", background: K.gn, border: "none", borderRadius: 6, color: K.ink, fontWeight: 700, cursor: "pointer", fontFamily: font }}>{saving ? "Importing…" : `Import ${rowCount} ${rowCount === 1 ? "Bet" : "Bets"}`}</button>}
          <button disabled={saving} onClick={onClose} style={{ padding: "9px 16px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 6, color: K.mt, cursor: "pointer", fontFamily: font }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
