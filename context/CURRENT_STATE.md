# Current State — PromoGrind

Last updated: 2026-12-12 (Session 137)

Tracker CSV import now preserves embedded newlines, escaped quotes, matchups, and column positions. The preview tracks the parsed records and clears after edits. Imports use current device and account records, preserving existing bets and deleted IDs across a cloud save retry. Cash ledger exports and tracker rows with settlement summaries stop before a write.

The Pages workflow checks isolated staging inputs and validates Auth, workspace, and calculator compatibility before dependency installation, the release build, or staging upload. Staging commissioning and the production calculator API upgrade remain required for the hosted promotion.

The release build accepts the dedicated PromoGrind staging gateway. CI passed for `4d3b679`. Deployment stopped at isolated backend configuration. Both hosted release manifests report `83c1382`, and the staging gateway fails TLS before Auth or REST responds.

The S135 candidate updates Vite 6.4.6, Happy DOM 21.0.4, Vitest and its UI 4.1.12, and ws 8.23.1. The prior lock reported six npm audit findings. The updated lock reports zero. The full local release suite passed 774 app tests across 114 files, 91 Edge tests, and Chromium release smoke. Hosted staging compatibility still requires an independent backend. The signed Studio Ops request is pending.

PromoGrind is FORGE Preview and publicly reachable. The current audit covers public access, calculation correctness, account paths, site structure, analytics and beta readiness. Both stable origins served the same delivery receipt at `83c1382a9d060fdf12877c69a08924dfcfeab53d` on Dec. 11. That artifact has an observed public-calculator routing defect.

- Live audit found the Profit Boost article CTA and other calculator entry collisions, an invalid zero-cap result, and absent root auth dialogs. Account sync and email lifecycle need staged proof. [Current audit](../docs/AUDIT_2026-12-11.md)
- Cloudflare site measurement has partial coverage. Shared account counts have no PromoGrind attribution in the scoped source check. The current public stats feed measures saved workflows and settlements only.
- Canon now checks 59 entries. All 20 local overlays are preserved, including the router script whose working-copy line endings were normalized after comparing with HEAD. The local FAQ and exact React Router lock posture checks pass. The latest conformance run reported six STRONG gaps and zero ABSOLUTE gaps. See DECISIONS for scope and dispositions.
- The next release follows the dependency-ordered beta plan. Stable rollout proof and founder lifecycle approvals remain open. [Implementation plan](../docs/IMPLEMENT_PLAN.md)
- The S134 candidate includes 29 free guest calculator entry points, corrected cent-rounded Profit Boost, shared calculator examples and API contract 1.1, replayable receipts, and distinct Workspace, Account, Learn and Help routes. Local account and recovery checks use isolated synthetic data. Advisor and Chat validate opted-in fields at the same boundary.
- Local release verification passed 774 app tests and 91 Edge tests. Chromium covered guest routes, versioned calculators and support drafts. The 16 selected audit outcomes retain their outstanding acceptance checks. Hosted staging needs a separate account backend and a candidate-specific smoke receipt before production promotion. [Closeout handoff](LATEST_HANDOFF.md)

## Historical delivery (S133)

Six selected website/runtime outcomes were verified through technical production delivery.

Removed internal launch/observability controls, private feed alerts and demonstration bankroll panels. Improved typography, themes, navigation, controls, wrapping and scroll behavior across63 app routes and101 HTML files:51 independent content pages and50 immediate aliases. Clarified conditional calculator math, reference examples, availability and planned pricing. Fixed blank/import failures, entered tax assumptions, community errors, explicit leaderboard consent and failed/partial team saves.

Implementation commit 33726d96f5d178f4989e0afe150489e4237589f6 is verified at stable staging and production with content digest 433cd071a0b04bee64aaac9e1f58573cfae2c497a692fff8ff9d9cd57a661e06. Exact CI and release workflows: https://github.com/VaultSparkStudios/promogrind/actions/runs/37728061061; https://github.com/VaultSparkStudios/promogrind/actions/runs/37728061114. This closeout metadata will pass through the same pipeline; its final HEAD is verified after push, without a self-referential commit loop.

Full launch-local gate passed:109 app test files/745 assertions,16 Edge entrypoints/69 assertions across10 test files; runtime compatibility79/79 across70 modules; source integrity414 files; public claims345 files/25 rules; footer101/101; gateway release build611 modules. Visual receipt:1000 inspected hash-bound captures,476 before/524 after, desktop/mobile and dark/light, with documented capture-source limits.

Expanded policy and commercial corrections were explicitly approved and applied. Thirteen protected ownership, cancellation, refund, liability, retention and sharing sections remain byte-identical to the prior committed policy. Client privacy/save repairs do not certify all live backend enforcement.

Read-only source observation found seven succeeded daily dispatches October1–7 and a public feed dated October7 at06:17:05 UTC. Scheduler success proves dispatch, not each HTTP publication result; the latest artifact is consistent with the October7 dispatch. No adoption claim is inferred.

## Remaining work

- Zoho alias delivery/reply identity, live Obelisk delegation, full auth-email and Stripe lifecycle, independent friend beta, historical credential remediation, canonical cost reconciliation and distinct SPARKED/public-launch approval remain unproved.
- The generated brief-format workflow still selects Node20. Signed Ark request is delivered to its Studio Ops owner; recipient application is unproved.
- Revenue evidence remains stale; no source date was fabricated.
- Conformance:53 applicable,12 automated conformed,2 STRONG gaps (054/055),0 ABSOLUTE gaps,17 manual,17 doctor-owned,3 portfolio-only,0 unmeasured. Gap justification and real surface evidence are recorded in DECISIONS; manual ownership is not automated conformity.

## Continuity

The S134 plan is the active audit for selected follow-through. Final deployment identity comes from the owned-domain release manifests and exact workflow acceptance.
