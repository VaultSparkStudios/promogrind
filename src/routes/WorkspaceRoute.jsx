import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AppFooter } from "../app/AppChrome.jsx";
import { AppDataCtx, FX } from "../contexts.jsx";
import { signOut } from "../auth.js";
import { summarizeLedgerEvidence } from "../lib/ledgerEvidence.js";
import { K, font, downloadFile } from "../lib/shared.js";
import { mergeDeviceWorkspace, previewDeviceWorkspaceImport } from "../sync.js";
import { PUBLIC_TOOLS } from "../app/appRoutes.js";
import { totalExposure } from "../lib/bankrollStress.js";
import { openTrackedBets } from '../lib/betSettlement.js';
import { normalizeProfitBoostReceipt } from '../lib/profitBoostReceipt.js';
import calculatorContract from '../../supabase/functions/calc-api/calculator-contract.json';
import "./tools.css";

const catalog = {
  "/workspace": { title: "Workspace", links: [
    ["Saved offers", "/workspace/offers", "Find reviewed terms and replay the inputs behind a saved result."],
    ["Activity", "/bet-tracker", "Check open stakes and reconcile cash returns, voids and refunds."],
    ["Cash ledger", "/ledger", "Record realized cash outcomes and export the supporting ledger."],
    ["Performance", "/edge-dashboard", "Compare expected and realized outcomes and examine sources of drift."],
    ["Decision review", "/command-deck", "Review outstanding risks and decisions supported by your own records."],
    ["Account", "/account", "Check where this workspace is stored and manage access."],
  ] },
  "/learn": { title: "Learn", links: [
    ["Start with a worked example", "/tools/profit-boost?demo=1", "See how the boost cap and both prices affect the modeled result."],
    ["Review the workflow", "/knowledge-base", "Learn how to compare terms, validate prices, and record outcomes."],
    ["Glossary", "/glossary", "Look up terms used in calculators and results."],
    ["Calculation methodology", "/methodology", "Review what the models assume about prices, stakes and settlement."],
  ] },
  "/help": { title: "Help", links: [
    ["Reset your password", "/?auth=reset", "Request a recovery email for the account you already use."],
    ["Check workspace sync", "/account", "See the difference between this device workspace and your signed-in workspace."],
    ["Understand a result", "/methodology", "Check formula assumptions and explain what surprised you."],
    ["Contact support", "/contact/", "Share the tool name and formula version. Leave out passwords, balances, or private records."],
    ["Responsible use", "/responsible-gambling/", "Find help and ways to set limits or take a break."],
  ] },
  "/methodology": { title: "Calculation methodology", links: [
    ["Profit Boost", "/tools/profit-boost", "A boost adds value to profit up to the stated cap. We compare both net outcomes at a whole-cent hedge stake. Zero means no extra winnings."],
    ["Bonus Bet", "/tools/bonus-bet", "The model treats the credited stake as nonreturnable. Check the offer terms where stake can be returned."],
    ["Expected value", "/tools/ev", "The calculation depends on the fair price you provide."],
    ["Public activity methodology", "/stats", "Read how saved work and reported settlements are counted."],
  ] },
};

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function LinkCards({ links }) {
  return <ul className="tool-directory__results">{links.map(([label, href, detail]) => <li key={href}>
    {href.endsWith("/") ? <a href={href}><strong>{label}</strong><span>{detail}</span></a>
      : <Link to={href}><strong>{label}</strong><span>{detail}</span></Link>}
  </li>)}</ul>;
}

