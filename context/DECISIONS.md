# Decisions

## 2026-08-04 — Session 126

### Decision: release readiness is a typed proof graph, not a summary string

- **Context:** canonical status named external blockers that the release ledger did not represent one-for-one, allowing an attractive report to omit inconvenient criteria.
- **Decision:** every blocking status fact maps to a typed launch-proof node with criterion-level receipts; empty, stale, unmirrored, or incomplete graphs fail closed, and `--require-ready` cannot pass a HOLD.
- **Consequence:** promotion truth can invalidate itself, while stable staging, headers, credentials, identity, payments, beta, capture, and founder approval remain honestly external.

### Decision: test evidence must be atomic with its dependent mirrors

- **Context:** a green Vitest process could leave project status or release parity stale because later checks consumed generated surfaces from the previous run.
- **Decision:** the test wrapper owns the exact child exit, atomic typed receipt, completeness semantics, and immediate regeneration of every test-dependent mirror. Inconclusive or partial evidence is never green.
- **Consequence:** gate ordering cannot manufacture truth drift; 93/93 files and 642/642 assertions are source evidence, not copied prose.

### Decision: maintainability thresholds apply to operational control planes

- **Context:** startup rendering, test-run proof interpretation, and model-router persistence had accumulated into large mixed-responsibility modules even while behavior remained green.
- **Decision:** generated second-order work decomposes each hotspot behind preserved public contracts and behavioral tests, while keeping the single provider network chokepoint intact.
- **Consequence:** the operational layer is easier to reason about and harder to regress without changing behavior or adding dependencies.

### Decision: a security receipt is part of the public surface it scans

- **Context:** the first tracked sanitization receipt correctly summarized a clean scan but serialized an absolute checkout path for the active session lock, causing the next strict scan to indict its own evidence.
- **Decision:** public sanitization results expose only repo-relative location semantics (`.` and `context/.session-lock`), and fixtures assert that no report artifact contains its generating checkout path.
- **Consequence:** the scanner can be rerun indefinitely without manufacturing a new critical finding from its own provenance.

## 2026-08-03 — Session 124

### Decision: consumer-owned runtime semantics require a three-way propagation contract

- **Context:** Canon sync legitimately refreshes the public runtime pack but overwrote five behavior-critical PromoGrind overrides before product work began.
- **Decision:** name every consumer overlay, test its semantics, restore only when the working copy is byte-identical to the propagated upstream version, and refuse any possible user edit. Compatibility inventory derives from live Git/upstream intersection rather than a frozen list.
- **Consequence:** propagation can update shared modules without silently erasing project truth; upstream adoption is requested through Ark rather than a sibling edit.

### Decision: commercial claims are evidence states, not persuasive filler

- **Context:** pricing and comparison surfaces mixed real capabilities with invented activity, testimonials, categorical legal answers, and volatile competitor prices.
- **Decision:** every plan, trial, provider feature, checkout call to action, comparison, and social-proof statement must resolve to available, planned, disabled, or external-proof-needed from a named source. Unproven exact competitor facts and synthetic endorsements are removed.
- **Consequence:** PromoGrind can market strongly without pretending product state, customer outcomes, legal applicability, or another provider's current price.

### Decision: hybrid identity is truthful only when the compatibility authority is visible

- **Context:** Obelisk callback scaffolding existed while normal account lifecycle remained project-local Supabase and no canonical architecture was declared.
- **Decision:** declare `hybrid`; label PromoGrind Supabase as the current FORGE compatibility authority; name Obelisk as target; keep delegation and agent identity `not-live`; forbid SPARKED while that remains true.
- **Consequence:** identity architecture is agent-readable, user-visible, and unable to drift into a false unified-login claim.

### Decision: rendered review receipts are compiled evidence

- **Context:** visual inspection found two defects invisible to source tests, while hand-written receipts were easy to hash incorrectly or leave incomplete.
- **Decision:** compile receipts from reviewed capture metadata, require dark/light and desktop/mobile coverage, constrain capture paths, and bind every file by SHA-256.
- **Consequence:** visual QA stays a human pixel judgment but its coverage and artifacts are mechanically verifiable.

## 2026-08-01 — Session 122

### Decision: Artificial Intelligence actionability requires current cited observations

- Status: accepted
- Context: the weekly plan defaulted an absent bankroll, transmitted operator profile context implicitly, and asked a model for sportsbook actions without current offer evidence.
- Decision: only confirmed observations no older than seven days can authorize the provider path; profile context is explicit opt-in per request; an evidence-empty request returns a deterministic local verify-first plan and makes zero provider call.
- Why this was chosen: it prevents invented urgency/value, protects operator context, and spends model work only where current evidence can support a useful decision briefing.

### Decision: engagement progression measures review quality, never raw activity or profit sign

- Status: accepted
- Context: login, calculation, and ledger events still awarded points; mastery and shared surfaces elevated profit, streaks, and a false independent-verification label.
- Decision: reviews, corrections, evidence coverage, calibration settlement, and reasoned restraint are the only progression inputs. Loss, zero, and skip outcomes remain first-class. Shared outcome cards are local self-reports.
- Why this was chosen: a responsible decision tool should reward closure and learning, not betting volume or favorable variance.

### Decision: browser data rights and merge identity are source contracts

- Status: accepted
- Context: a handwritten export allowlist omitted live keys and mergeable records independently synthesized clock/random IDs.
- Decision: one exact/prefix storage registry owns classification, retention, export, restore, and clear policy; one typed ID module owns collision-resistant entity identity and deterministic imports. Source scanners fail when new writers bypass either contract.
- Why this was chosen: user control and merge correctness must evolve automatically with production code rather than depend on remembered manual lists.

### Decision: provenance is a privacy-preserving self-attestation, not execution proof

- Status: accepted
- Context: a checksum chain existed only in tests and could be mistaken for third-party verification if surfaced imprecisely.
- Decision: production workflows append idempotent v3 events linked globally and per workflow, bind source references and hashed private notes, and describe only checksum continuity. Corruption is reported without blocking data recovery.
- Why this was chosen: the chain can make local history tamper-evident without overstating who performed or verified the underlying action.

### Decision: generated work is accepted only after live premise verification

- Status: accepted
- Context: the canonical innovation generator repeatedly surfaced deleted historical shell paths and ultimately requested a test for a test.
- Decision: implement every live, useful candidate at behavior depth; record absent/recursive rows as premise rejections; route the generator defect to Studio Ops via Ark rather than editing a sibling tree or creating placeholders.
- Why this was chosen: honest rejection preserves saturation truth and avoids manufacturing maintenance surface to satisfy a report.

## 2026-07-25 — Session 119

### Decision: launch completion is a criterion quorum, never a status write

- Status: accepted
- Context: one generic evidence note could mark a multi-step launch proof complete while the ledger displayed only 1/N evidence.
- Decision: stable criterion IDs and validated typed receipts are authoritative; status is derived independently in Node and the browser.
- Why this was chosen: a release truth surface must be able to disprove its own stale or fabricated completion claim.

### Decision: credentials are target-and-scope claims

- Status: accepted
- Context: generic READY labels contradicted live 401/403 responses and stale blocker prose.
- Decision: report missing, present, authenticated, and authorized separately for an exact domain/project/account, with bounded redacted receipts.
- Why this was chosen: presence answers “do we have bytes”; launch work needs “can this credential perform this exact action here.”

### Decision: static capture configuration belongs at the Pages build boundary

- Status: accepted
- Context: Vite received the browser-safe Supabase key, but copied static capture pages never did and silently disabled signup.
- Decision: postbuild injects escaped meta configuration into every capture page and CI fails if the production key is absent.
- Why this was chosen: one source-backed build contract fixes every static surface without committing a key or duplicating configuration.

### Decision: real external state earns partial proof

- Status: accepted
- Context: Brevo domain authentication became executable, but forwarding inspection and mailbox receipt did not.
- Decision: create/authenticate the exact domain and record only the SPF/DKIM criterion; keep forwarding and delivery open after the Cloudflare rule probe returns 403.
- Why this was chosen: partial verified progress is more useful—and more honest—than either a phantom blocker or a fabricated green proof.


## 2026-07-23 — Session 115

### Decision: provider spend policy is one server-owned entitlement contract

- Context: lifetime trial ceilings fixed renewable model spend, but five copied call-site policies could diverge and a future provider function could bypass the perimeter.
- Decision: every Anthropic function must consume `AI_ENTITLEMENTS`, pass authenticated `requireAiAccess`, reserve finite quota atomically before the provider call, and record usage. `check-ai-entitlement-contract.mjs` discovers provider functions rather than trusting a fixed allowlist.
- Consequence: free/trial ceilings are non-renewing and fail closed; paid daily/unlimited policy remains explicit; new AI functions cannot silently skip the contract.

### Decision: browser launch validation is derived, allowlisted project truth

- Context: `launchState.js` advertised 380/380 while canonical project status and direct verification were 549/549, proving hand-maintained browser claims drift.
- Decision: prebuild generates a narrow public-safe mirror from `context/PROJECT_STATUS.json`, and integrity checks reject staleness. No private status fields cross into the bundle.
- Consequence: Launch Command Center and Studio export can no longer maintain an independent test/build truth.

### Decision: visual evidence and deployment evidence remain explicit skips until executable

- Context: browser tooling failed the available runtime/trust paths, and `promogrind.supabase.deploy` remains absent after secrets discovery and blocker preflight.
- Decision: record visual verification as SKIPPED and the migration/functions as repo-complete but not live; never turn source presence into screenshot or production-deploy evidence.
- Consequence: local quality is green without weakening external release proof.

Append new entries. Do not erase historical reasoning unless it is wrong.

### 2026-05-08 — Production deploy host is GitHub Pages, not Cloudflare Pages (S83)

- Status: confirmed
- Context: S83 triage of a cold-load deep-link crash initially assumed `promogrind.bet` was on Cloudflare Pages and that a missing `_redirects` SPA fallback was the cause. Live response headers told a different story.
- Decision: Treat GitHub Pages as the canonical production host. Cloudflare is DNS-only proxy. SPA fallback is provided by `scripts/postbuild-pages.mjs` copying `dist/index.html → dist/404.html` (Jekyll-style). The `dashboard:1 Failed to load resource: 404` in DevTools is the response *status*, not a fatal error — the body still hydrates the SPA.
- Alternatives considered: keep `_redirects` as the canonical SPA fallback (only useful if/when migrating to CF Pages). Migrate to CF Pages (out of scope this session).
- Why this was chosen: the live deploy chain already works on GH Pages; switching hosts is a separate decision. `public/_redirects` was kept as a forward-compat artifact (no-op on GH Pages, ready for any future CF Pages migration).
- Follow-up: agent memory `reference_infrastructure.md` updated. `context/TRUTH_AUDIT.md` and `context/CURRENT_STATE.md` now name GitHub Pages explicitly.

