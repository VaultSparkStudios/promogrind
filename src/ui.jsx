import React, { useEffect, useState } from "react";
import { toD, K, font, fontD, S as _S } from "./lib/shared.js";
import { CANONICAL_APP_URL, getFeatureState, getProjectAuthHref } from "./launchState.js";
import { trackFeatureGateSeen, trackFeatureGateClick } from "./launchTelemetry.js";
import { CompactCtx } from "./contexts.jsx";
import { appRouteSlug } from "./app/appRoutes.js";
import { widgetPath, widgetTools } from "./widgets/routes.js";

// Extend S with JSX meter (shared.js stays pure JS)
_S.meter = (pct, c) => (<div style={{marginTop:8}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}><span style={{fontSize:12,color:K.mt}}>QUALITY</span><span style={{fontSize:12,color:c,fontWeight:600}}>{pct>=70?"EXCELLENT":pct>=60?"GOOD":pct>=50?"FAIR":"POOR"} ({pct}%)</span></div><div style={{height:4,borderRadius:2,background:K.s3}}><div style={{height:4,borderRadius:2,background:c,width:`${Math.min(100,pct)}%`,transition:"width 0.4s"}}/></div></div>);
export const S = _S;

// ═══ UI ATOMS ═══
export const In = ({l, v, set, ph, pre, err, id: idProp}) => {
  const isOdds = l && /odds/i.test(l);
  const isNumeric = l && /amount|size|stake|bet|bankroll|balance|fee|payout|odds|%|boost/i.test(l);
  const oddsErr = isOdds && v && v.trim() && toD(v) <= 1 ? 'Invalid odds' : null;
  const displayErr = err || oddsErr;
  const inputId = idProp || (l ? `pg-in-${String(l).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` : undefined);
  const errorId = displayErr && inputId ? `${inputId}-err` : undefined;
  return (
    <div style={S.col}>
      <label htmlFor={inputId} style={S.label}>{l}</label>
      <div style={{position:"relative"}}>
        {pre && <span aria-hidden="true" style={{position:"absolute",left:8,top:"50%",transform:"translateY(-50%)",color:K.mt,fontSize:14}}>{pre}</span>}
        <input
          id={inputId}
          inputMode={isNumeric ? "decimal" : undefined}
          style={{...S.input,...(pre?{paddingLeft:22}:{}),...(displayErr?{borderColor:K.rd}:{})}}
          value={v}
          onChange={e=>set(e.target.value)}
          placeholder={ph}
          aria-invalid={displayErr ? "true" : undefined}
          aria-describedby={errorId}
        />
        {displayErr && <div id={errorId} role="alert" style={{fontSize:12,color:K.rd,marginTop:2}}>{displayErr}</div>}
      </div>
    </div>
  );
};
export const RR = ({l,v,c,b}) => (<div style={S.rr}><span style={{fontSize:14,color:K.dm}}>{l}</span><span style={{fontSize:14,fontWeight:b?700:500,color:c||K.tx}}>{v}</span></div>);
export const Tl = ({t,badge,bc,shareable,getParams}) => {
  const [copied,setCopied]=useState(false);
  const [embedCopied,setEmbedCopied]=useState(false);
  const tool = appRouteSlug(window.location.pathname);
  const copy=async()=>{
    let url = window.location.href.split('?')[0];
    if (getParams) {
      try {
        const p = new URLSearchParams(getParams());
        url = url + '?' + p.toString();
      } catch(e) {}
    }
    try { await navigator.clipboard.writeText(url); setCopied(true); }
    catch { setCopied("Copy unavailable"); }
    setTimeout(()=>setCopied(false),1500);
  };
  const copyEmbed=async()=>{
    const iframe = `<iframe src="${new URL(widgetPath(tool), CANONICAL_APP_URL).href}" title="PromoGrind calculator" width="480" height="600" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>`;
    try { await navigator.clipboard.writeText(iframe); setEmbedCopied(true); }
    catch { setEmbedCopied("Copy unavailable"); }
    setTimeout(()=>setEmbedCopied(false),1500);
  };
  return (<div style={{fontSize:18,fontWeight:600,color:K.tx,marginBottom:14,display:"flex",alignItems:"center",gap:8,fontFamily:fontD,flexWrap:"wrap"}}>
    <h1 style={{font:'inherit',lineHeight:1.3,margin:0}}>{t}</h1>
    {badge&&<span style={{...S.tag(bc||K.ac)}}>{badge}</span>}
    {shareable&&<button onClick={copy} aria-label={copied===true?"Link copied":"Copy share link"} aria-pressed={copied===true} style={{marginLeft:"auto",padding:"2px 8px",background:"transparent",border:`1px solid ${K.bd2}`,borderRadius:4,color:copied===true?K.gn:K.mt,fontSize:12,cursor:"pointer",fontFamily:font,letterSpacing:"1px",whiteSpace:"nowrap"}}>{copied===true?"✓ COPIED":copied||"⎘ SHARE"}</button>}
    {shareable && widgetTools.has(tool) && <button onClick={copyEmbed} aria-label={embedCopied===true?"Embed code copied":"Copy embed code"} aria-pressed={embedCopied===true} style={{padding:"2px 8px",background:"transparent",border:`1px solid ${K.bd2}`,borderRadius:4,color:embedCopied===true?K.gn:K.mt,fontSize:12,cursor:"pointer",fontFamily:font,letterSpacing:"1px",whiteSpace:"nowrap"}}>{embedCopied===true?"✓ Copied!":embedCopied||"<> Embed"}</button>}
  </div>);
};
export const Nt = ({children,c}) => (<div style={S.note(c)}>{children}</div>);

