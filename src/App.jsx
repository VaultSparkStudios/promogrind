import React, { useState, useMemo, useEffect, useLayoutEffect, useRef, Suspense } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { startCheckout, startTrial } from "./auth.js";
import { loadData, saveData, readSyncDiagnostics, triggerQueueFlush } from "./sync.js";
import { toD, toA, toP, toF, f, calcROI, bestOdds, calcBonus, calcFirst, calcBoost, calcArb2, calcArb3, calcNV, calcNV3, calcEV, calcPH, calcMid, calcRO, calcDeposit, calcKelly, calcInsurance, calcTeaser, calcRR, calcParlay, calcSGP, calcHold, sensitivityBonus, sensitivityBoost, sensitivityFirst, KD, KL, K, font, fontD } from "./lib/shared.js";
import SensitivityChip from "./components/SensitivityChip.jsx";
const StatsRoute = React.lazy(() => import('./routes/StatsRoute.jsx'));
import { usePromoAppShell } from "./app/usePromoAppShell.js";
import { AppFooter, MembershipBanner, TrustStrip } from "./app/AppChrome.jsx";
import { CalcSearch, MobileBottomNav } from "./app/AppNavigation.jsx";
import { CSVImportModal } from "./app/CSVImportModal.jsx";
import { CheckoutListener } from "./app/AppNotifications.jsx";
import { AppCalculatorRouter } from "./app/AppCalculatorRouter.jsx";
import { AppProviders, FeatureFlagProviders } from "./app/AppProviders.jsx";
import { appRoutePath, appRouteSlug, buildAppTabs, buildSlugMap, DEFAULT_SLUG, getAllCalcs, getCalcGroupIndex, isPublicTool, SUBCATS } from "./app/appRoutes.js";
import { APP_CHROME_COPY, BET_TRACKER_UI, PUSH_UI } from "./app/appText.js";
import { parseBetSlip } from "./app/parseBetSlip.js";
import { StarterPackModal, OnboardingChecklist, MemberWelcomeCard } from "./app/AppSubcomponents.jsx";
import OnboardingWizard, { ONBOARDING_KEY } from "./app/OnboardingWizard.jsx";
import { usePromoAuthSession } from "./app/usePromoAuthSession.js";
import { FEATURE_FLAGS, getProjectAuthHref, getProjectAuthMode } from "./launchState.js";
import { trackFeatureEnabledUse, trackFeatureGateClick, trackFeatureGateSeen, trackLaunchEvent } from "./launchTelemetry.js";
import { trackEvent, trackPage } from "./analytics.js";
import { ToastCtx, useToast, AppDataCtx, FX, CurrencyCtx } from "./contexts.jsx";
import { S, In, RR, Tl, Nt, FeatureUnavailableCard, useCalcMemory, shouldShowTrigger, dismissTrigger, Help, LoadingState } from "./ui.jsx";
import ResultFeedbackCard from "./components/ResultFeedbackCard.jsx";
import CalculatorTrustBadge from "./components/CalculatorTrustBadge.jsx";
import {
  AboutRoute, AIActionPlan, Arb2Way, Arb3Way, BetSizingAdvisor, BonusBet, CommandDeck, CommunityPromoBoard,
  CompetitorComparison, DailyBriefPage, DailyDashboard, DepositMatch, FeatureFlagAdmin, FirstBet,
  GetStartedRoute, HoldCalc, InsurancePromo, KellyCriterion, LandingRoute, Ledger, LineShop,
  LiveScanner, NoVig, NoVig3Way, ParlayBuilder, ParlayHedge, PlusEV, PricingPage, ProfitBoost,
  PromoAdvisorPanel, PromoCalendar, PromoChat, PromoIntakeRoute, ReferralHub, RoundRobinCalc,
  SGPEstimator, SmartPromoRecommender, StackBuilder, TaxesEstimatorWrapper, TeamAccounts, TeaserCalc, TrackInsights, Tracker, WhatsNewRoute,
  AuthDialog, UserMenu, Glossary, KB, ProfitCertificate, Leaderboard, BetTracker, PromoFinder,
  MiddleBet, OddsConvert, RolloverCalc, IncomeEstimator, FreeBetArbTracker, PromoJournal, OddsComparisonTable, PromoStacking,
  DepositOptimizer, GutCheck, HedgeValidator, PromoArbFinder, PromoGuarantee,
} from "./app/appLazyComponents.js";
import AgeGate, { isAgeVerified } from "./components/AgeGate.jsx";
import BookCTA from "./components/BookCTA.jsx";
import DailyStreak from "./components/DailyStreak.jsx";
import ShareCard from "./components/ShareCard.jsx";
import { getQuickCalcFallbackSlug } from "./workflows/actionGraph.js";
import { StateLegalAlert } from "./lib/stateLegal.jsx";
import "./routes/tools.css";
import { widgetPath, widgetTools } from "./widgets/routes.js";
import { browserBackend, isHostedStaging } from './lib/runtimeBackend.js';
const ToolsRoute = React.lazy(() => import('./routes/ToolsRoute.jsx'));
const WorkspaceRoute = React.lazy(() => import('./routes/WorkspaceRoute.jsx'));
const PromoBoard = CommunityPromoBoard;
const useCurrency = () => React.useContext(CurrencyCtx);
const EmailCapture = () => null;
const TABS = buildAppTabs({
  DailyDashboard, PromoIntakeRoute, DailyBriefPage, GetStartedRoute, WhatsNewRoute, PricingPage, AboutRoute,
  BonusBet, ProfitBoost, FirstBet, DepositMatch, InsurancePromo,
  NoVig, NoVig3Way, PlusEV, KellyCriterion, Arb2Way, Arb3Way, ParlayHedge, MiddleBet, OddsConvert,
  LineShop, RolloverCalc, TeaserCalc, RoundRobinCalc, ParlayBuilder, SGPEstimator, HoldCalc, BetSizingAdvisor,
  IncomeEstimator, DepositOptimizer, HedgeValidator, PromoGuarantee, GutCheck, PromoStacking, TaxesEstimatorWrapper,
  TrackInsights, Tracker, BetTracker, Ledger, Leaderboard, FreeBetArbTracker, PromoJournal, OddsComparisonTable,
  ProfitCertificate, LiveScanner, AIActionPlan, StackBuilder, KB, PromoFinder, PromoCalendar, PromoBoard,
  Glossary, ReferralHub, TeamAccounts, CompetitorComparison, PromoArbFinder, CommandDeck,
});
const slugMap = buildSlugMap(TABS);
export default function App() {
  const [ageVerified, setAgeVerified] = useState(() => isAgeVerified());
  const [showPromoAdvisor, setShowPromoAdvisor] = useState(false);
  const { authReady, identityReady, user, proStatus } = usePromoAuthSession();
  const {
    darkMode,
    toggleTheme,
    compactMode,
    toggleCompact,
    appData,
    syncAppData,
    workspaceReady,
    syncStatus,
    syncDiagnostics,
    winW,
    viewport,
    isMobile,
    isTablet,
    isDesktop,
    currency,
    setCurrency,
    currencyCtxVal,
    isOnline,
    showCalcSearch,
    setShowCalcSearch,
    showOnboarding,
    dismissOnboarding,
  } = usePromoAppShell({ onboardingKey: ONBOARDING_KEY, workspaceOwner: identityReady ? user?.id ?? null : undefined });
  const shellMaxWidth = viewport.contentMaxWidth;
  const shellPadding = viewport.shellPadding;
  const contentPadding = viewport.contentPadding;
  const headerRef = useRef(null);
  const [stickyTop, setStickyTop] = useState(0);
  const [calcSubcat, setCalcSubcat] = useState("All");
  const [calcFavorites, setCalcFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem("pg_calc_favorites")) || []; } catch { return []; }
  });
  const [compareMode, setCompareMode] = useState(false);
  const [compareSlug, setCompareSlug] = useState("");
  useEffect(() => {
    try {
      if(!sessionStorage.getItem('pg_session_start')) {
        sessionStorage.setItem('pg_session_start', String(Date.now()));
      }
    } catch(e) {}
  }, []);
  useEffect(() => {
    try {
      if(!sessionStorage.getItem('pg_session_ledger_count')) {
        sessionStorage.setItem('pg_session_ledger_count', String((appData.ledger||[]).length));
      }
    } catch(e) {}
  }, [appData]);
  const prevSlugRef = useRef(null);
  const tabMemory = useRef({});
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname, search, hash } = location;
  const hasRecoveryHash = new URLSearchParams(hash.slice(1)).get("type") === "recovery";
  const authModalMode = hasRecoveryHash ? "update-password" : getProjectAuthMode(search);
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;
    const measure = () => setStickyTop(header.getBoundingClientRect().height);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, [pathname, search, isMobile, isTablet]);
  const visitedSlugsRef = useRef(new Set());
  const [showSessionModal, setShowSessionModal] = useState(false);
  useEffect(()=>{
    const handler = e => {
      if(e.key==='?' && e.target.tagName!=='INPUT' && e.target.tagName!=='TEXTAREA' && e.target.tagName!=='SELECT') {
        e.preventDefault();
        setShowCalcSearch(s=>!s);
      }
      if((e.ctrlKey||e.metaKey) && e.key==='k') {
        e.preventDefault();
        setShowCalcSearch(s=>!s);
      }
    };
    window.addEventListener('keydown',handler);
    return ()=>window.removeEventListener('keydown',handler);
  },[]);
  const setAuthQueryMode = (mode) => {
    const params = new URLSearchParams(search);
    if (mode) params.set('auth', mode);
    else params.delete('auth');
    const nextSearch = params.toString();
    navigate({ pathname, search: nextSearch ? `?${nextSearch}` : '', hash: hasRecoveryHash ? '' : hash }, { replace: true });
  };
  const authHref = (mode) => getProjectAuthHref(mode, window.location.href);
  const closeAuthDialog = () => setAuthQueryMode(null);
  const slug = appRouteSlug(pathname);
  const publicTool = isPublicTool(slug);
  const requestedReceiptId = slug === 'profit-boost' && typeof location.state?.profitBoostReceiptId === 'string'
    ? location.state.profitBoostReceiptId : null;
  const savedReceipt = requestedReceiptId && workspaceReady
    ? (appData.workflowInbox ?? []).find(({ id, source }) => id === requestedReceiptId && source === 'offer_receipt') : null;
  const calculatorRegion = useRef(null);
  useLayoutEffect(() => {
    if (!publicTool || !ageVerified || authModalMode) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    calculatorRegion.current?.focus({ preventScroll: true });
  }, [pathname, publicTool, ageVerified, authModalMode, requestedReceiptId]);
  const entry = slug === null ? undefined : slugMap[slug];
  const { gi, ti } = entry || slugMap[DEFAULT_SLUG];
  const item = TABS[gi]?.items?.[ti];
  const goTo = (newGi, newTi) => {
    const resolvedTi = newTi !== undefined ? newTi : (tabMemory.current[newGi] ?? 0);
    tabMemory.current[newGi] = resolvedTi;
    navigate(appRoutePath(TABS[newGi].items[resolvedTi].slug));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  useEffect(() => { window.VaultSDK?.applyGates(); }, [slug, proStatus]);
  useEffect(() => {
    if (!authReady || !entry || slug === prevSlugRef.current) return;
    prevSlugRef.current = slug;
    visitedSlugsRef.current.add(slug);
    trackPage(slug);
    try {
      const log = JSON.parse(localStorage.getItem('pg_usage_log')||'{}');
      if (publicTool) {
        log[slug] = (log[slug] || 0) + 1;
        localStorage.setItem('pg_usage_log', JSON.stringify(log));
      }
    } catch(e) {}
    if (publicTool) trackEvent('calculator_viewed', { slug });
  }, [slug, authReady, gi]);
  useEffect(() => {
    const findAndOpen = (targetSlug) => {
      if (!targetSlug) return false;
      for (let groupIndex = 0; groupIndex < TABS.length; groupIndex += 1) {
        const itemIndex = TABS[groupIndex].items.findIndex((item) => item.slug === targetSlug);
        if (itemIndex >= 0) {
          goTo(groupIndex, itemIndex);
          return true;
        }
      }
      return false;
    };
    const handler = (event) => {
      const detail = event?.detail || {};
      if (findAndOpen(detail.calculatorSlug || detail.slug)) return;
      findAndOpen(getQuickCalcFallbackSlug(detail.type));
    };
    window.addEventListener("pg:quick-calc", handler);
    return () => window.removeEventListener("pg:quick-calc", handler);
  }, [navigate]);
  useEffect(() => { tabMemory.current[gi] = ti; }, [gi, ti]);
  useEffect(() => {
    if (!publicTool) return;
    if (widgetTools.has(slug) && new URLSearchParams(search).get('embed') === '1') {
      window.location.replace(widgetPath(slug));
      return;
    }
    const canonicalPath = appRoutePath(slug);
    if (pathname !== canonicalPath) navigate({ pathname: canonicalPath, search, hash }, { replace: true });
  }, [hash, navigate, pathname, publicTool, search, slug]);
  const accountDialogOpen = Boolean(authModalMode && (!user || ["reset", "update-password"].includes(authModalMode)));
  const accountDialog = accountDialogOpen && (isHostedStaging && !browserBackend
    ? <div role="status" style={{ padding: 16 }}>Account access is unavailable until the isolated staging backend is configured. <button type="button" onClick={closeAuthDialog}>Dismiss</button></div>
    : <Suspense fallback={null}><AuthDialog open mode={authModalMode} onClose={closeAuthDialog} onModeChange={setAuthQueryMode} /></Suspense>);
  if (pathname === '/stats' || pathname === '/stats/') {
    return <Suspense fallback={<div style={{ padding: 32 }}>Loading statistics…</div>}><StatsRoute darkMode={darkMode} toggleTheme={toggleTheme} />{accountDialog}</Suspense>;
  }
  if (pathname === "/" || pathname.startsWith("/land/")) {
    return (
      <Suspense fallback={<div style={{ padding: 32, textAlign: "center" }}><LoadingState /></div>}>
        <LandingRoute darkMode={darkMode} toggleTheme={toggleTheme} />
        {accountDialog}
      </Suspense>
    );
  }
  if (pathname === "/feature-flags") {
    return (
      <FeatureFlagProviders appData={appData} syncAppData={syncAppData} user={user} syncDiagnostics={syncDiagnostics} syncStatus={syncStatus} isOnline={isOnline}>
      <div style={{ fontFamily: font, fontSize: 14, color: K.tx, background: K.bg, minHeight: "100vh", padding: 16 }}>
        <Suspense fallback={<div style={{ padding: 32 }}>Loading…</div>}>
          <FeatureFlagAdmin proStatus={proStatus} />
        </Suspense>
      </div>
      </FeatureFlagProviders>
    );
  }
  if (/^\/(workspace(?:\/offers)?|account|learn|help|methodology)\/?$/.test(pathname)) {
    return <AppProviders appData={appData} syncAppData={syncAppData} user={user} syncDiagnostics={syncDiagnostics} syncStatus={syncStatus} isOnline={isOnline} compactMode={compactMode} currencyCtxVal={currencyCtxVal}>
      <Suspense fallback={<LoadingState />}><WorkspaceRoute path={pathname.replace(/\/$/, "")} identityReady={identityReady} workspaceReady={workspaceReady} darkMode={darkMode} toggleTheme={toggleTheme} currency={currency} setCurrency={setCurrency} /></Suspense>
      {accountDialog}
    </AppProviders>;
  }
  if (/^\/tools\/?$/.test(pathname) || (!entry && !authModalMode)) {
    return <Suspense fallback={<LoadingState />}><ToolsRoute missing={!/^\/tools\/?$/.test(pathname)} signedIn={Boolean(user)} darkMode={darkMode} toggleTheme={toggleTheme} />{accountDialog}</Suspense>;
  }
  const g = TABS[gi];
  const isLiveTool = !!item?.pro;
  const handleGroupTabKeyDown = (event, index) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo((index + 1) % TABS.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo((index - 1 + TABS.length) % TABS.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(TABS.length - 1);
    }
  };
  const handleSubTabKeyDown = (event, groupIndex, itemIndex) => {
    const items = TABS[groupIndex].items;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(groupIndex, (itemIndex + 1) % items.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(groupIndex, (itemIndex - 1 + items.length) % items.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(groupIndex, 0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(groupIndex, items.length - 1);
    }
  };
  const allCalcs = getAllCalcs(TABS);
  const handleCalcNavigate = (slug) => navigate(appRoutePath(slug));
  const CALC_GI = getCalcGroupIndex(TABS);
  if (!publicTool && (!authReady || !workspaceReady)) {
    return (
      <div style={{fontFamily:font,fontSize:14,color:K.tx,background:K.bg,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}>
        {accountDialog}
        <div style={{maxWidth:480,width:"100%",textAlign:"center"}}>
          <div style={{fontFamily:fontD,fontSize:32,fontWeight:800,color:K.gn,marginBottom:4,letterSpacing:"-1px"}}>PROMOGRIND</div>
          <div style={{fontSize:14,color:K.mt,letterSpacing:"2px",textTransform:"uppercase",marginBottom:12}}>Free Sportsbook Promo Conversion Tools</div>
          <div style={{fontSize:14,color:K.dm,lineHeight:1.7,maxWidth:430,margin:"0 auto 20px"}}>
            Sign in with your free PromoGrind account to keep your profits synced across devices. Takes 30 seconds and no credit card is required.
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:24,textAlign:"left"}}>
            {[
              ["29 calculators","Compare bonus bets, profit boosts, arbitrage, expected value, and more."],
              ["Free PromoGrind Account","One free account for calculator sync, tracker history, and ledger backups."],
              ["Live scanners · coming soon","Live odds scanning is not available yet. You can enter odds yourself in the free calculators."],
            ].map(([title,desc])=>(
              <div key={title} style={{display:"flex",gap:10,padding:"10px 14px",background:K.s1,border:`1px solid ${K.bd}`,borderRadius:8}}>
                <span style={{color:title.includes("coming soon")?K.mt:K.gn,fontWeight:700,marginTop:1}}>{title.includes("coming soon")?"○":"✓"}</span>
                <div>
                  <div style={{fontSize:14,fontWeight:700,color:K.tx}}>{title}</div>
                  <div style={{fontSize:12,color:K.mt,marginTop:2}}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:20}}>
            <a href={authHref('signup')} style={{display:"block",textAlign:"center",padding:"13px 0",background:K.gn,borderRadius:8,color: K.ink,fontSize:14,fontWeight:700,textDecoration:"none",letterSpacing:"-0.2px"}}>
              Create Free Account →
            </a>
            <a href={authHref('signin')} style={{display:"block",textAlign:"center",padding:"10px 0",background:"transparent",border:`1px solid ${K.bd2}`,borderRadius:8,color:K.dm,fontSize:14,fontWeight:600,textDecoration:"none"}}>
              Already have an account? Sign in →
            </a>
          </div>
          <div role="status" style={{fontSize:12,color:K.dm,letterSpacing:"1.5px",textTransform:"uppercase"}}>Loading your workspace…</div>
        </div>
      </div>
    );
  }
  if (publicTool) {
    return <AppProviders appData={appData} syncAppData={syncAppData} user={user} syncDiagnostics={syncDiagnostics} syncStatus={syncStatus} isOnline={isOnline} compactMode={compactMode} currencyCtxVal={currencyCtxVal}>
      <div className="tool-directory" style={{ "--page": K.bg, "--panel": K.s1, "--border": K.bd, "--text": K.tx, "--muted": K.dm, "--accent": K.gn, fontFamily: font }}>
        <nav className="tool-directory__nav" aria-label="Calculator navigation">
          <a href="/tools" className="tool-directory__brand">PromoGrind</a>
          <div>
            <a href="/tools">All tools</a><a href="/workspace">Workspace</a>
            <a href={user ? "/account" : authHref('signin')}>{user ? "Account" : "Sign in"}</a>
            {gi === CALC_GI && <button type="button" aria-pressed={compareMode} onClick={() => setCompareMode(!compareMode)}>Compare</button>}
            <button type="button" onClick={toggleTheme}>{darkMode ? "Light theme" : "Dark theme"}</button>
          </div>
        </nav>
        {accountDialog}
        {!ageVerified && <AgeGate onVerified={() => setAgeVerified(true)} />}
        {showCalcSearch && <CalcSearch allCalcs={allCalcs} onNavigate={handleCalcNavigate} onClose={()=>setShowCalcSearch(false)}/>}
        <main ref={calculatorRegion} tabIndex={-1} aria-label={item?.n} className="tool-directory__main calculator-main">
          {requestedReceiptId && !workspaceReady ? <p role="status">Loading saved receipt…</p> : <>
            {requestedReceiptId && !savedReceipt && <p role="status">This receipt is unavailable in the current workspace.</p>}
            <AppCalculatorRouter key={savedReceipt ? `${slug}:${user?.id ?? 'device'}:${savedReceipt.id}` : slug} slug={slug} item={item} isLiveTool={false} compareMode={compareMode} calcGroupIndex={CALC_GI} groupIndex={gi} group={g} isDesktop={isDesktop} compareSlug={compareSlug} setCompareSlug={setCompareSlug} calculatorReceipt={savedReceipt?.decisionReceipt} onExitReceipt={requestedReceiptId ? () => navigate({ pathname, search, hash }, { replace: true, state: null }) : undefined} navigate={navigate} />
          </>}
          <p><a href="/methodology">Calculation methodology</a>{" · "}<a href={`/help?tool=${slug}#report-result`}>Help with a result</a></p>
        </main>
        <AppFooter />
      </div>
    </AppProviders>;
  }
  return (
    <AppProviders appData={appData} syncAppData={syncAppData} user={user} syncDiagnostics={syncDiagnostics} syncStatus={syncStatus} isOnline={isOnline} compactMode={compactMode} currencyCtxVal={currencyCtxVal}>
    <div style={{fontFamily:font,fontSize:14,color:K.tx,background:K.bg,minHeight:"100vh"}}>
      <CheckoutListener/>
      {accountDialog}
      {!ageVerified && <AgeGate onVerified={() => setAgeVerified(true)} />}
      <TrustStrip/>
      {!isOnline && (
        <div style={{background:`${K.rd}15`,borderBottom:`1px solid ${K.rd}40`,padding:"6px 20px",textAlign:"center",fontSize:12,color:K.rd,fontWeight:600,letterSpacing:"0.5px"}}>
          OFFLINE MODE — Changes will sync when connection is restored
        </div>
      )}
      {showSessionModal&&<SessionModal appData={appData} visitedSlugsRef={visitedSlugsRef} onClose={()=>setShowSessionModal(false)}/>}
      {showOnboarding && !publicTool && !authModalMode && ageVerified && <OnboardingWizard onDone={dismissOnboarding}/>}
      {showCalcSearch && <CalcSearch allCalcs={allCalcs} onNavigate={handleCalcNavigate} onClose={()=>setShowCalcSearch(false)}/>}
      {/* ── Site Header ────────────────────────────────────────────────────── */}
      <header ref={headerRef} style={{
        background:`linear-gradient(180deg,${K.s1},${K.s2})`,
        borderBottom:`1px solid ${K.bd}`,
        padding: isMobile ? `10px ${shellPadding}px 10px` : isTablet ? `12px ${shellPadding}px 12px` : `14px ${shellPadding}px 12px`,
        position:'sticky', top:0, zIndex:200,
        backdropFilter:'blur(12px)',
        WebkitBackdropFilter:'blur(12px)',
        boxShadow:'0 10px 24px rgba(0,0,0,0.12)',
      }}>
        <div style={{maxWidth:shellMaxWidth,margin:'0 auto',display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:10}}>
          {/* ── Logo ─────────────────────────────────────────────────── */}
          <button type="button" aria-label="Go to PromoGrind dashboard" style={{cursor:'pointer',flexShrink:0,minWidth:0,background:'transparent',border:0,padding:0,textAlign:'left',fontFamily:font}} onClick={()=>navigate('/'+DEFAULT_SLUG)}>
            <div style={{fontFamily:fontD,fontSize:isMobile?18:21,fontWeight:800,color:K.gn,letterSpacing:'-0.5px',lineHeight:1}}>
              PROMOGRIND
            </div>
            {!isMobile && (
              <div style={{fontSize:12,color:K.mt,letterSpacing:'1.6px',textTransform:'uppercase',marginTop:4}}>
                Free Sportsbook Promo Conversion Tools
              </div>
            )}
            {isDesktop && (
              <div style={{display:'flex',gap:14,marginTop:6,alignItems:'baseline',flexWrap:'wrap'}}>
                {[
                  [String(TABS.filter(g=>g.group==='Convert'||g.group==='Calculate').reduce((n,g)=>n+g.items.length,0)),'Calculators'],
                  ['Free','Guest access'],
                ].map(([val,label])=>(
                  <div key={label} style={{display:'flex',alignItems:'baseline',gap:4}}>
                    <span style={{fontSize:14,fontWeight:700,color:K.gn,fontFamily:fontD}}>{val}</span>
                    <span style={{fontSize:12,color:K.mt,textTransform:'uppercase',letterSpacing:'1px'}}>{label}</span>
                  </div>
                ))}
              </div>
            )}
          </button>
          {/* ── Right controls ───────────────────────────────────────── */}
          <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:isMobile?6:10,minWidth:0}}>
            {/* Streak — hide on mobile (shown in mobile strip below) */}
            {!isMobile && <DailyStreak/>}
            {/* Advisor */}
            {FEATURE_FLAGS.promoAdvisor && !isMobile && (
              <button
                onClick={()=>setShowPromoAdvisor(v=>!v)}
                title="Promo Advisor - analyze any sportsbook promo instantly"
                style={{
                  padding:'6px 12px', background:showPromoAdvisor?`${K.pp}20`:'transparent',
                  border:`1px solid ${showPromoAdvisor?K.pp:K.bd2}`, borderRadius:8,
                  color:showPromoAdvisor?K.pp:K.dm, fontSize:12, cursor:'pointer',
                  fontFamily:font, minHeight:36,
                }}
              >
                Advisor
              </button>
            )}
            {!isMobile && (
              <button
                onClick={()=>setShowCalcSearch(true)}
                title="Search calculators"
                style={{
                  padding:'6px 12px',
                  background:'transparent',
                  border:`1px solid ${K.bd2}`,
                  borderRadius:8,
                  color:K.dm,
                  fontSize:12,
                  cursor:'pointer',
                  fontFamily:font,
                  minHeight:36,
                }}
              >
                Search
              </button>
            )}
            {/* Theme toggle — always visible as icon */}
            <button
              onClick={toggleTheme}
              title={darkMode?'Switch to light mode':'Switch to dark mode'}
              style={{
                width:36, height:36, borderRadius:8, cursor:'pointer',
                background:darkMode?'transparent':`${K.yl}15`,
                border:`1px solid ${darkMode?K.bd2:K.yl+'60'}`,
                color:darkMode?K.dm:K.yl, fontSize:15,
                display:'flex', alignItems:'center', justifyContent:'center',
                flexShrink:0, transition:'all 0.2s',
              }}
            >
              {darkMode ? "☀" : "☾"}
            </button>
            {/* UserMenu — auth widget */}
            <Suspense fallback={<span aria-hidden="true" style={{ width: 44 }} />}><UserMenu
              user={user}
              mobile={isMobile}
              proStatus={proStatus}
              darkMode={darkMode}
              toggleTheme={toggleTheme}
              compactMode={compactMode}
              toggleCompact={toggleCompact}
              currency={currency}
              setCurrency={setCurrency}
              syncStatus={syncStatus}
              onSessionClick={()=>setShowSessionModal(true)}
            /></Suspense>
          </div>
        </div>
        {/* ── Mobile utility strip ─────────────────────────────────── */}
        {isMobile && (
          <div style={{
            display:'flex', alignItems:'center', justifyContent:'space-between',
            marginTop:8, paddingTop:8, borderTop:`1px solid ${K.bd}40`, gap: 10,
          }}>
            <div style={{display:'flex',alignItems:'center',gap:8, flexWrap:'wrap'}}>
              <DailyStreak/>
              <button
                onClick={()=>setShowCalcSearch(true)}
                style={{
                  padding:'5px 10px',
                  fontFamily:font,
                  cursor:'pointer',
                  fontSize:12,
                  background:'transparent',
                  border:`1px solid ${K.bd2}`,
                  borderRadius:999,
                  color:K.dm,
                }}
              >
                Search
              </button>
              {FEATURE_FLAGS.promoAdvisor && (
                <button
                  onClick={()=>setShowPromoAdvisor(v=>!v)}
                  style={{
                    padding:'4px 10px', fontFamily:font, cursor:'pointer', fontSize:12,
                    background:showPromoAdvisor?`${K.pp}20`:'transparent',
                    border:`1px solid ${showPromoAdvisor?K.pp:K.bd2}`,
                    borderRadius:6, color:showPromoAdvisor?K.pp:K.dm,
                  }}
                >
                  Advisor
                </button>
              )}
            </div>
            <div style={{fontSize:12,color:K.dm,textAlign:'right',lineHeight:1.5, maxWidth: 140}}>
              {APP_CHROME_COPY.mobileCompliance}
            </div>
          </div>
        )}
        {/* ── Desktop compliance line ──────────────────────────────── */}
        {!isMobile && (
          <div style={{maxWidth:shellMaxWidth,margin:'4px auto 0',textAlign:'right'}}>
            <span style={{fontSize:12,color:K.dm}}>
              {APP_CHROME_COPY.desktopCompliance}
            </span>
          </div>
        )}
      </header>
      {/* ── Main nav tabs ───────────────────────────────────────────────────── */}
      <div style={{
        background:K.s1, borderBottom:`1px solid ${K.bd}`,
        display:'flex', justifyContent:'center',
        overflowX:'auto', scrollbarWidth:'none',
        WebkitOverflowScrolling:'touch',
        position:'sticky', top: stickyTop, zIndex:190,
      }}>
        <style>{`
          .pg-tabs::-webkit-scrollbar { display: none; }
          .pg-tab-btn { -webkit-tap-highlight-color: transparent; }
          .pg-tab-btn:active { opacity: 0.7; }
        `}</style>
        <div className="pg-tabs pg-scroll-x" role="tablist" aria-label="Primary navigation" style={{display:'flex',maxWidth:shellMaxWidth,width:'100%'}}>
          {TABS.map((t,i)=>(
            <button
              key={t.group}
              className="pg-tab-btn"
              onClick={()=>goTo(i,0)}
              onKeyDown={(event)=>handleGroupTabKeyDown(event, i)}
              role="tab"
              aria-selected={gi===i}
              aria-controls={`pg-subtabs-${t.group.toLowerCase().replace(/\s+/g,"-")}`}
              tabIndex={gi===i ? 0 : -1}
              style={{
                flex:isDesktop?1:'0 0 auto', minWidth:isMobile?76:isTablet?96:110,
                padding: isMobile ? '12px 12px' : '12px 20px',
                fontSize: isMobile ? 12 : 13,
                fontWeight:gi===i?700:400,
                color:gi===i?K.gn:K.mt,
                background:gi===i?`${K.gn}08`:'transparent',
                border:'none',
                borderBottom:gi===i?`2px solid ${K.gn}`:'2px solid transparent',
                cursor:'pointer', fontFamily:font,
                textTransform:'uppercase', letterSpacing:'1px',
                whiteSpace:'nowrap',
                minHeight:44,
                transition:'color 0.15s, background 0.15s',
              }}
            >
              {t.group}
            </button>
          ))}
        </div>
      </div>
      <div style={{position:"relative"}}>
        <div style={{background:K.s2,borderBottom:`1px solid ${K.bd}`,display:"flex",justifyContent:"center",overflowX:"auto",flexDirection:"column"}}>
          {gi===CALC_GI&&calcFavorites.length>0&&<div className="pg-scroll-x" style={{maxWidth:shellMaxWidth,width:"100%",margin:"0 auto",display:"flex",gap:4,padding:"6px 8px 0",alignItems:"center",overflowX:"auto"}}>
            <span style={{fontSize:12,color:K.mt,textTransform:"uppercase",letterSpacing:"1px",whiteSpace:"nowrap",marginRight:2}}>Pinned:</span>
            {calcFavorites.map(favSlug=>{
              const favItem = g.items.find(it=>it.slug===favSlug) || TABS.flatMap(gr=>gr.items).find(it=>it.slug===favSlug);
              if(!favItem) return null;
              const favGiTi = slugMap[favSlug];
              return (
                <div key={favSlug} role="group" aria-label={`${favItem.n} pinned calculator`} style={{padding:"2px 6px 2px 10px",background:slug===favSlug?`${K.yl}20`:"transparent",border:`1px solid ${slug===favSlug?K.yl:K.bd2}`,borderRadius:50,color:slug===favSlug?K.yl:K.dm,fontSize:12,fontFamily:font,whiteSpace:"nowrap",display:"flex",alignItems:"center",gap:2}}>
                  <button type="button" onClick={()=>{ if(favGiTi) navigate('/'+favSlug); }} style={{background:"transparent",border:0,padding:0,color:"inherit",fontSize:12,cursor:"pointer",fontFamily:font}}>★ {favItem.n}</button>
                  <button type="button" aria-label={`Unpin ${favItem.n}`} onClick={()=>{const next=calcFavorites.filter(s=>s!==favSlug);setCalcFavorites(next);try{localStorage.setItem('pg_calc_favorites',JSON.stringify(next));}catch{};}} style={{color:K.mt,fontSize:12,cursor:"pointer",background:"transparent",border:0,padding:"2px 3px"}}>✕</button>
                </div>
              );
            })}
          </div>}
          {gi===CALC_GI&&<div className="pg-scroll-x" style={{maxWidth:shellMaxWidth,width:"100%",margin:"0 auto",display:"flex",gap:4,padding:"8px 8px 0",alignItems:"center",overflowX:"auto"}}>
            {SUBCATS.map(sc=>(
              <button key={sc} onClick={()=>{
                setCalcSubcat(sc);
                if(sc!=="All") {
                  const firstMatch = g.items.findIndex(it=>it.subcat===sc);
                  if(firstMatch>=0) goTo(gi,firstMatch);
                }
              }} style={{padding:"3px 10px",background:calcSubcat===sc?K.pp:"transparent",border:`1px solid ${calcSubcat===sc?K.pp:K.bd2}`,borderRadius:50,color:calcSubcat===sc?K.bg:K.dm,fontSize:12,cursor:"pointer",fontFamily:font,whiteSpace:"nowrap",letterSpacing:"0.5px"}}>
                {sc}
              </button>
            ))}
            <div style={{flex:1}}/>
            <button onClick={()=>{setCompareMode(m=>!m);if(!compareMode)setCompareSlug('');}} style={{padding:"3px 10px",background:compareMode?`${K.ac}20`:"transparent",border:`1px solid ${compareMode?K.ac:K.bd2}`,borderRadius:50,color:compareMode?K.ac:K.mt,fontSize:12,cursor:"pointer",fontFamily:font,whiteSpace:"nowrap",letterSpacing:"0.5px"}}>
              {compareMode?"✕ Exit Compare":"⊞ Compare"}
            </button>
          </div>}
          <div
            id={`pg-subtabs-${g.group.toLowerCase().replace(/\s+/g,"-")}`}
            role="tablist"
            aria-label={`${g.group} navigation`}
            className="pg-scroll-x"
            style={{display:"flex",maxWidth:shellMaxWidth,width:"100%",gap:2,margin:"0 auto",overflowX:"auto"}}
          >{g.items.map((t,i)=>{
            const highlighted = gi===CALC_GI&&calcSubcat!=="All"&&t.subcat===calcSubcat;
            const isFav = calcFavorites.includes(t.slug);
            return (<React.Fragment key={t.n}><button onClick={()=>goTo(gi,i)} onKeyDown={(event)=>handleSubTabKeyDown(event, gi, i)} role="tab" aria-selected={ti===i} tabIndex={ti===i ? 0 : -1} style={{padding:"9px 10px 9px 14px",fontSize:14,fontWeight:ti===i?600:400,color:ti===i?K.ac:highlighted?K.pp:K.dm,background:"transparent",border:"none",borderBottom:ti===i?`2px solid ${K.ac}`:highlighted?"2px solid "+K.pp+"50":"2px solid transparent",cursor:"pointer",fontFamily:font,whiteSpace:"nowrap",position:"relative",display:"flex",alignItems:"center",gap:4}}>
              {t.n}
              {highlighted&&<span style={{position:"absolute",bottom:4,right:4,width:4,height:4,borderRadius:"50%",background:K.pp}}/>}
            </button>{gi===CALC_GI&&<button type="button" aria-label={`${isFav?"Unpin":"Pin"} ${t.n}`} aria-pressed={isFav} onClick={()=>{const next=isFav?calcFavorites.filter(s=>s!==t.slug):[...calcFavorites,t.slug];setCalcFavorites(next);try{localStorage.setItem('pg_calc_favorites',JSON.stringify(next));}catch{};}} title={isFav?"Unpin":"Pin to favorites"} style={{fontSize:12,color:isFav?K.yl:K.bd2,cursor:"pointer",lineHeight:1,opacity:isFav?1:0.4,transition:"opacity 0.15s",background:"transparent",border:0,padding:"8px 5px 8px 0"}} onMouseEnter={e=>e.currentTarget.style.opacity='1'} onMouseLeave={e=>e.currentTarget.style.opacity=isFav?'1':'0.4'}>★</button>}</React.Fragment>);
          })}</div>
        </div>
        {!isDesktop && <div style={{position:"absolute",right:0,top:0,bottom:0,width:42,background:`linear-gradient(to left,${K.s2} 40%,transparent)`,pointerEvents:"none",zIndex:1}}/>}
      </div>
      <div className="pg-main-content" style={{maxWidth:shellMaxWidth,margin:"0 auto",padding:`${contentPadding}px`}}>
        {!user && <MembershipBanner/>}
        <AppCalculatorRouter
          slug={slug}
          item={item}
          isLiveTool={isLiveTool}
          proStatus={proStatus}
          compareMode={compareMode}
          calcGroupIndex={CALC_GI}
          groupIndex={gi}
          group={g}
          isDesktop={isDesktop}
          compareSlug={compareSlug}
          setCompareSlug={setCompareSlug}
          DailyDashboard={DailyDashboard}
          navigate={navigate}
        />
      </div>
      <EmailCapture/>
      <AppFooter/>
      {isMobile && <div style={{height:82}}/>}
      <MobileBottomNav gi={gi} goTo={goTo} tabs={TABS}/>
      <Suspense fallback={null}>
        {showPromoAdvisor && <PromoAdvisorPanel key={user?.id} user={user} proStatus={proStatus} onClose={() => setShowPromoAdvisor(false)} />}
        <PromoChat key={user?.id} navigate={navigate} mobile={isMobile}/>
      </Suspense>
    </div>
    </AppProviders>
  );
}