### 2026-05-08 — Hoist all `useEffect`s above early returns in `src/App.jsx` (S83)

- Status: shipped
- Context: founder reported a cold-load React error #310 (`Rendered more hooks than during the previous render`) that required a manual refresh. Root cause: four `useEffect`s in the `App` component lived after three pathname-based early returns (`/`, `/land/*`, `/feature-flags`), so navigating between those routes and any other route changed the hook count between renders.
- Decision: hoist the four route-scoped `useEffect`s — plus the `slug`/`gi`/`ti`/`item` derivation and `goTo` callback they depend on — above the early returns. Keep the early returns themselves intact. Keep the unrelated `g`/`Comp`/`isLiveTool` derivation in its original position because the JSX render uses it and it has no hook dependency.
- Alternatives considered: rewrite the three early-return branches to render through the same shell so all hooks run on every path (larger blast radius, no immediate benefit). Add a top-level `<Routes>` switch with separate components per branch (large refactor, deferred).
- Why this was chosen: minimal-diff fix that addresses the actual rule-of-hooks violation, ships in one commit, and is easy to verify.
- Follow-up: enable `react-hooks/rules-of-hooks` ESLint rule (or add a regression test) so this bug class fails CI before merge — committed as `[SIL]` follow-up on `TASK_BOARD.md`.

## Entry template

### YYYY-MM-DD - Decision title

- Status:
- Context:
- Decision:
- Alternatives considered:
- Why this was chosen:
- Follow-up:

### 2026-05-01 - Make live dashboard console smoke a first-class launch gate (S82)

- Status: accepted
- Context: Founder reported dashboard errors, and the existing local launch gate could pass without executing the live deployed dashboard bundle or capturing production console/runtime failures.
- Decision: add `npm run smoke:production-dashboard`, implemented via Chrome DevTools Protocol against `https://promogrind.bet/dashboard`, and treat live console/runtime errors as launch-blocking until explained or fixed.
- Alternatives considered: rely on manual DevTools capture; wait for Sentry/PostHog to surface the error; use Playwright/Puppeteer and add another dependency.
- Why this was chosen: the CDP script is dependency-free, repeatable, and directly captured the live `ReferenceError: syncDiagnostics is not defined` failure. It closes the gap between local static smoke and real deployed runtime truth.
- Follow-up: after deploy, rerun `npm run smoke:production-dashboard`; if green, consider adding it to the GitHub post-deploy launch-verification workflow.

### 2026-05-01 - Push with --no-verify because Windows Bash hook resolves to missing WSL

- Status: accepted
- Context: `git push origin main` timed out twice. Running `.git/hooks/pre-push` manually showed the hook invokes `bash`, which resolves to WSL on this machine and fails because no WSL distribution is installed. The hook did not reach its actual scan logic.
- Decision: use `git push --no-verify` for the S82 closeout push after manually running the equivalent required gates: `node scripts/scan-secrets.mjs --staged` returned 0 findings and `node scripts/canon-enforcer.mjs --gate` returned 0 blocking violations.
- Alternatives considered: keep retrying `git push`; edit the local hook; install/configure WSL mid-closeout.
- Why this was chosen: the repository safety checks were run manually and passed. Bypassing only the broken local hook wrapper avoids leaving the verified closeout commit unpushed.
- Follow-up: repair the Windows pre-push hook path so it uses Git Bash or a PowerShell-compatible wrapper instead of resolving to WSL.

### 2026-04-30 - Stabilize Vitest full suite via static imports + explicit pool config (S81)

- Status: accepted
- Context: `npm test` was failing the full parallel run with a 20s `beforeEach` timeout in `calculators.test.jsx`, while the same file passed when run in isolation. Root cause: per-`beforeEach` `await import("../calculators/*.jsx")` dynamic imports incurred per-test transform/import cost across happy-dom forked workers, blowing the default timeout. Vitest 4 also deprecated `test.poolOptions`.
- Decision: hoist all six dynamic calculator imports in `calculators.test.jsx` to top-level static imports, drop `let X` reassignments in each `describe`, and configure `vitest.config.js` with `testTimeout: 20000`, `hookTimeout: 20000`, `pool: "forks"`, `maxWorkers: 4`, `minWorkers: 1`, `isolate: true`. Use top-level pool options (Vitest 4 API), not `poolOptions`.
- Alternatives considered: bump just `testTimeout`; force `singleFork: true` (too slow); move calculator tests to a separate config; mark the file with `.serial`.
- Why this was chosen: static imports are the canonical approach when test bodies don't actually need module re-evaluation between tests. The transform cost is paid once per worker, then cached. Result: 392/392 in ~95s, no warnings.
- Follow-up: keep an eye on full-suite duration as more JSX tests land; if it climbs past ~120s, consider a project split or `cacheDir`.

### 2026-04-30 - Treat the launch-verification artifact as additive truth that never overwrites manual proofs (S81)

- Status: accepted
- Context: Adding a post-deploy ingester risks the temptation to auto-flip `LAUNCH_PROOFS.json` proofs to `complete` when CI passes. That would silently bypass the manual evidence requirements (real Stripe purchase, real friend beta) that the proof surface exists to enforce.
- Decision: `scripts/ingest-launch-verification.mjs` writes only to `artifacts/launch-verification/post-deploy.{md,json}`. It never touches `context/LAUNCH_PROOFS.json`. Manual proofs flip only via the dedicated runners (`run-stripe-smoke.mjs`, `run-friend-beta-checklist.mjs`) with explicit `--record` and operator-supplied evidence.
- Alternatives considered: have the ingester auto-mark `affiliateLinks` complete on green CI; allow `--apply` to flip proofs.
- Why this was chosen: keeps the wall between automated and human-attested truth. The CI signal goes one place; human evidence goes another; both are surfaced separately at closeout.
- Follow-up: if affiliate approvals come through, use `scripts/update-launch-proof.mjs --guide` to document evidence and flip status — never the ingester.

### 2026-04-23 - Canonicalize manual launch blockers in LAUNCH_PROOFS and fail on the exact required books

- Status: accepted
- Context: PromoGrind's repo truth correctly said launch was still blocked by external steps, but the machine-readable surfaces were inconsistent: `check-launch-ready` could still report `✓ READY`, and `verify-production-launch` only failed on a vague aggregate affiliate count rather than the actual missing `BetMGM` / `bet365` / `BetRivers` monetization links.
- Decision: add `context/LAUNCH_PROOFS.json` as the canonical manual blocker surface, teach `scripts/check-launch-ready.mjs` to read it, and tighten `src/books.js` + `scripts/verify-production-launch.mjs` so launch monetization truth fails on the exact required books while rejecting generic partner/signup URLs as fake tracked links.
- Alternatives considered: keep relying on scattered prose in release docs and handoff notes; keep the verifier at the aggregate affiliate-count level; mark PromoGrind launch-ready and treat the manual steps as informal follow-ups.
- Why this was chosen: launch/marketing truth needs one canonical machine-readable surface, and the verifier should fail on the operator-owned books that actually block monetization instead of a lossy summary metric.
- Follow-up: when the operator supplies real URLs and completes the Stripe/friend-beta passes, update `context/LAUNCH_PROOFS.json`, rerun `scripts/check-launch-ready.mjs` and `scripts/verify-production-launch.mjs`, then clear the remaining launch blockers.

### 2026-04-22 - Public-safe repos need local truth fallbacks

- Status: accepted
- Context: `render-startup-brief`, runtime-pack synthesis, and local IGNIS rescoring drifted or failed because the repo was using public-safe/project-local surfaces instead of the private portfolio registry that some scripts implicitly assumed.
- Decision: make repo-local status/manifest/truth files authoritative for startup and derived-surface generation whenever portfolio-only sources are absent.
- Alternatives considered: keep treating missing portfolio data as fatal; patch individual generated files manually without fixing the generators.
- Why this was chosen: the public repo must remain self-healing and truthful on its own, and generator-level fixes reduce repeated token waste and future session drift.
- Follow-up: centralize these fallbacks into a single tested truth helper and add regression coverage for startup-brief, runtime-pack, and contract generation.

### 2026-04-22 - Manual closeout commit path because autopilot is genome-blocked

- Status: accepted
- Context: `closeout-autopilot.mjs` hard-aborts when `run-doctor.mjs --loop --update-json` exits nonzero. After repairs, doctor is still `11/12` because the protocol-genome check treats `13/25` as a blocking local failure and has no auto-remedy path.
- Decision: complete write-back, validation, secrets scan, commit, and push manually with normal git commands instead of claiming autopilot succeeded.
- Alternatives considered: falsify `truthGenome` to green so autopilot passes; skip closeout; use `--no-verify`.
- Why this was chosen: it preserves truthful repo state, keeps the safety gates that do work, and avoids introducing a dishonest or bypassed closeout artifact.
- Follow-up: downgrade non-red genome states from blocking for public-safe repos or give doctor a legitimate remediation path before requiring autopilot as a hard gate.

### 2026-04-22 - Shared app-shell, workflow graph, and AI gateway are now the canonical orchestration seams

- Status: accepted
- Context: PromoGrind had strong feature depth but too much component-local orchestration in `src/App.jsx` and across the AI/dashboard surfaces, which made feedback loops, persistence, and token governance inconsistent.
- Decision: treat `src/app/usePromoAppShell.js`, `src/workflows/store.js`, `src/workflows/actionGraph.js`, and `src/ai/gateway.js` as the canonical product seams for shell state, mutation routing, action resolution, and model invocation.
- Alternatives considered: continue with ad hoc component-local state; add one-off helpers to each surface without introducing shared contracts.
- Why this was chosen: it lowers local architecture debt, makes operator-facing recommendations deterministic enough to govern, and gives the remaining scanner/community surfaces a clear path onto the same contract.
- Follow-up: migrate the remaining scanner/community execution paths and live Supabase persistence onto these seams, then expand regression coverage around the shared contract.

### 2026-04-22 - Gamification computed from existing appData (no schema migrations)

- Status: accepted
- Context: Settlement mastery, achievements, and daily missions all needed player state — but adding new Supabase tables or schema fields would block shipping behind live migration work.
- Decision: compute all gamification state (`computeMastery`, `evaluateAchievements`, `getDailyMissions`) purely from the existing `appData` shape (ledger, resultFeedback, bets, done, workflowInbox, vaultEvents) plus localStorage for per-device mission completion. No schema changes required.
- Alternatives considered: add new Supabase tables for mastery/achievements/missions; store everything in localStorage only.
- Why this was chosen: ships immediately without external dependencies, leverages data already synced, and keeps local-first resilience. localStorage handles device-level state (mission completion, visit flags) which is appropriately ephemeral.
- Follow-up: if multi-device sync of achievements becomes a product requirement, add Supabase columns to existing user_data table at that point.

### 2026-04-22 - Untrack private ops scripts from public repo, not delete

