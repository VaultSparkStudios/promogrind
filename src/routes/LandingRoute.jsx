import React, { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { K, font, fontD } from "../lib/shared.js";
import { getProjectAuthHref } from "../launchState.js";
import { appRoutePath, PUBLIC_TOOLS } from "../app/appRoutes.js";
import { campaignLabel, isReferralAccountId, trackEvent } from "../analytics.js";
import { useViewport } from "../app/responsive.js";
import { AppFooter } from "../app/AppChrome.jsx";
import PublicStats from '../components/PublicStats.jsx';

const CALCULATOR_PRESETS = {
  "bonus-bet": { name: "Bonus Bet Converter", slug: "bonus-bet", desc: "Model the cash outcomes of converting a bonus bet." },
  "profit-boost": { name: "Profit Boost Calculator", slug: "profit-boost", desc: "Check how a boost cap and both prices change the modeled result." },
  "first-bet": { name: "First Bet Safety Net", slug: "first-bet", desc: "Compare the win and refund outcomes of a first-bet offer." },
  "arb": { name: "Arbitrage Calculator", slug: "arb-2way", desc: "Compare both outcomes at the prices and stakes you enter." },
  "kelly": { name: "Kelly Criterion Sizer", slug: "kelly", desc: "Model stake size using your estimated probability and bankroll." },
  "ev": { name: "+EV Calculator", slug: "ev", desc: "Compare the offered price against your estimate of a fair price." },
};

const FEATURE_ROWS = [
  { title: "Review the offer", body: "Find the cap, minimum price, expiry, and settlement conditions.", href: '/promo-intake' },
  { title: "Check both outcomes", body: "Use the cash you can commit and the prices you can actually get.", href: '/tools/profit-boost?demo=1' },
  { title: "Review what settled", body: "Compare realized cash with the original model in your workspace.", href: '/workspace' },
];

export default function LandingRoute({ darkMode, toggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const viewport = useViewport();
  const searchParams = new URLSearchParams(location.search);
  const referralPage = location.pathname.startsWith("/land/");
  const creatorValue = referralPage ? location.pathname.split("/")[2] : "";
  const creator = /^[a-z0-9][a-z0-9-]{0,47}$/i.test(creatorValue || "") ? creatorValue : null;

  const qualifiedReferral = referralPage || isReferralAccountId(searchParams.get('ref'));
  const utmSource = campaignLabel(searchParams.get("utm_source"), qualifiedReferral ? "referral" : "direct");
  const utmMedium = campaignLabel(searchParams.get("utm_medium"), qualifiedReferral ? "referral" : "direct");
  const utmCampaign = campaignLabel(searchParams.get("utm_campaign"), "direct");
  const calcPreset = searchParams.get("calc") || null;

  const displayName = creator?.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const preset = Object.hasOwn(CALCULATOR_PRESETS, calcPreset) ? CALCULATOR_PRESETS[calcPreset] : null;
  const lastMeasurement = useRef(null);

  useEffect(() => {
    if (lastMeasurement.current === location.key) return;
    lastMeasurement.current = location.key;
    try {
      if (!localStorage.getItem("pg_utm_source")) localStorage.setItem("pg_utm_source", utmSource);
      if (!localStorage.getItem("pg_utm_medium")) localStorage.setItem("pg_utm_medium", utmMedium);
      if (!localStorage.getItem("pg_utm_campaign")) localStorage.setItem("pg_utm_campaign", utmCampaign);
    } catch {}
    trackEvent("landing_page_view", {
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      calc_preset: preset?.slug || null,
    });
  }, [location.key, utmSource, utmMedium, utmCampaign, preset]);

  const signupUrl = getProjectAuthHref("signup", new URL('/account', window.location.origin));

  const surfacePadding = viewport.isPhone ? "18px 16px 36px" : viewport.isTablet ? "28px 20px 44px" : "40px 28px 60px";

  return (
    <div
      style={{
        fontFamily: font,
        color: K.tx,
        background: `
          radial-gradient(circle at top left, ${K.gn}12, transparent 34%),
          radial-gradient(circle at 80% 20%, ${K.ac}14, transparent 28%),
          linear-gradient(180deg, ${K.bg}, ${K.s1})
        `,
        minHeight: "100vh",
      }}
    >
      <div style={{ maxWidth: viewport.contentMaxWidth, margin: "0 auto", padding: surfacePadding }}>
        <nav aria-label="Main navigation" style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", justifyContent: "flex-end", marginBottom: 12 }}>
          <a href="/tools" style={{ color: K.tx }}>Tools</a>
          <a href="/workspace" style={{ color: K.tx }}>Workspace</a>
          <a href="/learn" style={{ color: K.tx }}>Learn</a>
          <a href="/?auth=signin" style={{ color: K.tx }}>Sign in</a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? "Switch landing page to light theme" : "Switch landing page to dark theme"}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              cursor: "pointer",
              background: darkMode ? K.s1 : `${K.yl}15`,
              border: `1px solid ${darkMode ? K.bd2 : `${K.yl}60`}`,
              color: darkMode ? K.dm : K.yl,
              fontSize: 18,
            }}
          >
            {darkMode ? "☀" : "☾"}
          </button>
        </nav>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: viewport.landingColumns === 2 ? "minmax(0, 1.15fr) minmax(320px, 0.85fr)" : "1fr",
            gap: viewport.isPhone ? 18 : 26,
            alignItems: "start",
            marginBottom: viewport.isPhone ? 22 : 30,
          }}
        >
          <section
            style={{
              padding: viewport.isPhone ? "18px 18px 20px" : "24px 24px 26px",
              borderRadius: 24,
              background: `linear-gradient(155deg, ${K.s1}, ${K.s2})`,
              border: `1px solid ${K.bd}`,
              boxShadow: "0 24px 64px rgba(0,0,0,0.22)",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${K.gn}08, transparent 48%)`, pointerEvents: "none" }} />
            <div style={{ position: "relative" }}>
              <div style={{ fontFamily: fontD, fontSize: viewport.isPhone ? 20 : 24, fontWeight: 800, color: K.gn, letterSpacing: "-0.6px", marginBottom: 6 }}>
                PROMOGRIND
              </div>
              {displayName && <div style={{ marginBottom: 16, padding: "12px 14px", borderRadius: 14, background: `${K.gn}10`, border: `1px solid ${K.gn}30` }}>
                <div style={{ fontSize: 12, color: K.mt, marginBottom: 4 }}>Referred by</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: K.gn }}>{displayName}</div>
                {preset && <div style={{ fontSize: 12, color: K.dm, marginTop: 6 }}>Recommended entry: <span style={{ color: K.ac, fontWeight: 700 }}>{preset.name}</span></div>}
              </div>}

              <h1 style={{ fontFamily: fontD, fontSize: viewport.isPhone ? 30 : viewport.isTablet ? 40 : 52, lineHeight: 1.02, letterSpacing: "-1.6px", marginBottom: 14, maxWidth: 760 }}>
                Convert sportsbook promos into clearer, faster profit decisions.
              </h1>
              <p style={{ fontSize: viewport.isPhone ? 14 : 15, lineHeight: 1.75, color: K.dm, maxWidth: 720, marginBottom: 18 }}>
                {preset ? preset.desc : `Use ${PUBLIC_TOOLS.length} free calculators to check sportsbook offer terms, model both sides of a hedge, and see how the result changes before you commit cash.`} Start as a guest and make a free account when you want to sync your work.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
                <button
                  onClick={() => navigate(preset ? appRoutePath(preset.slug) : '/tools')}
                  style={{ padding: "14px 18px", background: K.gn, border: "none", borderRadius: 12, color: K.ink, fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: font, minWidth: viewport.isPhone ? "100%" : 210 }}
                >
                  {preset ? `Open ${preset.name}` : "Find a free calculator"}
                </button>
                <button
                  onClick={() => navigate('/tools/profit-boost?demo=1')}
                  style={{ padding: "14px 18px", background: K.s2, border: `1px solid ${K.bd2}`, borderRadius: 12, color: K.tx, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: font, minWidth: viewport.isPhone ? "100%" : 220 }}
                >
                  Try a worked example
                </button>
                <a
                  href={signupUrl}
                  style={{ padding: "14px 18px", background: "transparent", border: `1px solid ${K.bd2}`, borderRadius: 12, color: K.dm, fontSize: 14, fontWeight: 700, textDecoration: "none", textAlign: "center", minWidth: viewport.isPhone ? "100%" : 260 }}
                >
                  Create free account for sync →
                </a>
              </div>

            </div>
          </section>

          <section style={{ display: "grid", gap: 12 }}>
            <div style={{ padding: viewport.isPhone ? "16px" : "18px", borderRadius: 20, background: K.s1, border: `1px solid ${K.bd}`, boxShadow: "0 14px 42px rgba(0,0,0,0.18)" }}>
              <h2 style={{ fontFamily: fontD, fontSize: 21, margin: "0 0 6px" }}>From offer to outcome</h2>
              <div style={{ display: "grid", gap: 10 }}>
                {FEATURE_ROWS.map((item) => (
                  <div key={item.title} style={{ padding: "10px 0", borderBottom: `1px solid ${K.bd}` }}>
                    <div>
                      <a href={item.href} style={{ fontSize: 14, fontWeight: 800, color: K.tx, marginBottom: 4 }}>{item.title}</a>
                      <div style={{ fontSize: 14, color: K.mt, lineHeight: 1.65 }}>{item.body}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ padding: viewport.isPhone ? "16px" : "18px", borderRadius: 20, background: `linear-gradient(180deg, ${K.s1}, ${K.s2})`, border: `1px solid ${K.bd}` }}>
              <div style={{ fontSize: 12, color: K.mt, textTransform: "uppercase", letterSpacing: "1.3px", marginBottom: 10 }}>Jump to a calculator</div>
              <div style={{ display: "grid", gridTemplateColumns: viewport.isPhone ? "1fr" : "1fr 1fr", gap: 8 }}>
                {Object.values(CALCULATOR_PRESETS).map(({ name, slug }) => (
                  <button
                    key={slug}
                    onClick={() => navigate(appRoutePath(slug))}
                    style={{ minHeight: 44, padding: "12px 14px", background: `${K.s3}88`, border: `1px solid ${K.bd2}`, borderRadius: 12, color: K.tx, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: font, textAlign: "left" }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        <PublicStats />
      </div>
      <footer aria-label="PromoGrind legal and studio information">
        <AppFooter />
      </footer>
    </div>
  );
}