// ═══ STATE PRIMITIVES ═══════════════════════════════════════════════════════
// Use in place of ad-hoc <div>Loading…</div>. All three accept an optional
// `compact` prop for tight layouts and `label` to override the default copy.

export const LoadingState = ({ label = "Loading…", compact = false }) => (
  <div
    role="status"
    aria-live="polite"
    style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: compact ? "8px 10px" : "14px 16px",
      color: K.mt, fontSize: compact ? 11 : 12, fontFamily: font,
    }}
  >
    <span
      aria-hidden="true"
      style={{
        width: compact ? 10 : 12, height: compact ? 10 : 12,
        borderRadius: "50%",
        border: `2px solid ${K.bd2}`,
        borderTopColor: K.ac,
        animation: "pgSpin 0.8s linear infinite",
      }}
    />
    <span>{label}</span>
  </div>
);

export const EmptyState = ({ title, body, icon = "∅", action = null, compact = false }) => (
  <div
    role="status"
    style={{
      display: "flex", flexDirection: "column", alignItems: "center",
      gap: 6, padding: compact ? "14px" : "24px 16px",
      textAlign: "center", color: K.mt, fontFamily: font,
    }}
  >
    <span aria-hidden="true" style={{ fontSize: compact ? 20 : 28, opacity: 0.45 }}>{icon}</span>
    {title && <div style={{ fontSize: compact ? 12 : 13, fontWeight: 600, color: K.dm }}>{title}</div>}
    {body && <div style={{ fontSize: compact ? 11 : 12, maxWidth: 360, lineHeight: 1.5 }}>{body}</div>}
    {action}
  </div>
);

export const ErrorState = ({ title = "Something went wrong", body, onRetry, compact = false }) => (
  <div
    role="alert"
    style={{
      display: "flex", flexDirection: "column", gap: 6,
      padding: compact ? "10px 12px" : "14px 16px",
      border: `1px solid ${K.rd}40`, background: `${K.rd}08`,
      borderRadius: 8, color: K.rd, fontFamily: font,
    }}
  >
    <div style={{ fontSize: compact ? 12 : 13, fontWeight: 700 }}>{title}</div>
    {body && <div style={{ fontSize: compact ? 11 : 12, color: K.dm, lineHeight: 1.5 }}>{body}</div>}
    {onRetry && (
      <button
        onClick={onRetry}
        style={{
          alignSelf: "flex-start", marginTop: 4,
          padding: "6px 12px", fontSize: 12, fontWeight: 600,
          background: "transparent", border: `1px solid ${K.rd}60`,
          borderRadius: 6, color: K.rd, cursor: "pointer", fontFamily: font,
        }}
      >
        Retry
      </button>
    )}
  </div>
);