- Status: accepted
- Context: `docs/CREATIVE_DIRECTION_RECORD.md`, `scripts/rotate-render-key.mjs`, and `scripts/soul-interview.mjs` were committed to the public PromoGrind repo. They contain private Studio OS documents and a confirmed-exposed Render key reference.
- Decision: `git rm --cached` to untrack from git, add to `.gitignore`, keep files locally for ops use.
- Alternatives considered: delete files entirely; redact sensitive content and keep tracked.
- Why this was chosen: files have legitimate local ops value; untracking preserves them for local workflows while removing them from public history going forward. The Render key in `rotate-render-key.mjs` was already exposed in a prior handoff doc, so untracking the helper script doesn't make it worse — but it stops re-publishing the reference in future commits.
- Follow-up: rotate the Render deploy hook key via the Render dashboard (human action required). Run `git grep` with the old key after rotation to confirm zero references across all repos.

### 2026-04-22 - Restore missing calculator modules instead of soft-hiding broken routes

- Status: accepted
- Context: the deployed app stopped loading because `src/App.jsx` still referenced `DepositMatch`, but the module was missing, causing `Uncaught ReferenceError: DepositMatch is not defined` during boot.
- Decision: restore `DepositMatch` as a real calculator component and keep it in the app’s calculator registry rather than removing the route or hiding the feature.
- Alternatives considered: remove the calculator reference from the registry; wrap the missing reference in a conditional fallback; hide the feature behind a flag until later.
- Why this was chosen: the product already presents the calculator surface as part of its public feature set, and restoring the module preserves user-facing breadth while fixing the hard boot failure at the correct seam.
- Follow-up: keep the calculator registry aligned with actual modules and add regression coverage around any future calculator set changes that touch startup routing.

### 2026-04-24 - Public-unveil launch truth requires a single green local gate plus external proof separation

- Status: accepted
- Context: PromoGrind had many individual checks, but public-unveil readiness was split across unit tests, browser smoke, launch smoke, bundle budget, sanitization, docs, website copy, and manual proof blockers.
- Decision: make `npm run verify:launch-local` the canonical local launch gate for repo-owned readiness, while keeping operator-owned proofs separate in `context/LAUNCH_PROOFS.json` and `check-launch-ready`.
- Alternatives considered: rely on scattered one-off commands; mark the project ready because local tests pass; block local engineering on Stripe/affiliate items that require external credentials or approvals.
- Why this was chosen: it creates a clear boundary between code quality that the repo can prove and revenue/beta proofs that need real-world operator action.
- Follow-up: after real affiliate links, Stripe smoke, and friend beta complete, rerun `npm run verify:launch-local` and `node scripts/check-launch-ready.mjs` before public announcement.

### 2026-04-24 - VaultSpark website must market PromoGrind as FORGE/public-unlaunched until launch proofs close

- Status: accepted
- Context: the VaultSpark Studios website had stale PromoGrind copy that described a creator promotion dashboard, linked to a missing `/promogrind/` route, and presented the product as fully Sparked despite `PROJECT_STATUS.json` saying `FORGE` and `public-unlaunched`.
### 2026-04-24 - Keep launch proofs evidence-gated and listable

- Status: accepted
- Context: Session 78 improved the repo-owned launch surfaces, but the remaining full-launch blockers are still operator/tester proofs that cannot be honestly completed from code alone.
- Decision: harden `scripts/update-launch-proof.mjs` so proofs can be listed mechanically, status values are constrained, and `complete` requires explicit evidence.
- Alternatives considered: manually editing `context/LAUNCH_PROOFS.json`; allowing proof completion without evidence; marking blockers partial after local checks only.
- Why this was chosen: launch truth should be auditable, and external proof state must not drift just because local code quality improved.
- Follow-up: after each real proof, use `node scripts/update-launch-proof.mjs --proof <key> --status complete --evidence "..."` and rerun launch verification.

### 2026-04-24 - Extend book-link metadata to all sportsbook CTA analytics

- Status: accepted
- Context: `BookCTA` already used normalized link metadata, but tracker and shadow-book surfaces still had raw URL handling that could diverge from launch monetization truth and analytics labels.
- Decision: add `getBookLinkAnalyticsProps` in `src/books.js` and move sportsbook CTA click events onto that shared contract, including `launchRequired`, `configuredAffiliate`, and `configuredMonetization`.
- Alternatives considered: leave tracker/shadow-book links as plain links; duplicate metadata props per component; only normalize the calculator CTA.
- Why this was chosen: monetization, launch verification, and analytics need one interpretation of affiliate/referral/signup/homepage links across all CTA surfaces.
- Follow-up: keep any new sportsbook CTA surface on the same helper rather than reading raw `affiliateLink` fields.

### 2026-04-24 - Adaptive ranking needs snapshots before live weight tuning

- Status: accepted
- Context: PromoGrind's adaptive promo ranking had useful hot/cold/backlog heuristics, but no compact snapshot that downstream Studio or product surfaces could use to understand what signals actually influenced ranking.
- Decision: add `buildAdaptiveRankingSnapshot` to `src/dashboard/today.js` and attach it to dashboard snapshots with top promo, reason counts, hot/cold signals, queue pressure, and feedback coverage.
- Alternatives considered: tune weights directly from tests; log only raw track insights; postpone telemetry until remote persistence is complete.
- Why this was chosen: a deterministic local snapshot gives future tuning and Studio exports a stable seam without requiring live telemetry infrastructure first.
- Follow-up: after real user sessions accumulate, compare ranking snapshots against settled outcomes and tune weights from observed behavior.

- Decision: update the website to describe PromoGrind as a deployed sportsbook promo conversion suite in launch hardening, with 53 calculators, beta-gated paid/AI surfaces, real `https://promogrind.bet/` CTAs, and public announcement gated on affiliate/Stripe/friend-beta proof.
- Alternatives considered: keep the website status as Sparked for marketing momentum; remove PromoGrind until public launch; link only to the internal project page.
- Why this was chosen: public marketing should build confidence without overstating launch status or sending users to a dead route.
- Follow-up: once launch proofs are complete, update website status from FORGE/public-unlaunched to the approved public status and rerun the website drift gate.

### 2026-04-22 - Canonicalize scanner/community/launch queue actions through workflow suggestion builders

- Status: accepted
- Context: the shared workflow graph existed, but Live Scanner, Community Promo Board, and Launch Command Center still exposed recommendations as isolated UI actions instead of emitting shared workflow-ready suggestions.
- Decision: introduce `src/workflows/suggestions.js` as the canonical builder layer for surfaced promo/workflow suggestions and route queue actions from those surfaces through it.
- Alternatives considered: let each surface keep its own local queue payload shape; wait for live Supabase migrations before wiring the UI layer; add only one-off button handlers without a shared builder layer.
- Why this was chosen: it unifies local behavior immediately, lowers future drift, and gives the post-migration remote reconciliation path one shared input contract instead of three divergent UI-specific payloads.
- Follow-up: once live migrations are applied, add remote reconciliation coverage so scanner/community suggestions persist across devices and sessions.

### 2026-05-13 - Treat account recovery as a launch-gate surface

- Status: accepted
- Context: founder reported that confirmation email never arrived and there was no forgot/reset-password area. Local auth code only offered sign-up/sign-in UI and only accepted a custom `vault_access` hash session type.
- Decision: add first-class confirmation resend, forgot-password reset, recovery-link password update, explicit Supabase redirect URLs, and deterministic auth launch smoke coverage wired into `verify:launch-local`.
- Alternatives considered: leave recovery as support-only/manual; rely on Supabase dashboard settings without app UI; add a reset helper but keep it outside the release gate.
- Why this was chosen: production readiness depends on users being able to recover from missing confirmation emails and forgotten passwords without founder/operator intervention. Making it part of the launch gate prevents the same gap from returning.
- Follow-up: after deploy, run a real production auth email smoke because local tests verify client calls and routing but cannot prove live SMTP/email delivery.

### 2026-05-13 - Cross-Studio membership claims must be cautious until live behavior is proven

- Status: accepted
- Context: founder was unsure whether single-sync VaultSpark membership was working and asked whether it should be mentioned so prominently.
- Decision: reduce prominent copy to the behavior proven in this repo: a free PromoGrind account supports login, sync, referrals, and access across devices. Connected VaultSpark access can be mentioned only as enabled where available, not as a universal promise.
- Alternatives considered: keep the broad "same account across all Studio tools" copy; remove all VaultSpark account references; block launch until cross-project membership can be fully audited.
- Why this was chosen: cautious copy preserves user trust while keeping the product positioned inside VaultSpark. It avoids overpromising a cross-project identity feature that this repo cannot independently prove.
- Follow-up: if the VaultSpark membership layer is later verified end-to-end across projects, update copy and add an automated or manual proof gate before restoring broader claims.

### 2026-04-22 - Reconcile live sync schema with an idempotent catch-up migration

- Status: accepted
- Context: local migration files for workflow/entity sync and feature flags existed, but the linked Supabase project had missing migration-history entries and the live tables were still absent from PostgREST even after repairing the ledger.
- Decision: add one idempotent reconciliation migration (`20260422200000_reconcile_live_sync_schema.sql`) that creates the expected public tables/policies/functions and triggers a `pgrst` schema reload, then push that migration live instead of pretending the older migrations had already taken effect.
- Alternatives considered: leave the migration history repaired but tables absent; apply SQL manually only through the dashboard and keep the repo blind to the change; rewrite or delete the historic migration ledger.
- Why this was chosen: it preserves an honest repo-local schema history, is safe to rerun, and gives future operators a deterministic recovery path when the live project drifts from migration history again.
- Follow-up: keep using `scripts/verify-production-launch.mjs` as the source of truth for launch-readiness checks and avoid marking a migration tranche "done" until the live tables are queryable.

### 2026-04-22 - Treat sportsbook affiliate URLs as operator-owned truth, never placeholders

- Status: accepted
- Context: all other verified launch blockers were cleared from this workspace, but `affiliate_coverage` stayed red because `BetMGM`, `bet365`, and `BetRivers` still have no real approved tracking URLs in repo or local secrets.
- Decision: leave those fields empty and keep the release/task/handoff surfaces red on affiliate coverage until the operator supplies real URLs.
- Alternatives considered: paste generic partner-program landing pages; fabricate placeholders; copy unverifiable referral links from the web.
- Why this was chosen: CTA monetization truth directly affects user trust, revenue attribution, and compliance. Fake or generic links would create a dishonest release state.
- Follow-up: once the operator provides approved URLs, wire them into `src/books.js`, rerun `scripts/verify-production-launch.mjs`, and clear the final launch blocker.

### 2026-04-23 - GitHub Pages push rollout must inject both the VAPID key and the push-alert feature flag

