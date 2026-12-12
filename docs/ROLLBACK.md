# PromoGrind Rollback Plan

PromoGrind serves production from the Cloudflare Pages project `promogrind` at `https://promogrind.bet`. Stable staging is `https://staging.promogrind.bet` on `promogrind-staging`. Both projects use the `main` branch. `.github/workflows/deploy-pages.yml` promotes one built artifact through staging to production. Rollbacks use forward-moving Git history: never force-push or reset public `main`.

## Deployment contract

Use the Pages workflow for a recovery release. It checks the candidate and staging backend before building once. It proves the staged account journey before checking production backend compatibility and promoting from `main`. A manual run with `staging_only=true` ends after the staging proof. The order of the staging and production checks is:

```sh
node scripts/check-release-backend.mjs staging
node scripts/deploy-cloudflare-pages.mjs --environment staging --apply --dist dist --commit <commit-sha>
npm run verify:web-live -- --url https://staging.promogrind.bet
node scripts/check-staging-account.mjs
node scripts/check-release-backend.mjs production
node scripts/deploy-cloudflare-pages.mjs --environment production --apply --dist dist --commit <commit-sha> --staging-receipt <staging-receipt-path> --staging-account-receipt <account-receipt-path>
npm run verify:web-live -- --url https://promogrind.bet
```

Deployment receipts are written to `artifacts/cloudflare-pages/`. The deployer verifies the configured custom domain, six security headers, the exact commit and payload digest in `/_release.json`, and the deployed `index.html` hash. Production requires a successful staging artifact receipt and a current, matching, isolated staging account receipt. The account check imports a synthetic zero-value ledger entry, restores it in a fresh browser, and verifies removal against the staging backend. Use the dedicated staging test account for this check. The deployer rechecks the staging origin before upload. Preserve the staging and production receipts and confirm their full artifact digests match. A healthy `pages.dev` fallback cannot satisfy the custom-domain gate.

Configure `VITE_STAGING_SUPABASE_URL` with a separate managed Supabase project or the project-owned `https://promogrind.staging.vaultsparkstudios.com` endpoint once its isolated runtime is verified. Supply its own publishable key, signing authority, and test account. For the Studio-hosted option, the build grants connections to that exact backend on staging origins. The default production policy and standalone widget policy retain their existing restrictions. The staging operator configures the backend to permit `https://staging.promogrind.bet` for authentication and function requests.

The stage probe reports missing input names before making requests. It requires the independent origin, publishable key, dedicated test email, and password. It checks Auth health with the publishable key, then exercises the candidate workspace and calculator contracts. The hosted browser proof after upload still verifies the credentials and account behavior against the exact stage artifact.

For the Studio-hosted option, the shared-host owner commissions isolated Auth, REST, database and Edge services and validates HTTPS. Apply the candidate workspace and activation migrations and calculator function to that isolated backend before dispatching the Pages workflow with `staging_only=true`. The compatibility probe exercises the public calculator function without credentials. Keep private Edge Functions behind their authentication requirements. After the exact staged account proof passes, inspect the pending production database migrations and required function revisions. The production update uses the target-bound deployment plan below. Run the normal Pages promotion only after production compatibility passes.

Backend deployment is separate. For a backend correction, dry-run `node scripts/deploy-supabase.mjs --json` with `--function <name>` for each affected function and `--migration` when the correction needs a migration. Use the exact reviewed arguments with `--apply`. This script pins production to project ref `fjnpzjjyhnpmunfoycrp`. Verify the affected behavior against the isolated staging backend first and confirm it in production after the changes.

## Trigger

Rollback when the latest deployment introduces a blocking launch-gate regression, broken account/calculator flow, exposed private artifact, or materially unsafe public claim.

## Procedure

1. Identify the last known-green Cloudflare deployment receipt in `artifacts/cloudflare-pages/` and its commit-bound artifact digest. Save the failing deployment receipt and live-verification output.
2. Reproduce or classify the failure with `npm run verify:launch-local`.
3. Prepare a bounded recovery commit. Use `git revert <bad-commit-sha>` for a change whose prior client remains compatible with the current backend and saved data. Use a forward fix when the backend contract has changed.
4. Run `npm run verify:launch-local` against the recovery tree. For a workspace change, test the recovery client against the current schema using a synthetic account already upgraded by a revisioned save and another account with legacy data. Confirm both can reopen and save, existing receipts and ledger entries survive, and a stale writer is rejected.
5. Push the revert to `main`; do not use `--force` or rewrite history. Rebuild the release artifact from that commit.
6. Run the staging-to-production sequence above for the recovery SHA with fresh receipts. Preserve the restored artifact's commit and digest. If Cloudflare itself is impaired, evaluate a separately verified recovery origin before changing DNS; an old GitHub Pages URL or DNS snapshot alone does not prove a working replacement.
7. Confirm `CI` and the Cloudflare deployment workflow succeed, then run `npm run verify:web-live -- --url https://promogrind.bet` and the production dashboard smoke.
8. Record the failed commit, revert commit, Cloudflare deployment receipts, DNS action (if any), user impact, and follow-up root fix in the release record.

## Data and provider changes

Static-site rollback does not roll back Supabase migrations, Edge Functions, Stripe objects, or email routing. A Cloudflare promotion may change DNS; the deploy receipt stores the exact previous records. A DNS change requires separately verified delivery and must preserve unrelated mail records. Database corrections use a new forward migration. Provider changes require their own explicit rollback evidence and must target PromoGrind project ref `fjnpzjjyhnpmunfoycrp`; never infer provider state from repository state.

After an account's first revisioned workspace save, PostgreSQL rejects direct writes by the old client. Keep the revision-aware workspace adapter and the active save RPC in any recovery release that affects those accounts. Preserve the server-side stale-writer guard to protect decisions already saved by another tab or device. Verify database recovery on a scrubbed backup restored into an isolated database before planning a production restoration.

## Recovery proof

Recovery is complete only when local launch verification, CI, matching staging and production Cloudflare receipts, live web-contract verification, and the affected user journey are green. Deployment success does not clear public-launch proof requirements or change the project's FORGE status. If a required recovery check is skipped, keep release posture NO-GO and record why.