function AccountPanel({ identityReady, workspaceReady, currency, setCurrency }) {
  const { user, appData, syncStatus, syncDiagnostics, syncAppData } = useContext(AppDataCtx);
  const [notice, setNotice] = useState(null);
  const [working, setWorking] = useState(false);
  const [review, setReview] = useState(null);
  if (!identityReady) return <p role="status">Checking your account…</p>;
  if (!user) return <><p>Sign in when you want to save your own cloud workspace. The calculators and your device workspace are available as a guest.</p><Link to="/account?auth=signin">Sign in</Link>{" · "}<Link to="/account?auth=signup">Create an account</Link></>;
  const additions = previewDeviceWorkspaceImport(appData);
  const deviceItems = Object.values(additions).reduce((total, entries) => total + entries.length, 0);
  const importConfirmed = review?.userId === user.id;
  const pending = syncDiagnostics?.hasPendingWrites;
  const importDevice = async () => {
    setWorking(true);
    try {
      if (!importConfirmed || !syncAppData) return;
      const saved = await syncAppData(mergeDeviceWorkspace(appData, review.additions), { requireCloudConfirmation: true });
      setReview(null);
      setNotice({ userId: user.id, text: saved ? "Device records merged into this account workspace." : "Cloud save could not be confirmed. Check sync before trying again." });
    } finally { setWorking(false); }
  };
  const download = () => {
    const fields = Object.entries(appData).filter(([key]) => !key.startsWith('_'));
    const file = new Blob([JSON.stringify({ product: "PromoGrind", type: "account-workspace", version: 1, exportedAt: new Date().toISOString(), workspace: Object.fromEntries(fields) }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'promogrind-workspace.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  return <>
    <p>Signed in as {user.email}</p>
    <p role="status">{!workspaceReady ? "Loading account workspace…" : pending || syncStatus === "error" ? "Cloud sync could not be confirmed. This device may have newer records." : syncStatus === "saved" ? "Cloud save confirmed." : "Account workspace is open."}</p>
    {workspaceReady && deviceItems > 0 && <section>
      <h2>Import records from this device</h2>
      <p>This device has {deviceItems} local records that can be added to your account. Existing account records and deletions are preserved.</p>
      {importConfirmed ? <>
        <p>Review the import into <strong>{user.email}</strong>.</p>
        <ul><li>{review.additions.ledger.length} ledger entries</li><li>{review.additions.bets.length} tracked bets</li><li>{review.additions.workflowInbox.length} offer records</li></ul>
        <button type="button" onClick={importDevice} disabled={working || !syncAppData || syncStatus === "loading" || syncStatus === "syncing"}>Confirm import to this account</button>{" "}
        <button type="button" onClick={() => setReview(null)}>Cancel</button>
      </> : <button type="button" onClick={() => setReview({ userId: user.id, additions })} disabled={working || !syncAppData}>Review import</button>}
    </section>}
    {notice?.userId === user.id && <p role="status">{notice.text}</p>}
    <section><h2>Preferences</h2><label>Display currency {" "}<select value={currency} onChange={(event) => setCurrency(event.target.value)}>{Object.keys(FX).map((code) => <option key={code}>{code}</option>)}</select></label></section>
    <section><h2>Workspace data</h2><p>The export contains the active workspace available on this device, including changes awaiting sync.</p><button type="button" onClick={download} disabled={!workspaceReady}>Download workspace</button></section>
    <p><Link to="/help">Account help</Link>{" · "}<a href="/data-policy/">Data handling</a>{" · "}<a href="/contact/">Request account deletion</a></p>
    <button type="button" onClick={() => signOut()}>Sign out</button>
  </>;
}

function Overview() {
  const { appData, user, syncStatus } = useContext(AppDataCtx);
  const { evidenceCount, totalProfit, malformedCount } = summarizeLedgerEvidence(appData.ledger);
  const open = (appData.workflowInbox ?? []).filter(({ status }) => !["settled", "skipped", "expired", "archived"].includes(status));
  const openBets = openTrackedBets(appData.bets);
  if (syncStatus === "loading") return <p role="status">Loading account workspace…</p>;
  return <>
    <p>{user ? "Keep offer plans, open work and realized outcomes in one workspace." : "You’re using this device workspace. Sign in when you want to work across devices."}</p>
    <dl className="workspace-summary">
      <div><dt>Realized ledger result</dt><dd>{evidenceCount ? currency.format(totalProfit) : "—"}</dd></div>
      <div><dt>Recorded ledger outcomes</dt><dd>{evidenceCount}</dd></div>
      <div><dt>Open offer records</dt><dd>{open.length}</dd></div>
      <div><dt>Open tracked stake</dt><dd>{openBets.length ? currency.format(totalExposure(openBets)) : "—"}</dd></div>
    </dl>
    {malformedCount > 0 && <p>{malformedCount} ledger entries need clarification before they count toward the total.</p>}
    {!evidenceCount && !open.length && <p>Start with an offer, then record its actual outcome when it settles.</p>}
  </>;
}

function SavedOffers({ workspaceReady }) {
  const { appData, user, syncStatus } = useContext(AppDataCtx);
  if (!workspaceReady) return <p role="status">Loading saved offers…</p>;
  const offers = (appData.workflowInbox ?? []).filter(({ source }) => source === 'offer_review' || source === 'offer_receipt');
  return <>
    <p>{user ? 'Receipts from this account workspace.' : 'Receipts saved on this device.'} Check current offer terms before using saved prices.</p>
    {syncStatus === 'error' && <p role="status">Cloud sync could not be confirmed. These records are available on this device.</p>}
    <p><Link to="/promo-intake">Review a new offer</Link>{' · '}<Link to="/tools/profit-boost">Open Profit Boost</Link></p>
    {offers.length === 0 ? <p>Save a calculator receipt or review an offer to see it here.</p> : <ul className="saved-offers">
      {offers.map((offer) => {
        const receipt = normalizeProfitBoostReceipt(offer.decisionReceipt);
        return <li key={offer.id}>
          <h2>{offer.title}</h2>
          <p>{offer.summary}</p>
          {offer.source === 'offer_review' && <>
            {offer.book && <p>Sportsbook {offer.book}</p>}
            {offer.expiresAt && <p>Reported expiration <time dateTime={offer.expiresAt}>{offer.expiresAt}</time>. Verify the operator’s time and terms.</p>}
            {offer.note && <p>{offer.note}</p>}
          </>}
          {receipt && <>
            <dl><dt>Saved model</dt><dd>{currency.format(receipt.outcomes.modeledMinimum)}</dd>
              {receipt.accepted.results && <><dt>Lower result at accepted hedge</dt><dd>{currency.format(receipt.accepted.results.modeledMinimum)}</dd></>}
              <dt>Captured</dt><dd><time dateTime={receipt.capturedAt}>{new Date(receipt.capturedAt).toLocaleDateString()}</time></dd>
            </dl>
            <Link to="/tools/profit-boost" state={{ profitBoostReceiptId: offer.id }} aria-label={`Replay inputs from ${offer.title}`}>Replay inputs</Link>
            <button type="button" onClick={() => downloadFile(JSON.stringify(receipt, null, 2), 'promogrind-profit-boost-receipt.json', 'application/json')}>Download receipt</button>
          </>}
        </li>;
      })}
    </ul>}
  </>;
}

function ResultSupport({ tool }) {
  const { hash } = useLocation();
  const heading = useRef(null);
  const draftField = useRef(null);
  const [includeExample, setIncludeExample] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  useEffect(() => {
    if (hash !== '#report-result') return;
    heading.current?.scrollIntoView({ block: 'start' });
    heading.current?.focus({ preventScroll: true });
  }, [hash]);
  const endpoint = calculatorContract.endpoints.find(({ slug }) => slug === tool?.slug);
  const example = endpoint?.examples?.[0];
  const title = tool ? `PromoGrind result review · ${tool.name}` : 'PromoGrind result review';
  const draft = [
    title,
    tool && `Calculator: /tools/${tool.slug}`,
    endpoint?.formulaVersion && `Formula: ${endpoint.formulaVersion}`,
    endpoint && `Public calculator reference: ${calculatorContract.version}`,
    '',
    'What did you expect?',
    '',
    'What happened?',
    ...(includeExample && example ? ['', `Public API example: ${endpoint.path}`, `Inputs: ${JSON.stringify(example.input)}`, `Expected: ${JSON.stringify(example.expected)}`] : []),
  ].filter((row) => typeof row === 'string').join('\n');

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus('Draft copied.');
    } catch {
      draftField.current?.focus();
      draftField.current?.select();
      setCopyStatus('Copy the selected text to keep your draft.');
    }
  }

  return <section id="report-result" className="result-support" aria-labelledby="report-result-heading">
    <h2 id="report-result-heading" tabIndex={-1} ref={heading}>{tool ? `Report a ${tool.name} result` : 'Report a calculator result'}</h2>
    <p>Open the email draft or copy it to add what you expected and a sample scenario. This template leaves out your account details and calculator entries.</p>
    {example && <label className="result-support__example">
      <input type="checkbox" checked={includeExample} onChange={(event) => { setIncludeExample(event.target.checked); setCopyStatus(''); }} />
      Include a public API example
    </label>}
    <label htmlFor="support-draft">Support draft</label>
    <textarea id="support-draft" ref={draftField} rows={includeExample ? 14 : 8} value={draft} readOnly />
    <div className="result-support__actions">
      <button type="button" onClick={copyDraft}>Copy draft</button>
      <a href={`mailto:contact@promogrind.bet?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(draft)}`}>Open email draft</a>
    </div>
    <p className="result-support__status" role="status">{copyStatus}</p>
  </section>;
}

function HelpPanel({ links }) {
  const [query, setQuery] = useState('');
  const [params] = useSearchParams();
  const tool = PUBLIC_TOOLS.find(({ slug }) => slug === params.get('tool'));
  const matches = links.filter(([title, , detail]) => `${title} ${detail}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <label htmlFor="help-query">Find help</label>
    <input type="search" id="help-query" value={query} onChange={(event) => setQuery(event.target.value)} />
    {matches.length ? <LinkCards links={matches} /> : <p role="status">No help topics match. Try calculator, recovery, or sync.</p>}
    <ResultSupport key={tool?.slug ?? 'general'} tool={tool} />
  </>;
}

export default function WorkspaceRoute({ path, identityReady, workspaceReady, darkMode, toggleTheme, currency, setCurrency }) {
  const heading = useRef(null);
  useLayoutEffect(() => {
    if (path !== '/workspace/offers') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [path]);
  const content = catalog[path];
  return <div className="tool-directory" style={{ "--page": K.bg, "--panel": K.s1, "--border": K.bd, "--text": K.tx, "--muted": K.dm, "--accent": K.gn, fontFamily: font }}>
    <nav className="tool-directory__nav" aria-label="Main navigation">
      <Link className="tool-directory__brand" to="/">PromoGrind</Link>
      <div>{[["Tools", "/tools"], ["Workspace", "/workspace"], ["Learn", "/learn"], ["Help", "/help"], ["Account", "/account"]].map(([name, href]) => <Link key={name} to={href} aria-current={href === path ? "page" : undefined}>{name}</Link>)}<button type="button" onClick={toggleTheme}>{darkMode ? "Light theme" : "Dark theme"}</button></div>
    </nav>
    <main className="tool-directory__main">
      <h1 ref={heading} tabIndex={-1} className={path === '/workspace/offers' ? 'saved-offers-heading' : undefined}>{path === '/workspace/offers' ? 'Saved offers' : content?.title ?? 'Account'}</h1>
      {path === "/workspace" && <Overview />}
      {path === '/workspace/offers' && <SavedOffers workspaceReady={workspaceReady} />}
      {path === "/account" && <AccountPanel identityReady={identityReady} workspaceReady={workspaceReady} currency={currency} setCurrency={setCurrency} />}
      {path === "/methodology" && <p>Models use the prices and assumptions you enter. Check acceptance limits, settlement rules, fees, and timing against the original offer. Record actual cash outcomes in the ledger.</p>}
      {path === "/help" ? <HelpPanel links={content.links} /> : content && <LinkCards links={content.links} />}
    </main>
    <AppFooter />
  </div>;
}