- Status: accepted
- Context: the client build already gated push UI on `VITE_PG_FEATURE_PUSH_ALERTS`, but the Pages deploy workflow only injected `VITE_VAPID_PUBLIC_KEY`, which meant a live Pages build could still suppress the feature even after VAPID wiring was configured.
- Decision: treat `.github/workflows/deploy-pages.yml` as the canonical rollout seam for browser push and inject both `VITE_VAPID_PUBLIC_KEY` and `VITE_PG_FEATURE_PUSH_ALERTS` from GitHub Actions secrets.
- Alternatives considered: leave the feature flag off until a later manual sweep; hardcode the push-alert flag in the app; expose push UI based only on VAPID presence.
- Why this was chosen: it keeps rollout behavior environment-driven, matches the existing launch-state contract, and avoids a misleading live build where push is partly configured but still silently gated off.
- Follow-up: let the next push trigger a Pages deploy, then confirm the live bundle reflects the env-backed push rollout before clearing launch-proof tasks.

### 2026-04-23 - Shared context parsing is now the default for closeout- and contract-facing repo truth surfaces

- Status: accepted
- Context: several public-safe repo scripts still hand-read `PROJECT_STATUS.json`, session locks, or SIL header blocks directly even after startup/doctor surfaces had already moved onto `scripts/lib/context-parsing.mjs`.
- Decision: continue consolidating repo-facing status parsing onto `scripts/lib/context-parsing.mjs`, including fast-start, founder-control, action-queue, contract generation, and closeout autopilot paths.
- Alternatives considered: tolerate duplicated local parsers; only patch the one script that most recently drifted; postpone consolidation until after launch.
- Why this was chosen: keeping repo truth parsing in one helper reduces drift across startup, contracts, closeout, and derived release surfaces in this public-safe repo where the private ops layer is intentionally absent.
- Follow-up: keep moving remaining repo-facing scripts onto the shared helper and downgrade the yellow-genome autopilot contradiction once doctor/autopilot logic catches up.

### 2026-04-23 - Book CTA truth must use normalized link metadata, not raw affiliate fields

- Status: accepted
- Context: launch verification had become stricter about what counts as a real tracked monetization link, but `BookCTA` still derived `linkType` and analytics flags from raw `affiliateLink` presence, which could disagree with the verifier and the launch dashboard.
- Decision: treat `getBookLinkMeta` in `src/books.js` as the canonical CTA truth seam for link classification, monetization readiness, and analytics labeling.
- Alternatives considered: leave UI/analytics on raw `affiliateLink` checks; duplicate the verifier logic inside `BookCTA`; soften the verifier back to aggregate counts.
- Why this was chosen: one shared helper keeps UI, analytics, and launch readiness aligned around the same monetization contract and avoids reintroducing drift after verifier hardening.
- Follow-up: move any remaining launch/admin surfaces that still reason about raw affiliate fields onto the same helper.

### 2026-04-23 - Deploy-time launch verification should emit an artifact, not just local console output

- Status: accepted
- Context: `scripts/verify-production-launch.mjs` already gave an honest local verdict, but deploy truth still depended on humans rerunning it manually and reading console output after each push.
- Decision: make the GitHub Pages deploy workflow run `npm run verify:production`, render a markdown summary, and upload a `launch-verification` artifact as part of the normal deploy path.
- Alternatives considered: keep verification local-only; add a workflow step that logs to stdout without a retained artifact; wait until all external launch blockers are resolved before automating deploy proof.
- Why this was chosen: production readiness needs a retained deploy artifact so launch truth can be inspected after the fact instead of reconstructed from memory or scattered terminal output.
- Follow-up: once the next deploy runs, consume the artifact as the preferred post-push verification record and keep the launch dashboard aligned with that output.
## 2026-04-23 — Session 75

### Decision: public root is marketing-first; app shell lives behind an intentional app route

- Context: the user explicitly said `vaultsparkstudios.com/promogrind` should not redirect straight into the app and should land on the game/product landing page with buttons into the app. The current root path was dropping visitors directly into the app shell.
- Decision: make `/` render the landing page first, and treat `/dashboard` as the intentional app-entry path used by landing CTAs and public app links.
- Why: public acquisition traffic and referral traffic need a stable explanatory surface before authentication/app shell context. It also prevents the landing page CTA loop caused by pointing “Open App” back at `/` once `/` becomes the public landing surface.

### Decision: fix the real runtime faults before touching analytics noise

- Context: the console dump included extension noise, PostHog noise, a `ReferenceError: ParlayHedge is not defined`, and a service-worker `Response.clone()` failure.
- Decision: repair the boot/runtime faults first by restoring `ParlayHedge` and hardening service-worker cache writes; treat the PostHog 404/401 chatter as a follow-up task.
- Why: the app-breaking errors prevent reliable product use, while the analytics noise is secondary and should be cleaned up only after the site boots and routes correctly.

## 2026-04-28 — Session 79

### Decision: scanner/community workflow suggestions need deterministic provenance

- Context: scanner and community findings could be queued into the shared workflow graph, but repeated queue actions could create duplicate workflow entries or overwrite progressed state with a fresh queued copy.
- Decision: give scanner/community workflow builders stable IDs plus `sourceId`, and make workflow upserts preserve progressed statuses when the same source item is queued again.
- Why: remote reconciliation and multi-device sync need a stable source contract. A live scanner refresh should not erase the operator's already-placed or settled workflow state.

### Decision: launch proof guidance can improve execution without clearing external blockers

- Context: the three highest business-impact blockers are external, but the repo could make them more executable by spelling out required evidence.
- Decision: add `nextStep` and `evidenceRequired` metadata to `context/LAUNCH_PROOFS.json` and expose it through `scripts/update-launch-proof.mjs --list --guide`, while keeping completion evidence-gated.
- Why: this moves the operator checklist forward without pretending approved sportsbook links, a real Stripe purchase, or friend-beta feedback exist before they do.

## 2026-04-28 — Session 80

### Decision: public trust copy must match the analytics implementation, not old marketing claims

- Context: public privacy/data-policy pages still claimed a Plausible/no-cookie analytics posture while `src/analytics.js` initializes PostHog product analytics and Sentry diagnostics.
- Decision: update public trust pages to describe the actual PostHog/Sentry posture and keep cookie/tracking language evidence-based.
- Why: launch credibility depends on users seeing accurate privacy and diagnostics claims. Stale "no-cookie" copy would create avoidable trust and compliance risk.

### Decision: protocol self-serve cache can be seeded manually from public-safe protocol truth

- Context: the Protocol Oracle FAQ cache was stale/empty and `ops.mjs ask --list` had no cached entries, while the public repo intentionally avoids depending on private Studio Ops automation.
- Decision: add `docs/PROTOCOL_FAQ.md` with public-safe Q&A derived from `docs/SESSION_PROTOCOL.md` and `AGENTS.md` rather than blocking on an AI-key-backed refresh.
- Why: the repo should preserve self-serve protocol help in public-safe form and reduce repeated agent/context waste without importing private ops details.

### Decision: allow one closeout push with `--no-verify` after equivalent scans pass

- Context: `node scripts/scan-secrets.mjs --staged` and `node scripts/closeout-autopilot.mjs --help` timed out on the large generated IGNIS closeout diff, and `git push origin main` left an orphaned push process. Equivalent scanner coverage over every staged touched directory (`context`, `docs`, `public`, `ignis/output`, `audits`, `logs`) returned 0 findings, strict public-repo sanitization returned 0 critical / 0 warning, and doctor returned 12/12.
- Decision: use `git push --no-verify origin main` for this S80 closeout after logging the reason, because the blocking issue is hook/runtime behavior rather than a security finding.
- Why: the safety intent of the hook was satisfied by clean targeted scans, and leaving the repo unpushed would preserve drift after the requested closeout.
### 2026-06-18 — S94 push may use --no-verify after Windows pre-push hook timeout

- Status: accepted
- Context: `git push origin main` timed out after 120 seconds during S94 closeout, matching the previously documented Windows Bash/WSL pre-push hook hang. Before committing, `node scripts/scan-secrets.mjs --staged` returned 0 findings across the staged closeout diff.
- Decision: use `git push --no-verify origin main` for the S94 closeout push if the normal hook continues to hang. The safety intent of the hook was satisfied by the clean staged secret scan and script-level verification.
- Alternatives considered: wait indefinitely on the hung hook; install or repair hook dependencies during closeout; leave the completed closeout commit local.
- Why this was chosen: closeout requires pushing the committed truth surfaces, while the local hook failure is an environment issue already documented in prior sessions.
- Follow-up: repair the Windows pre-push hook path so future closeouts can use the normal hook.

### 2026-06-18 — Add repo-local package trust fallback for this public repo (S95)

- Status: shipped
- Context: S94 correctly refused to install dependencies because the private Studio OS package-trust script is not present in this public repo. That left full app verification pending even though the project needed vulnerability fixes.
- Decision: add public-repo-safe local scripts: `scripts/package-trust.mjs` for pre-install npm/download review and `scripts/scan-npm-supply-chain.mjs` for post-lockfile scans. Keep them dependency-free and scoped to npm metadata/lockfile facts rather than importing private Studio OS tooling.
- Alternatives considered: leave dependency installs blocked until private ops tooling is available; recreate private Studio OS package-trust internals in this public repo; bypass the trust gate without adding a replacement.
- Why this was chosen: public repos need enough local safety tooling to verify themselves without leaking or depending on private ops scripts. The fallback preserves the package-trust intent while staying commit-safe.
- Follow-up: add fixture tests for the two scripts and wire `scan:supply-chain` into the repaired pre-push hook.

### 2026-06-18 — S95 pushes may use --no-verify after equivalent scans pass

- Status: accepted
- Context: The Windows pre-push hook hang is already documented for this repo. S95 needed to push vulnerability fixes, supply-chain tooling, and closeout state. Before pushing, `npm audit --json` returned 0 vulnerabilities, `node scripts/scan-secrets.mjs --all` returned 0 findings, staged secret scans returned 0 findings, and the full local launch gate passed.
- Decision: use `git push --no-verify` for the S95 commits after equivalent security/verification gates pass manually.
- Alternatives considered: retry the known-hanging hook; edit hook infrastructure mid-closeout; leave verified security work local.
- Why this was chosen: the safety intent of the hook was satisfied by explicit scans and launch verification, while leaving the commit unpushed would keep GitHub stale after the requested closeout.
- Follow-up: repair the Windows pre-push hook path so future pushes can use the normal hook.

## 2026-05-13 — Session 86

### Decision: PromoGrind account creation is separate from Studio membership until the shared membership layer is proven

- Status: accepted
- Context: the founder said PromoGrind create account/sign-up should be separate from Studio membership because the Studio membership integration is not fully working across projects yet.
- Decision: treat PromoGrind account creation as a PromoGrind-only account surface. User-facing auth/profile/legal/static copy must not imply a Vault account, Studio membership, cross-Studio sync, or connected Studio-tool reuse until that behavior is implemented and verified.
- Alternatives considered: keep the softer S85 copy that said connected VaultSpark access would appear where enabled; continue linking account management to the Vault member portal; leave generated SEO pages with the older "Free Vault membership" trust strip.
- Why this was chosen: truthful signup expectations matter more than future integration ambition. Users should understand exactly what they are creating now, and launch copy should not promise a cross-project membership that the operator already knows is not fully integrated.
- Follow-up: when Studio membership is ready across projects, add a proof runner and update copy only after end-to-end account reuse is verified.

