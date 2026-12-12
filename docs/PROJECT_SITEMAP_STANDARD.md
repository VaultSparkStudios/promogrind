# Project Sitemap Standard (CANON-011)

> Every public-facing VaultSpark project must implement this sitemap before SPARKED.
> Reference exemplars: vaultsparkstudios.com · vorn.app · mindframe.app
> Owner: Studio OS. Use the Studio Ops `vaultspark-studio-ops/scripts/check-sitemap-compliance.mjs` checker and the `app-release-gate` skill.

---

## Required pages by archetype

| Page | Web (App/Tool) | Game | Novel | Platform | Infra (internal) |
|---|---|---|---|---|---|
| `/` Landing | ✅ | ✅ | ✅ | ✅ | exempt |
| `/about` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/pricing` | if monetized | if monetized | n/a | if monetized | exempt |
| `/privacy` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/terms` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/status` | SPARKED only | SPARKED only | n/a | ✅ | exempt |
| `/changelog` | SPARKED only | SPARKED only | per release | ✅ | exempt |
| `/docs` | ✅ | optional | n/a | ✅ | exempt |
| `/contact` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/sitemap.xml` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/robots.txt` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/.well-known/llms.txt` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/agents.json` | ✅ | ✅ | ✅ | ✅ | exempt |
| `/feed.xml` (RSS) | optional | optional | ✅ | ✅ | exempt |

> **`/contact` — working reply-capable email (D-S194.1 and D-S445.8 · MUST for public sites).** Publish one address on the project domain. Cloudflare Email Routing delivers studio-domain mail to studio Gmail. For other project domains, preserve healthy existing routes until the owner verifies the replacement and its rollback. Verify MX/SPF/DKIM/DMARC, actual inbox delivery, and the founder's authenticated reply from the exact project alias through Gmail Send mail as. Brevo handles transactional mail and contact forms. Use the contact requirement in `STUDIO_WEBSITE_SCAFFOLD/catalog.json` and `_universal/contact.html.template`. `check-sitemap-compliance.mjs` measures contact page and address presence. Use separate receipts to prove inbound delivery and reply identity. [Studio Gmail inbox rules](STUDIO_GMAIL_INBOX_RULES.md)

---

## Quality bars (every page)

### UX / Engagement
- Above-the-fold value prop in <5 words
- One primary CTA per page · contrasting button · sized ≥48px tap target
- Dark/light parity (matches studio aesthetic)
- VaultSpark Studios LLC footer (CANON-006) on every page
- Loading state for any async region · skeleton or spinner under 200ms

### Speed (Core Web Vitals — must all be green)
- LCP < 1.8s · FID < 100ms · CLS < 0.1
- Largest hero asset ≤ 200KB after compression (WebP/AVIF preferred)
- Critical CSS inlined · non-critical deferred
- Routes prefetched on hover (Next.js `prefetch={true}` or equivalent)
- Lighthouse Performance score ≥ 90 (mobile)

### Security
- HTTPS everywhere · HSTS preload · `Content-Security-Policy` strict
- `X-Frame-Options: DENY` · `Referrer-Policy: strict-origin-when-cross-origin`
- Rate-limited auth + form endpoints (anti-bot: hCaptcha/Turnstile on signup)
- No third-party scripts beyond Plausible/Stripe/Sentry without review
- Run the secret scanner required by the project's release gate before every public deploy. The Studio Ops scanner is `vaultspark-studio-ops/scripts/scan-secrets.mjs`.

### Intelligence (LLM/agent discoverability)
- `/.well-known/llms.txt` — concise project summary, canonical URLs, contact (Anthropic + OpenAI both crawl this)
- `/agents.json` — machine-readable capability descriptor (see schema below)
- JSON-LD structured data on every page (`@type` matches archetype: SoftwareApplication / VideoGame / Book / Organization)
- OpenGraph + Twitter cards on every shareable URL
- Author / Organization / FAQ schema where relevant

### SEO
- Unique `<title>` (≤60 chars) and `<meta description>` (≤160 chars) per page
- One H1 per page · semantic H2/H3 structure
- Canonical URL set on every page
- Sitemap submitted to Google Search Console + Bing Webmaster Tools
- Internal linking — every leaf page reachable in ≤3 clicks from `/`
- Image `alt` text on every `<img>` · `loading="lazy"` below the fold
- 301 redirects preserved across redesigns (no broken backlinks)

---

## `/agents.json` schema (NEW — agent discoverability)

```json
{
  "$schema": "https://vaultsparkstudios.com/schemas/agents-v1.json",
  "project": "voidfall",
  "vaultStatus": "SPARKED",
  "archetype": "game",
  "capabilities": ["webgl", "multiplayer", "save-cloud"],
  "endpoints": {
    "play": "https://voidfall.app/play",
    "status": "https://voidfall.app/status",
    "feedback": "https://voidfall.app/feedback"
  },
  "agentInteractions": [
    { "intent": "create-account", "method": "POST", "path": "/api/auth/signup" },
    { "intent": "report-bug", "method": "POST", "path": "/api/feedback" }
  ],
  "studio": {
    "owner": "VaultSpark Studios LLC",
    "url": "https://vaultsparkstudios.com",
    "registry": "https://github.com/VaultSparkStudios/vaultspark-studio-ops/blob/main/portfolio/PROJECT_REGISTRY.json"
  }
}
```

## `/.well-known/llms.txt` template

```
# {Project Name}

> One-sentence project description.

## Core URLs
- Landing: https://{project}.app/
- Docs: https://{project}.app/docs
- Status: https://{project}.app/status
- Changelog: https://{project}.app/changelog

## What this project does
2–4 sentences describing purpose, audience, and core value.

## Studio
A VaultSpark Studios LLC project. https://vaultsparkstudios.com
Registry: https://github.com/VaultSparkStudios/vaultspark-studio-ops

## Optional
- Pricing: https://{project}.app/pricing
- Privacy: https://{project}.app/privacy
- Contact: hello@{project}.app
```

---

## Compliance scoring

`portfolio/PROJECT_REGISTRY.json` carries `sitemapCompliance: 0–10/10` per project. From the Studio Ops checkout, run `node scripts/check-sitemap-compliance.mjs --project <slug>` to check page presence, Lighthouse, `/agents.json` and `/llms.txt`.

| Score | Requirement |
|---|---|
| 10/10 | All required pages live · all quality bars green · agents.json + llms.txt present |
| ≥8 | SPARKED-eligible |
| <8 | Blocks SPARKED transition · adds TASK_BOARD entry on next session |

`app-release-gate` skill includes sitemap audit; cannot mark SPARKED without ≥8.

---

## Initiation hook

`/initiate` v2 scaffolds the entire sitemap stack from `docs/templates/project-system/sitemap-{archetype}/`:
- Stub pages with proper meta tags
- `/agents.json` pre-filled with project slug + studio fields
- `/.well-known/llms.txt` template
- `sitemap.xml` route
- `robots.txt`
- Lighthouse CI workflow

---

*Elevated to canon: 2026-04-30 (Session 70) — CANON-011*
*Source: Studio Owner directive — universal sitemap standard for studio cohesion + agent discoverability*
