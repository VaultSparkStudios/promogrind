import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function read(relPath) {
  return fs.readFileSync(path.join(root, relPath), "utf8");
}

function assertIncludes(relPath, needle, label, errors) {
  const text = read(relPath);
  if (!text.includes(needle)) {
    errors.push(`${relPath}: missing ${label}`);
  }
}

function assertNotIncludes(relPath, needle, label, errors) {
  const text = read(relPath);
  if (text.includes(needle)) {
    errors.push(`${relPath}: still contains ${label}`);
  }
}

const errors = [];

const requiredFiles = [
  "docs/LAUNCH_CHECKLIST.md",
  "docs/FEATURE_FLAG_ACTIVATION_MATRIX.md",
  "src/launchState.js",
  "src/App.jsx",
  "src/routes/LandingRoute.jsx",
  "public/landing/index.html",
  "public/bonus-bet/index.html",
  "public/arb-calculator/index.html",
  "public/hedge-calculator/index.html",
  "public/ev-calculator/index.html",
  "public/profit-boost/index.html",
  "public/sports-betting-tools/index.html",
  "public/sportsbook-promo/index.html",
  "public/promogrind-vs-profitduel/index.html",
  "public/promogrind-vs-oddsjam/index.html",
  "public/promogrind-vs-betterbet/index.html",
  "docs/SEO_TRUST_STRIP_TEMPLATE.md",
];

for (const relPath of requiredFiles) {
  if (!fs.existsSync(path.join(root, relPath))) {
    errors.push(`${relPath}: file not found`);
  }
}

if (errors.length === 0) {
  assertIncludes("src/App.jsx", "MemberWelcomeCard", "member onboarding card", errors);
  assertIncludes("src/app/AppSubcomponents.jsx", "Free PromoGrind Account", "free account messaging", errors);
  assertIncludes("src/app/AppSubcomponents.jsx", "Paid checkout stays off until the Studio billing rollout is fully live.", "paid checkout beta messaging", errors);
  assertIncludes("src/components/AuthDialog.jsx", "Resend confirmation email", "auth confirmation resend action", errors);
  assertIncludes("src/components/AuthDialog.jsx", "Forgot your password?", "auth password reset entrypoint", errors);
  assertIncludes("src/components/AuthDialog.jsx", "Choose a new password", "auth recovery update-password mode", errors);
  assertIncludes("src/auth.js", "resetPasswordForEmail", "Supabase password reset helper", errors);

  assertIncludes("docs/LAUNCH_CHECKLIST.md", "Must Have Before Soft Public Launch", "soft-launch checklist section", errors);
  assertIncludes("docs/FEATURE_FLAG_ACTIVATION_MATRIX.md", "VITE_PG_FEATURE_LIVE_SCANNER", "live scanner flag entry", errors);
  assertIncludes("src/launchState.js", "FEATURE_FLAGS", "feature flag map", errors);
  assertIncludes("src/launchState.js", "FEATURE_INFO", "feature info map", errors);
  assertIncludes("src/App.jsx", 'pathname.startsWith("/land/")', "creator landing route guard", errors);
  assertIncludes("src/App.jsx", "LandingRoute", "creator landing route component", errors);
  assertIncludes("src/routes/LandingRoute.jsx", "landing_page_view", "landing page analytics event", errors);
  assertIncludes("src/routes/LandingRoute.jsx", "campaignLabel(searchParams.get", "bounded campaign labels", errors);
  assertIncludes("src/app/usePromoAuthSession.js", 'if (isReferralAccountId(ref)) localStorage.setItem("pg_ref", ref)', "validated account referral storage", errors);

  const trustPages = [
    "public/bonus-bet/index.html",
    "public/arb-calculator/index.html",
    "public/hedge-calculator/index.html",
    "public/ev-calculator/index.html",
    "public/profit-boost/index.html",
    "public/sports-betting-tools/index.html",
    "public/sportsbook-promo/index.html",
  ];

  for (const relPath of trustPages) {
    assertIncludes(relPath, "Free PromoGrind account", "free PromoGrind account trust copy", errors);
    assertIncludes(relPath, "1-800-GAMBLER", "responsible gambling notice", errors);
  }

  const comparisonPages = [
    "public/promogrind-vs-profitduel/index.html",
    "public/promogrind-vs-oddsjam/index.html",
    "public/promogrind-vs-betterbet/index.html",
  ];

  for (const relPath of comparisonPages) {
    const text = read(relPath);
    if (!/(?:Paid checkout is not available|checkout.*(?:off|unavailable|not currently available))/i.test(text)
      || !/(?:coming soon.*unavailable|beta-gated)/i.test(text)) {
      errors.push(`${relPath}: missing checkout and planned-feature availability explanation`);
    }
    if (!/(?:Open free calculators|Start with free PromoGrind account)/.test(text)) {
      errors.push(`${relPath}: missing available calculator CTA`);
    }
    assertNotIncludes(relPath, "Start for free — no credit card", "old CTA copy", errors);
    assertNotIncludes(relPath, "✅ Pro</span>", "overstated Pro-live badge", errors);
  }

  assertIncludes("public/landing/index.html", "Features marked coming soon are unavailable", "landing planned-feature availability", errors);
  assertIncludes("public/landing/index.html", "PromoGrind account", "landing access model copy", errors);
  assertIncludes("docs/SEO_TRUST_STRIP_TEMPLATE.md", "Free PromoGrind account", "trust strip template copy", errors);
  assertIncludes("public/js/pg-capture.js", "PG_SUPABASE_ANON_KEY", "browser-provided capture key lookup", errors);
  assertIncludes("public/js/pg-capture.js", "Email signup unavailable", "honest unavailable capture state", errors);
  assertNotIncludes("public/js/pg-capture.js", ".placeholder", "placeholder Supabase capture key", errors);
}

if (errors.length) {
  console.error("Launch smoke validation failed:\n");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log("Launch smoke validation passed.");