// ═══ BOOK CTA ═══
export const BookCTA = () => (
  <div style={{marginTop:14,padding:12,background:`${K.gn}06`,border:`1px solid ${K.gn}20`,borderRadius:8}}>
    <div style={{fontSize:12,color:K.mt,textTransform:"uppercase",letterSpacing:"1.5px",marginBottom:8}}>Don't have these books yet? Open accounts to use this promo:</div>
    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}></div>
  </div>
);

// ═══ FEATURE UNAVAILABLE CARD ═══
export const FeatureUnavailableCard = ({ featureKey, title, body }) => {
  const feature = getFeatureState(featureKey);
  React.useEffect(() => {
    trackFeatureGateSeen(feature.key);
  }, [feature.key]);
  return (
    <div style={{...S.card,border:`1px solid ${K.yl}40`,background:`${K.yl}08`}}>
      <Tl t={title || feature.label} badge="COMING SOON" bc={K.yl}/>
      <div style={{fontSize:14,color:K.dm,lineHeight:1.7,marginBottom:10}}>
        {body || `${feature.label} is not currently available. You can use the free calculators while this tool is being prepared.`}
      </div>
      <div style={{fontSize:12,color:K.mt,lineHeight:1.6}}>
        A free account or trial does not unlock features marked coming soon.
      </div>
      <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap",alignItems:"center"}}>
        <a
          href={getProjectAuthHref("signup")}
          onClick={() => trackFeatureGateClick(feature.key, "free-membership")}
          style={{padding:"7px 12px",background:"transparent",border:`1px solid ${K.bd2}`,borderRadius:6,color:K.dm,fontSize:12,fontWeight:700,textDecoration:"none",fontFamily:font}}
        >
          Free account
        </a>
        <a href="/bonus-bet" style={{color:K.ac,fontSize:14}}>Use a free calculator →</a>
      </div>
    </div>
  );
};

// ═══ CALC MEMORY HOOK ═══
export const useCalcMemory = (slug, defaults) => {
  const key = `pg_calc_${slug}`;
  const [vals, setVals] = useState(() => {
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
    const initial = { ...defaults, ...stored };
    try {
      const params = new URLSearchParams(window.location.search);
      for (const field of Object.keys(defaults)) {
        if (params.has(field)) initial[field] = params.get(field);
      }
    } catch {}
    return initial;
  });
  useEffect(() => {
    // Keep a shared calculation on this device if account email confirmation returns without its input query.
    const params = new URLSearchParams(window.location.search);
    if (!params.has('auth') || params.has('demo') || !Object.keys(vals).some((field) => params.has(field))) return;
    try { localStorage.setItem(key, JSON.stringify(vals)); } catch {}
  }, [key, vals]);
  const set = (k, v) => {
    setVals(prev => {
      const next = { ...prev, [k]: v };
      try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
      return next;
    });
  };
  return [vals, set];
};

// ═══ UPGRADE TRIGGER HELPERS ═══
export function shouldShowTrigger(triggerKey) {
  if (localStorage.getItem(`pg_trigger_dismissed_${triggerKey}`)) return false;
  return true;
}
export function dismissTrigger(triggerKey, setter) {
  localStorage.setItem(`pg_trigger_dismissed_${triggerKey}`, '1');
  setter(false);
}

// ═══ HELP ACCORDION ═══
export const Help = ({entries}) => {
  const compact = React.useContext(CompactCtx);
  if(compact) return null;
  return (<div style={{...S.card,background:K.s2,borderColor:K.bd,marginTop:12}}><div style={{fontSize:14,fontWeight:600,color:K.ac,marginBottom:8,textTransform:"uppercase",letterSpacing:"1.5px"}}>How This Works</div><div style={S.help}>{entries.map((e,i)=><div key={i} style={{marginBottom:10}}><span style={S.helpTerm}>{e[0]}:</span> {e[1]}</div>)}</div></div>);
};