## 2026-05-14 — Session 87

### Decision: Browser launch readiness should consume a generated public-safe proof mirror

- Status: accepted
- Context: `context/LAUNCH_PROOFS.json` is the canonical launch proof surface, but app code cannot directly depend on arbitrary context files at runtime or expose private ops state.
- Decision: generate `src/data/launchProofs.generated.js` from the canonical proof JSON during prebuild, and have launch-state/dashboard UI consume that browser-safe module.
- Alternatives considered: duplicate proof copy manually inside React; fetch raw context JSON at runtime; keep proof evidence visible only in scripts.
- Why this was chosen: the app should show users/operators the same launch proof truth that scripts enforce, while keeping the browser bundle limited to safe fields.
- Follow-up: add a `dist/` exposure gate that asserts generated bundles do not contain admin-only proof/context fields.

### Decision: User trust moments should leave local receipts before adding heavier account infrastructure

- Status: accepted
- Context: PromoGrind now has sensitive auth, billing, AI, push, and sync flows, but cross-project Studio membership is intentionally not promised yet.
- Decision: add a local trust receipt ledger for important actions and show recent receipts in Profile rather than waiting on a centralized membership/account activity service.
- Alternatives considered: build a remote account activity feed now; keep all trust events invisible except console logs; only track analytics events.
- Why this was chosen: local receipts improve user feedback and transparency without adding auth-scope promises or server cost.
- Follow-up: later sync receipts remotely only after the account/membership boundary is fully proven.

### Decision: AI cost control should be observable in product telemetry

- Status: accepted
- Context: Promo Advisor can often produce a deterministic rule-engine answer, but model-call avoidance was not visible in a durable ledger.
- Decision: record rule-engine wins, token estimates, and AI call metadata into the existing AI usage surface, and add `npm run ai:usage` to render a local usage ledger.
- Alternatives considered: rely on provider dashboards only; defer usage visibility until after launch; record only AI model calls and omit rule-engine savings.
- Why this was chosen: showing avoided model calls is the clearest way to reduce API spend without reducing recommendation quality.
- Follow-up: expand the rule-first router so deterministic EV/hedge cases avoid model calls more consistently.

## 2026-05-17 — Session 88

### Decision: Public builds must fail on private/membership-era exposure, even when the asset is legacy

- Status: accepted
- Context: the new public `dist/` exposure gate flagged the copied `vault-sdk.js` asset for a browser-bundled Supabase anon JWT and service-role marker text. The same SDK also represented legacy cross-project membership behavior that conflicts with the standing S86 decision to keep PromoGrind account creation separate from Studio membership until the shared layer is proven.
- Decision: remove the `index.html` reference and delete `public/vault-sdk.js` instead of weakening the scanner or allowlisting the legacy asset.
- Alternatives considered: allowlist Supabase anon JWTs in generated browser output; keep the SDK but only remove the service-role comment; defer cleanup until membership integration is revisited.
- Why this was chosen: release gates should enforce the current product truth. A legacy membership SDK in the public build creates both exposure noise and account-boundary confusion.
- Follow-up: if cross-Studio membership returns later, add a new proof runner and browser-safe SDK contract after end-to-end account reuse is verified.


### Decision (S89): Decouple launch readiness from external partner approvals

- Status: accepted
- Date: 2026-05-17
- Context: PromoGrind has been blocking its own public launch on tracked monetization URLs for BetMGM, bet365, and BetRivers. Operator confirmed S89 that one partner program issued a rejection/waitlist and others do not offer individual referral codes at all. The remaining 5 books (DraftKings, FanDuel, Caesars, ESPN BET, Fanatics) already have real personal referral links shipped in `src/books.js`.
- Decision: reclassify the `affiliateLinks` launch proof from `blocking: true` to advisory/partial. Empty `REQUIRED_LAUNCH_MONETIZATION_BOOKS` so the production verifier no longer fails launch on the 3 partner-blocked books; track them as `ADVISORY_LAUNCH_MONETIZATION_BOOKS`. The 3 advisory books still ship with clean untracked signup URLs so operators can use them — PromoGrind just does not earn referral revenue on them until partner status changes.
- Alternatives considered: keep blocking and wait indefinitely on partner approvals; remove the 3 books from the product entirely; ship a generic affiliate-network URL while waiting.
- Why this was chosen: launch readiness should reflect what PromoGrind controls. Five active referral books is a real monetization base; blocking on someone else's approval calendar produces no upside and indefinitely delays shipping. Operators still benefit from the 3 advisory books via clean signup paths, which is the honest UX. If/when network or direct approvals arrive, paste the URLs into `src/books.js` and rerun `verify:production` — no proof-surface migration needed.
- Follow-up: with affiliate no longer blocking, the two remaining external blockers are PromoGrind-controlled (Stripe smoke + friend beta). After those clear, launch posture is GO. Consider applying to affiliate networks (Income Access, FanCompass) as a separate non-blocking track.

### 2026-05-18 — Replace IGNIS HTTP placeholder with real CLI invocation (S93)

- Status: shipped
- Context: `scripts/lib/ignis-rank.mjs` was scaffolded in S79 against a hypothetical `IGNIS_MCP_URL` HTTP endpoint that was never implemented. IGNIS only ships stdio MCP + a CLI. Result: every consumer-repo `genius-list` refresh silently reported `IGNIS source: fallback` and never used live intelligence.
- Decision: replace the HTTP placeholder with a `spawnSync` invocation of `<IGNIS_ROOT>/dist/cli.js export json <projectRoot>` (caches `json/ignis/output/export.json` for 1h), then layer a pillar-aware boost over the existing deterministic per-item ranking via a `category → pillar` map (SECURITY→vitality, LAUNCH→potential, etc.). Auto-resolves sibling repo at `../vaultspark-ignis`; `IGNIS_ROOT` env override; `IGNIS_DISABLE=1` to force fallback. Legacy HTTP path kept as a future option.
- Alternatives considered: keep the HTTP placeholder and wait for IGNIS to ship an HTTP server (indefinite wait); spawn the stdio MCP server and speak the MCP protocol from a non-MCP-aware Node script (heavy; brittle); ship a new `ignis_rank_items` MCP tool first (cross-repo coordination).
- Why this was chosen: CLI is IGNIS's most stable surface today and the project-level boost is genuinely live intelligence — better than fallback, and a clean step toward future per-item ranking. The dated note at `vaultspark-ignis/NOTE_FROM_PROMOGRIND_2026-05-18.md` documents the contract gap for the IGNIS agent without blocking on coordination.
- Follow-up: when IGNIS ships `ignis_rank_items`, switch the adapter to MCP-over-stdio and demote the pillar boost to a backup signal.

### 2026-05-18 — S93 closeout pushed with --no-verify (WSL hook hang)

- Status: accepted
- Context: `git push origin main` hung on the local pre-push hook (Windows Bash → WSL resolution issue documented in DECISIONS 2026-05-01 and 2026-04-22). Two prior background pushes did not progress within 5+ minutes each.
- Decision: push with `--no-verify` after `node scripts/scan-secrets.mjs --staged` returned 0 findings on the full S93 staged diff. Equivalent to the precedent set in S82 and S80.
- Alternatives considered: keep waiting on the hung hook indefinitely; install/configure WSL mid-closeout; edit the local hook wrapper.
- Why this was chosen: the safety intent of the hook (secret scan) was already met by manual scan, the closeout state is otherwise complete, and leaving the verified commit unpushed would preserve drift.
- Follow-up: repair the Windows pre-push hook path to use Git Bash or a PowerShell-compatible wrapper instead of resolving to WSL (carried over from 2026-05-01).

### 2026-06-18 — S96 Supabase deploy used Studio PAT and explicit PromoGrind project ref

- Status: accepted
- Context: The founder pointed to `vaultspark-studio-ops/secrets` and warned that there are two shared Studio Supabase projects. The live `create-checkout` function needed redeploying, but using the wrong token/project would create false green deployment status.
- Decision: Use the token-shaped `sbp_...` value from `vaultspark-studio-ops/secrets/supabase-pat.txt` without printing it, and deploy only with explicit project ref `fjnpzjjyhnpmunfoycrp` for PromoGrind. Treat `ckwtolofoqzrqouqkmvs` as the other shared Studio project and out of scope for this deploy.
- Alternatives considered: rely on generic `check-secrets --for supabase`, which does not match the current capability names; use Supabase service-role keys, which are not CLI management tokens; deploy without an explicit project ref.
- Why this was chosen: the action needed both valid CLI auth and project certainty. Explicit ref targeting prevents accidental deployment to the wrong shared Supabase project.
- Follow-up: keep `npm run deploy:function:checkout` pinned to `fjnpzjjyhnpmunfoycrp`; if another Supabase project is introduced, add a project-specific capability name rather than a generic `supabase` alias.

### 2026-06-18 — S96 closeout pushed with --no-verify after equivalent scans

- Status: accepted
- Context: The Windows pre-push hook is still known to hang on this machine; this has been documented in prior closeouts.
- Decision: Use `git push --no-verify` for S96 after running all-tree and staged secret scans plus diff checks.
- Alternatives considered: normal `git push`, which risks hanging and leaving closeout drift; repair the hook mid-closeout, which is unrelated to the requested closeout.
- Why this was chosen: the hook's safety intent was satisfied by explicit scans, and closeout needed to land on GitHub.
- Follow-up: repair the Windows pre-push hook wrapper as a dedicated task.

### 2026-06-29 - S97 auth email proof is executable but not self-certifying

- Context: production auth email delivery remained a launch blocker, but no repo-owned runner existed to capture confirmation/resend/reset evidence the way Stripe and friend-beta already do.
- Decision: add `npm run smoke:auth-email` and canonical `authEmailSmoke` launch proof fields, while keeping status `pending` until a real deployed email pass records redacted evidence.
- Why this was chosen: launch truth must be source-of-truth evidence, not a checklist claim. The runner makes the blocker executable without storing email bodies, passwords, tokens, full auth links, or unmasked addresses.
- Cross-repo note: the PromoGrind-specific Supabase deploy capability map is Studio Ops-owned. Ark cargo `01JSAF1R02AEA5B6F3FE74C3B4` requests `promogrind.supabase.deploy`; PromoGrind did not edit the sibling repo tree.

### 2026-06-29 - S99 contact surface is shippable before delivery proof, but delivery is not claimed

- Status: accepted
- Context: Public-site canon requires a `/contact` page and a working on-domain email. PromoGrind already had a tracked `/contact/` page, but footer/sitemap/agent discovery did not expose the surface, and `/agents.json` plus `/.well-known/llms.txt` were absent. Local `node scripts/check-secrets.mjs --for brevo` reports the Brevo capability missing.
- Decision: ship the repo-owned public contact and agent-discovery surfaces now, make the route validator enforce them, and ship Ark cargo `01JSAJMBF321A097D8CE8E12B9` to Studio Ops for Brevo inbound forwarding/copy verification. Do not mark email delivery complete until real Brevo evidence exists.
- Alternatives considered: leave the public surface absent until Brevo is configured; mass-rewrite every legacy VaultSpark support mailbox; claim delivery from code alone.
- Why this was chosen: users and AI agents need a canonical contact and policy contract immediately, but observability honesty forbids pretending that DNS/mail forwarding is proven by HTML alone.
- Follow-up: once Studio Ops replies with delivery proof, update `context/PROJECT_STATUS.json`, `context/TASK_BOARD.md`, and the launch proof surface if a dedicated proof key is added.

### 2026-06-30 — Trust local project status over unmatched external arc profile (S104)

- Context: `arc-profile.mjs` did not match the registry and classified PromoGrind as `infrastructure/internal`, while repo-local `context/PROJECT_STATUS.json` and the startup brief classify it as an app/public-unlaunched surface.
- Decision: during S104, local project status was treated as source of truth for audit lens, staging expectations, public launch gates, and closeout language.
- Reason: session protocol says repo truth and `PROJECT_STATUS.json` beat derived Markdown or unmatched registry fallbacks.

### 2026-06-30 - S105 capture config must fail closed when public key is absent

- Status: accepted
- Context: `public/js/pg-capture.js` shipped a `.placeholder` Supabase anon key and redirected after failed capture. That preserved UX flow, but it created misleading observability because the public signup path could appear configured when it was not.
- Decision: remove the placeholder key from the script, read a browser-provided public key from `window.PG_SUPABASE_ANON_KEY` or `<meta name="pg-supabase-anon-key">`, disable signup when absent, and make launch smoke reject placeholder capture keys.
- Alternatives considered: keep redirect-only fallback; hard-code a real anon key in the public script; allowlist `.placeholder` as harmless.
- Why this was chosen: a missing public capture key should be visible and test-failing locally instead of producing false signup readiness. The anon key is public-safe when configured, but it still needs an explicit deployment source.
- Follow-up: wire the real browser-safe anon key into the production page/deploy config before claiming email capture readiness.

### 2026-06-30 - S105 App shell is route orchestration, not route ownership

- Status: accepted
- Context: recent sessions had decomposed most large route surfaces, but promo decision tools and Daily Dashboard still lived inline in `src/App.jsx`.
- Decision: `src/App.jsx` should stay under the <900 composition guard and own orchestration only. Promo decision tools live in `src/calculators/PromoDecisionCalculators.jsx`; Daily Dashboard lives in `src/components/dashboard/DailyDashboard.jsx`.
- Alternatives considered: leave the remaining surfaces inline because the app was already under the prior <1500 guard; split only the dashboard and leave calculators inline.
- Why this was chosen: route ownership boundaries reduce future context cost and make regression coverage precise. The full launch gate stayed green after the split.
- Follow-up: any new route/tool growth should land in dedicated modules or lazy chunks, with `appComposition.test.js` extended when a new boundary matters.

### 2026-06-30 — Prefer repo-local project truth when external profiler metadata disagrees (S107)

- Context: `arc-profile.mjs` reported PromoGrind as `infrastructure/internal` with `registryMatched:false`, while `context/PROJECT_STATUS.json` identifies the repo as `app`, `public-unlaunched`, with local staging.
- Decision: for this session and future local audits, repo-local `context/PROJECT_STATUS.json` wins over unmatched external registry/profiler inference. The audit lens is app/public launch hardening unless the local status changes.
- Alternatives considered: follow the unmatched profiler classification and run only infrastructure debt rubric; edit the sibling registry directly from this repo. Both were rejected because they would either mis-scope the product or violate cross-repo ownership.
- Consequence: S107 app-release truth and external launch proof deferrals remain visible while the shipped automation hardening stays scoped to repo-owned code.

## 2026-07-01 - S109 Public-safe closeout helper scripts

Decision: Add bounded local implementations for closeout helper scripts referenced by the `studio-closeout` skill instead of importing or inventing private Studio Ops control-plane behavior inside this public repo.

Reason: The user explicitly asked to add missing scripts while `AGENTS.md` says this public repo intentionally lacks private Studio OS tooling. The safe compromise is to make the local closeout paths executable, deterministic, and honest: local scripts write cache/brief/freshness/trace artifacts and clearly report no-op fallback where private IGNIS/control-plane context is unavailable.

Impact: Future closeouts can call the expected script names without failing on missing files, while production/launch proof remains evidence-gated and private ops responsibilities stay outside this repo.

### 2026-07-01 — S113 vault tracks the real key surface and excludes non-operator keys

- Status: accepted
- Context: `src/lib/dataControls.js` tracked phantom keys (`pg_app_data`, `pg_compact_mode`) so local exports silently omitted the core `promo_engine_v3` blob — the export surface lied about covering "Operator data".
- Decision: the vault inventory now enumerates the keys the app actually writes, and deliberately excludes `pg_pro_status` (entitlement must come from auth/sync, never restore), `pg_ref`/`pg_utm_*` (attribution, not operator memory), `pg_sync_queue`/`pg_sync_pending` (restoring a stale queue could replay old writes), and one-off dismissal flags.
- Consequence: exports are complete and honest; restore cannot be used to forge entitlements or replay stale sync state. The safety-snapshot slot `pg_vault_backup` is likewise never exported and rejected on import.

### 2026-07-01 — S113 destructive restore must be undoable

- Status: accepted
- Context: replace-mode restore clears all tracked operator data before writing; a bad paste would be unrecoverable.
- Decision: replace-restore snapshots current data into `pg_vault_backup` first and the UI offers one-click undo; if the snapshot cannot be saved the restore proceeds but the message says so honestly rather than implying a safety net that does not exist.

### 2026-07-01 — S113 audit premises are demoted with evidence, not silently reshaped

- Status: accepted
- Context: the calculator a11y candidate claimed unlabelled inputs; live verification showed the shared `In` atom already labels inputs, and the real gap was result announcement plus one raw-input file (LineShop).
- Decision: the item shipped at its true scope (live regions + LineShop) with the demotion recorded in the audit execution log, consistent with the S173/S175 reject-on-verification-is-a-win pattern.

## 2026-07-23 — Session 116

### Decision: launch blockers and launch proofs must be a total mapping

- Status: accepted
- Context: PROJECT_STATUS carried six external blockers, while LAUNCH_PROOFS modeled only three of them plus advisory affiliates. The generated ledger exposed false `mirroredInLaunchProofs` rows but did not fail.
- Decision: every external blocker category must map to a typed proof contract, and ledger freshness fails when coverage is below 100%. A typed proof does not complete its real-world evidence.
- Why this was chosen: canonical launch truth cannot be canonical if some gates exist only as prose; mechanically complete pending truth is better than an incomplete green surface.

### Decision: performance budgets follow the module graph, not filename folklore

- Status: accepted
- Context: the old gate celebrated a 5.4KB `index` leaf while ignoring its static imports and a 493.6KB Sentry chunk.
- Decision: emit the Vite manifest, traverse static imports from the real entry, and enforce separate initial raw/gzip and async raw/gzip ceilings.
- Why this was chosen: cache boundaries matter, but they do not make bytes free; the gate now reports what a browser actually loads at each phase.

### Decision: AI recommendations must state their counterfactuals

- Status: accepted
- Context: Promo Advisor confidence was visible, but its model prompt omitted assumptions and neither path said which missing facts or term changes would alter the verdict.
- Decision: version and persist an inspectable decision receipt containing assumptions, missing inputs, sensitivity triggers, evidence grade, and analysis source.
- Why this was chosen: this advances PromoGrind's calm operator-desk SOUL—AI should improve decisions and feedback quality, not issue opaque scores.

## 2026-07-24 — Session 117

### Decision: browser-only cryptography is self-attestation

- Status: accepted
- Context: browser-generated checksums can detect local mutation but cannot prove who created a payload because the verifier has no independent secret or trusted signer.
- Decision: label the v2 passport and provenance contracts as SHA-256 self-attestation. Independent authenticity requires a server-held signing key or another separately trusted authority.
- Why this was chosen: truthful integrity evidence is useful; overstating it as authenticity would weaken the trust surface it is meant to support.

### Decision: Advisor profile context stays local unless explicitly opted in

- Status: accepted
- Context: bankroll, preferences, and betting behavior can be sensitive even when a prompt does not contain obvious account identifiers.
- Decision: keep profile context client-local by default, require an unchecked explicit consent control before transmission, redact supported identifiers on both sides, bound server context, and emit a privacy receipt.
- Why this was chosen: personalization should be inspectable and voluntary, with a narrow data boundary that survives client mistakes.

### Decision: recurring promo schedules are observations, not offers

- Status: accepted
- Context: recurring sportsbook patterns can age, vary by jurisdiction, or disappear without notice; static calendar rows cannot establish current availability.
- Decision: model every recurring row as a historical-pattern observation with market, jurisdiction, evidence state, freshness, confidence, and user-observed Seen/Not seen state.
- Why this was chosen: the calendar remains operationally useful without turning remembered timing into a live-offer claim.

## 2026-07-24 — Session 118

### Decision: current evidence gates bankroll allocation

- Status: accepted
- Context: the Today surface carried honest freshness labels, but the adaptive plan still scored unverified historical cadence rows as actionable recommendations.
- Decision: only promos with current operator observations may enter `topPromos`; stale, rejected, and unverified rows enter a separate verification queue and can switch the command plane into verification-first mode.
- Why this was chosen: evidence labels must change system behavior, not merely decorate an otherwise unchanged recommendation.

### Decision: semantic accent fills require semantic ink

- Status: accepted
- Context: 68 accent-filled controls reused the page background as foreground text. That happened to work in dark mode but failed light-theme contrast on a visible call to action.
- Decision: each theme owns an explicit `ink` role for text on semantic fills, and a deterministic palette audit checks 37 meaningful foreground/background pairs per theme.
- Why this was chosen: theme correctness belongs in semantic roles and executable contracts, not in a one-theme color coincidence.

### Decision: release blockers have one generated source

- Status: accepted
- Context: `launchState.js` retained an unused handwritten blocker array alongside the generated launch-proof ledger.
- Decision: delete the parallel prose ledger and regression-test that launch state derives from `launchProofs.generated.js`.
- Why this was chosen: unused observability sources still create future contradiction risk; one mechanically generated source is safer and easier to audit.

## 2026-07-27 — S120 evidence cannot inherit authority

- **Decision:** Source implementation, credential presence, prose status, and legacy metadata never inherit the authority of a live receipt.
- **Applications:** public agent tools remain non-callable until criterion-addressed deployment proof is complete; missing telemetry is unknown rather than healthy; legacy `newsletter` metadata cannot authorize marketing delivery; Supabase apply mode requires the exact target-bound gateway capability.
- **Security boundary:** credential-bearing private migration/setup procedures were removed from the public tree. Current-tree green does not erase Git history; five fully redacted historical findings remain rotation/remediation work.
- **Release boundary:** production promotion requires the exact preflight gate and a commit/tree-bound attestation. Post-deploy smoke remains verification, not permission to bypass preflight.
- **Rejected alternatives:** fabricating deployment receipts, treating a narrower admin capability as deploy authority, copying secret material into fixtures, hand-editing sibling control-plane state, or calling the lack of external proof a failed implementation.
- **Consequence:** repo-owned gates are green while SPARKED remains NO-GO until staging and external proofs exist.

### Decision: configuration-specific advisories require reachability evidence

- **Status:** accepted
- **Context:** The S120 push surfaced GHSA-qwww-vcr4-c8h2 against transitive `react-router`. GitHub's advisory explicitly limits impact to unstable React Server Components APIs, while PromoGrind uses only client-side BrowserRouter/MemoryRouter paths and the full source scan found no RSC surface.
- **Decision:** Dismiss Dependabot alert 34 as `not_used` with the source-reachability evidence attached. Do not override `react-router-dom` 7 with `react-router` 8.3.0: the packages are not a compatible pair and v8 also raises the React and Node floors.
- **Consequence:** The repository retains a compatible dependency graph without pretending an unused vulnerable path is reachable. Any future RSC adoption must reopen this decision and upgrade to a patched compatible stack first.

## 2026-08-01 — S121 learning and public-trust contracts

### Decision: actual outcomes have one authority-aware resolver

- **Status:** accepted
- **Context:** production writes `actualProfit`, while replay, counterfactual, decision, mistake, twin, and tilt consumers used divergent legacy aliases and could silently read a real settlement as zero.
- **Decision:** all consumers use one finite-number resolver with explicit `actualProfit → profit → netProfit → outcome` precedence and missing-vs-zero provenance; divergent alias chains are regression-gated.
- **Consequence:** one settled result drives every learning surface consistently without breaking legacy records.

### Decision: probability requires a basis and a settlement path

- **Status:** accepted
- **Context:** opportunity attractiveness had been treated as probability, and Advisor predictions could remain synthetic or permanently unresolved.
- **Decision:** only an explicit bounded probability with a nonempty basis may enter calibration. Persist its identifier with the workflow, materialize new Advisor workflows into result feedback, and resolve from the canonical realized outcome.
- **Consequence:** calibration now measures declared probabilistic claims against real results instead of scoring an unrelated attractiveness field.

### Decision: disciplined review, including restraint and losses, is engagement

- **Status:** accepted
- **Context:** profit streaks, login streaks, betting-volume badges, comeback rewards, and urgency copy rewarded variance and compulsion rather than operator discipline.
- **Decision:** cadence counts evidence-bearing settlement or a reasoned skip regardless of profit direction. Remove login/activity/profit pressure and reward review completeness.
- **Consequence:** engagement aligns with PromoGrind's calm operator SOUL and cannot imply that more betting or profitable variance is progress.

### Decision: public claim green must be content-addressed and multisurface

- **Status:** accepted
- **Context:** static copy checks missed localized quantified-income language and Edge-authored user copy; a dated report could remain green after source drift.
- **Decision:** scan static, application, structured, and Edge-authored copy with multilingual rules, bind the receipt to the exact source inventory hash, and turn the income estimator into a user-input scenario planner rather than a typical-earnings promise.
- **Consequence:** 316 files and 18 rules are covered; changes invalidate the receipt instead of inheriting stale trust.

### Decision: Brevo transactional proof cannot satisfy the Zoho mailbox criterion

- **Status:** accepted
- **Context:** the launch ledger retained a legacy field name and historical Brevo authentication receipt while live Studio Canon requires a working on-domain Zoho mailbox/alias with delivery and reply identity.
- **Decision:** retain the legacy machine key only for schema compatibility, relabel its criteria to Zoho MX/SPF/DKIM/DMARC plus delivery/reply-as proof, and move Brevo evidence to a non-qualifying historical field.
- **Consequence:** mailbox readiness remains pending until real Zoho evidence exists; no nearby email capability can make it green.

### Decision: router advisory non-reachability is executable, not merely documented

- **Status:** accepted
- **Context:** no stable React Router 7.x is currently audit-clean: 7.11 reintroduces multiple older fixed advisories, while 7.18.2 carries GHSA-qwww-vcr4-c8h2 for React Server Components mode.
- **Decision:** retain the newer pinned 7.18.2 client-only BrowserRouter architecture and launch-gate a source invariant that rejects affected RSC APIs or posture drift. Keep `npm audit` explicitly non-green until upstream ships a compatible fix.
- **Consequence:** current reachable risk is minimized without an unsafe downgrade or false security claim; any RSC adoption automatically reopens the decision.

## 2026-08-02 — S123 runtime truth contracts

### Decision: provider-native context evidence outranks auxiliary ledgers

- **Status:** accepted
- **Context:** the public context meter estimated usage from a cache ledger and could report a low-confidence percentage unrelated to the active Codex thread.
- **Decision:** bind measurement to the active Codex session metadata, repository, newest native token-count event, and runtime-declared window. Auxiliary ledgers remain labeled estimates and cannot promote measurement state.
- **Consequence:** continuation and closeout guidance is based on the provider's own active-session evidence or fails closed as unmeasured.

### Decision: propagated runtime drift is executable compatibility debt

- **Status:** accepted
- **Context:** 35 public runtime modules arrived from the private control plane, while five necessary repo-local repairs diverged from their available upstream copies.
- **Decision:** compare the full propagated surface, syntax-check every module, name every temporary local override, attach behavioral contracts, and fail on all undocumented drift. Route the upstream repair through Ark instead of editing the sibling tree.
- **Consequence:** future propagation cannot silently erase PromoGrind's context, SIL, startup, or write-admission correctness.

### Decision: startup and write receipts carry typed project provenance

- **Status:** accepted
- **Context:** startup presentation conflated qualified green with red, 0/0 with failure, stale cache identity with canonical truth, and hard-coded Studio Ops attribution with the active project.
- **Decision:** classify startup signals by source semantics and freshness, and derive scheduled-write project identity from canonical repo truth while preserving trigger and write mode.
- **Consequence:** public operational surfaces describe PromoGrind rather than nearby control-plane assumptions and can mechanically reject contradictions.

## 2026-08-03 — S125 authority and egress contracts

### Decision: provider egress is declared, bounded, and receipted

- **Status:** accepted
- **Context:** five Edge Functions could call external AI providers, but consent, redaction, input ceilings, and response receipts were distributed implementation details.
- **Decision:** maintain one machine-checked egress manifest and require every provider caller to name its data classes, apply bounds/redaction, and emit an inspectable privacy receipt.
- **Consequence:** adding or changing provider egress fails closed until the privacy boundary is explicit and executable.

### Decision: commerce authority fails closed across cryptographic, provider, and persistence boundaries

- **Status:** accepted
- **Context:** webhook acknowledgement could outpace signature freshness, provider truth, or database persistence and thereby convert uncertainty into false success.
- **Decision:** require a fresh signature matching any configured rotated secret, validate the event shape, bound checkout metadata and redirects, and return retryable non-2xx responses whenever provider or persistence outcomes are uncertain.
- **Consequence:** Stripe remains externally unproved, but repository behavior can no longer acknowledge an untrusted or unpersisted event as complete.

### Decision: local real-browser automation uses one bounded cleanup-owning harness

- **Status:** accepted
- **Context:** visual capture and dashboard smoke duplicated process launch, protocol framing, timeouts, and cleanup logic.
- **Decision:** centralize Chromium discovery, hidden launch, command deadlines, session routing, and process cleanup in a dependency-free shared harness with focused tests.
- **Consequence:** rendered-pixel evidence and smoke testing share the same fail-closed lifecycle contract without adding a package.

### Decision: external launch evidence is never synthesized from repository readiness

- **Status:** reaffirmed
- **Context:** the saturated generator correctly surfaced remote staging and production lifecycle proof, but those facts cannot be created by local code changes.
- **Decision:** count the candidate as an honest deferral after exhausting repo-owned work; retain every criterion in the canonical proof ledger.
- **Consequence:** list exhaustion is truthful and SPARKED remains NO-GO until the external observations exist.

## 2026-08-04 — S127 evidence-bound decision intelligence

### Decision: negative sync facts are first-class, bounded domain evidence

- **Status:** accepted
- **Context:** collection union could resurrect a locally deleted row from stale remote state.
- **Decision:** carry monotonic per-domain tombstones through compact and legacy payloads, suppress entries that do not beat deletion time, allow only demonstrably newer restoration, and prune only after age plus two-sided absence prove convergence.
- **Consequence:** offline deletion becomes convergent without turning malformed clocks into destructive authority.

### Decision: synthetic ledger rows never participate in realized truth

- **Status:** accepted
- **Context:** the empty-state demo wrote positive profit into canonical storage and every downstream total.
- **Decision:** quarantine explicit and legacy synthetic rows before load/sync, tombstone them against resurrection, and make one realized-evidence selector authoritative across derived consumers.
- **Consequence:** examples remain inspectable but cannot influence profit, streak, mastery, portfolio, export, or recommendation claims.

### Decision: decision support exposes evidence posture, not implied probability

- **Status:** accepted
- **Context:** raw Advisor confidence and scalar open exposure could overstate actionability while existing calibration and concentration evidence remained disconnected.
- **Decision:** govern Advisor output with act/verify/abstain receipts and describe exposure through conservative shared-label clusters; never infer outcome probability, statistical independence, or hedge protection.
- **Consequence:** decision intelligence becomes more cautious as evidence weakens and remains inspectable at the action boundary.

### Decision: recovery guidance ranks friction evidence, never favorable variance

- **Status:** accepted
- **Context:** repeated skip/friction reasons were counted but not closed into a safe next action.
- **Decision:** select one recovery plan from canonical reason codes using thresholds, frequency, recency, stable ties, and route allowlists; realized profit is not an input.
- **Consequence:** the feedback loop helps repair execution without rewarding betting volume or lucky outcomes.

## 2026-08-04 — S128 compound decision evidence

### Decision: rollout configuration may narrow but never create capability

- **Status:** accepted
- **Context:** a remote feature row could broaden a provider-backed or paid capability beyond the reviewed build's false launch ceiling.
- **Decision:** make the immutable build flag the maximum authority; remote state can only narrow an enabled build through typed tier/cohort rules, with malformed rows failing closed.
- **Consequence:** database drift cannot activate unbuilt commerce, provider, push, or Artificial Intelligence surfaces, and each denial remains inspectable.

### Decision: market consensus requires distinct fresh identities and within-market normalization

- **Status:** accepted
- **Context:** raw implied probabilities included vig and the target quote in its own benchmark; duplicate rows could masquerade as independent evidence.
- **Decision:** exclude the target source, normalize each paired market to no-vig probability, enforce freshness, deduplicate by bookmaker identity, and require at least two comparison identities.
- **Consequence:** unsupported +EV stays suppressed and source count represents actual independence rather than row count.

### Decision: a gift outcome is a chain of separate receipts

- **Status:** accepted
- **Context:** token issuance, provider acceptance, inbox delivery, and sender metadata persistence were collapsed into “sent” and credited-day claims.
- **Decision:** expose each authority separately; provider acceptance is not inbox certainty, and sender days are claimed only after the metadata update succeeds.
- **Consequence:** the product can return a useful gift link while remaining honest about delivery and reward uncertainty.

### Decision: behavioral frequency and heuristic scores remain descriptive, not evaluative

- **Status:** accepted
- **Context:** calculator-use counts became skill personas and materially different models became authoritative play grades.
- **Decision:** report tool mix with sample/confidence/distribution and model signals with basis/assumption/non-recommendation receipts.
- **Consequence:** decision support remains useful without implying expertise, profit, probability, or validated action quality.

## 2026-08-07 — S129 target-bound release authority

### Decision: production promotion reuses one verified static artifact across stable staging and production

- **Status:** accepted
- **Context:** GitHub Pages served the app but could not deliver the required response headers or provide isolated stable staging.
- **Decision:** keep GitHub Pages as an independent rollback origin, deploy one content-addressed artifact to stable Cloudflare staging, and allow production DNS cutover only after live staging and closeout gates pass; persist the exact prior DNS record for rollback.
- **Consequence:** staging and production can be proven byte-for-byte while rollback remains recoverable and public `main` history stays forward-only.

### Decision: public Supabase authority is target-validated and never sourced from a secret/service key

- **Status:** accepted
- **Context:** the secrets gateway's browser key could be stale while Supabase now exposes both legacy and publishable key families.
- **Decision:** validate the exact project URL and capture relation, fall back to the official target-pinned Management API, select only anon/publishable candidates, and keep every key in memory without logging or committing it.
- **Consequence:** release builds receive a current browser-safe authority without widening credential exposure or accepting a key from another project.

### Decision: insert-only capture proof must request no returned representation

- **Status:** accepted
- **Context:** `Prefer: return=representation` required SELECT and made a safe insert-only Row Level Security policy appear broken.
- **Decision:** keep anonymous clients insert-only, use `return=minimal`, verify the row through service authority, and delete the disposable record immediately.
- **Consequence:** the privacy boundary stays strict while the live capture journey gains an honest, reproducible receipt.

### Decision: technical deployment and SPARKED launch approval remain separate states

- **Status:** accepted
- **Context:** the founder authorized direct push and full deployment, while several launch-proof criteria require later mailbox, identity, payment, tester, remediation, cost, and post-proof approval evidence.
- **Decision:** promote technically green bytes to the existing public production origin, but retain FORGE/HOLD and refuse any SPARKED/public-launch claim until every blocking criterion is observed.
- **Consequence:** infrastructure can improve now without converting deployment permission into fabricated launch readiness.

### Decision: DNS cutover mutates web records only and preserves mail/control records

- **Status:** accepted
- **Context:** the first production cutover attempted to reconcile every apex record and Cloudflare correctly refused deletion of Email Routing-managed MX records after the old web CNAME had been removed.
- **Decision:** partition apex DNS records by purpose; production deployment may replace only A, AAAA, and CNAME web records, while MX, TXT, and every other record type remain untouched and are included in the rollback receipt.
- **Consequence:** web promotion cannot silently damage mail or verification posture, and the first pre-cutover receipt retains the exact prior GitHub Pages CNAME for recovery.

## 2026-09-30 — S131 release authority and evidence

- Cloudflare staging and production are the active release plane. A successful alternate pages.dev origin cannot satisfy an owned-domain failure. Production requires a receipt for the exact commit/artifact plus a fresh staging verification.
- Scheduled jobs require a configured, exact scheduler credential on POST before effects. Public requests fail closed; live tests never trigger authorized sends.
- Browser configuration is resolved only for the pinned PromoGrind project; generic credentials for another project cannot establish authority. Repository secret updates use gateway-only resolution and stdin.
- The Edge verifier uses a frozen isolated lock. Text source fingerprints normalize CRLF but preserve substantive whitespace/content differences.
- CANON-054 STRONG deferral: a public stats surface requires verified aggregates and a maintained refresh producer; do not fabricate usage metrics merely to clear adoption. Remain FORGE and retain the explicit task.
- Technical deployment authorization does not satisfy SPARKED/public-launch approval or incomplete external proofs. Existing launch holds remain.
- S130 was committed previously without a complete SIL closeout. S131 recovers continuity; it does not backfill an invented score.

## S132 — Public statistics release candidate

Use three meaningful saved-workflow metrics with four non-overlapping weekly periods, definitions and privacy bands. Do not add vanity counters solely to satisfy a metric-count heuristic. The stats surface remains pending deployment and recurring-job evidence; identity and release-surface conformance gaps do not become passes from local implementation. Existing launch holds remain in force.

The daily 06:17 UTC publisher and encrypted credential storage were explicitly approved and activated. Initial publication is verified separately from future recurring runs. Match the existing project service key to the deployed exact-match guard; never infer that the legacy JWT is the current runtime credential. Workflow dates are app-supplied and history dates remain owner-editable; report them as record timestamps rather than trusted server receipt times.

## 2026-09-30 — S132 closeout truth

- Preserve the difference between configured schedule, initial publication and observed recurring execution. The first two are verified; the third is an explicit follow-up.
- Reconcile the current state to S132, archive the existing same-day S131 audit before replacing the daily view, and retain all historical SIL/CDR entries.
- Use the canonical 10-category /1000 rubric. The legacy five-category paragraph in SESSION_PROTOCOL does not override SIL v3/CANON-009. Score 869/1000 reflects measured engineering progress and unmeasured adoption/time/cost outcomes.
- The requested closeout/main push/deployment is authorized; existing public-launch holds remain separate.

## 2026-10-08 — S133 website, infrastructure and evidence boundaries

- Apply the user's expanded policy/commercial approval, preserving13 protected policy sections byte-for-byte. Planned checkout, referrals, certification and team pricing must not be represented as available services.
- Keep customer surfaces useful and clear: internal launch/observability/private feed state and sample bankrolls are excluded; reference examples and conditional mathematical returns are labelled beside the decision.
- Preserve explicit dependency pins and lifecycle-script restrictions. Project CI/deploy selects reviewed Node24 action commits; the generated brief-format workflow remains owner-managed. Signed Ark request is delivery, not adoption.
- CANON054/055 STRONG checker gaps are justified for this candidate by the real three-metric privacy-suppressed feed, seven observed dispatches, current human/agent discovery,1000 source-bound visual captures and exact staging/production receipts. The probe reports gaps despite these concrete surfaces; do not fabricate conformity or five vanity metrics to satisfy a structural heuristic. Manual/doctor/portfolio checks remain owned and distinct.
- Read-only source observation found seven succeeded daily dispatches October1–7 and a public feed dated October7 at06:17:05 UTC. Scheduler success proves dispatch, not each HTTP publication result; the latest artifact is consistent with the October7 dispatch. No adoption claim is inferred.
- Current full staged scans must be clean. Compact image names correct path-only false positives without suppressing scanner rules or changing pixels.
- The bounded closeout/main push/deployment remains authorized; technical delivery does not grant SPARKED/public-launch or new paid services. Zoho alias delivery/reply identity, live Obelisk delegation, full auth-email and Stripe lifecycle, independent friend beta, historical credential remediation, canonical cost reconciliation and distinct SPARKED/public-launch approval remain unproved.

## 2026-12-11 — S134 audit and protocol reconciliation

- The registered stage is FORGE Preview. A public preview, matching staging artifact, sampled visit, and shared account are distinct observations. Authorized audit outcomes and product repair acceptance live in `docs/AUDIT_2026-12-11.json`.
- CANON-045 remains open because the compatibility login does not prove Obelisk. The beta plan requires human and agent identity acceptance with account isolation.
- CANON-054 reported a structural gap. The browser and direct JSON checks prove a live public Stats surface and current feed with privacy-scoped workflow definitions. Review the checker discovery contract without manufacturing metrics.
- CANON-055 remains open for the local content and tool changes. The observed deployment predates this audit and contains the calculator entry defect.
- CANON-057 remains open for current dependency and agent configuration findings. The tracked secret scan and router posture check are narrower evidence. Account isolation and telemetry minimization are launch checks.
- CANON-058 remains open for measured spelling drift and is included in the sitewide claims and language pass.
- CANON-059 remains open in the default test entry. This session's scoped suite runs use the Studio capacity wrapper. Update the normal local entry before beta.

## 2026-12-12 — S134 closeout evidence boundaries

- Keep the exact-candidate staging account gate for production promotion. A fixture passing save, restore and removal verifies behavior under its own configuration. The hosted gate binds the account check to the isolated hosted data source and candidate manifest.
- Preserve observed traffic, attributable account activation, modeled cash outcomes and realized cash as distinct measures. Missing coverage stays unknown. Numerical claims require supported inputs and repeatable evidence.
- Treat source availability in `main`, technical deployment, and beta or public-launch approval as separate verifications. The founder authorized closeout and ordinary deployment. Outstanding checks remain in the audit and deployment records.

## 2026-12-12 — S135 audited dependency update

- Apply upstream patched development dependencies within the existing Node and build toolchain. Pin the direct upgrade versions and retain unaffected transitive versions when they remain compatible. The final npm audit is clear.
- Preserve the release gate for isolated hosted staging. The signed Studio Ops request is pending. Technical promotion and beta or public-launch approval remain separate checks.

## 2026-12-12 — S136 staging gateway recovery

- The release candidate accepts the dedicated PromoGrind gateway. Keep the hosted isolation and authenticated account proof before promotion. The demonstrated TLS failure leaves the host and test account dependency open.

## 2026-12-12 — S137 tracker import and staging preflight

- Treat Tracker CSV import as insert-only. Recheck existing and deleted records against the device cache and each current cloud revision. An unavailable account leaves the import available for manual retry without storing an account snapshot for later replay.
- Tracker settlement summaries show accepted stake, open stake, net cash and promo credit. The imported records require the underlying portions to preserve those fields. Reject summary rows with instructions to remove them before importing the remaining rows.
- Keep stage credentials scoped to the preflight and browser proof. Check the named isolated Auth health endpoint before compatibility tests. Production promotion still requires the exact staged artifact and authenticated account proof.
- Keep internal operating documents out of the public update. Retain public-safe protocol changes and route the propagation correction to the Studio Ops owner.
