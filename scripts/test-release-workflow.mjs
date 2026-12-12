#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
const workflow = fs.readFileSync('.github/workflows/deploy-pages.yml', 'utf8');
const ordered = ['denoland/setup-deno@v2', 'npm run verify:launch-local', 'node scripts/check-release-candidate.mjs --sha "$GITHUB_SHA" --json', 'node scripts/check-release-backend.mjs staging', 'npm run build:pages', "prepareCloudflareArtifact('dist')", '--environment staging --apply', 'verify:web-live -- --url https://staging.promogrind.bet', 'node scripts/check-staging-account.mjs', 'node scripts/check-release-backend.mjs production', '--environment production --apply', 'verify:web-live -- --url https://promogrind.bet'];
let prior = -1;
for (const step of ordered) {
  const index = workflow.indexOf(step);
  assert.ok(index > prior, `release step must exist in order: ${step}`);
  prior = index;
}
assert.match(workflow, /--staging-receipt "\$RECEIPT"/);
assert.match(workflow, /--staging-account-receipt "[^"\n]*staging-account-\$GITHUB_SHA\.json"/);
assert.equal((workflow.match(/npm run build:pages/g) || []).length, 1, 'promote the same build');
assert.equal((workflow.match(/--commit "\$GITHUB_SHA"/g) || []).length, 2, 'both origins bind to the triggering commit');
assert.match(workflow, /cancel-in-progress: false/, 'never cancel between staging and promotion');
for (const step of ['Verify production backend compatibility', 'Promote verified staging artifact']) {
  const stanza = workflow.slice(workflow.indexOf(`- name: ${step}`)).split('\n').slice(0, 2).join('\n');
  assert.match(stanza, /if: \$\{\{ github\.ref == 'refs\/heads\/main' && !inputs\.staging_only \}\}/, `${step} requires a main-branch promotion run`);
}
assert.match(workflow, /staging_only:\s+description: [^\n]+\s+type: boolean\s+default: false/, 'manual staging-only mode is an explicit boolean');
assert.match(workflow, /actions: read/, 'candidate observer has read-only Actions authority');
assert.match(workflow, /VITE_STAGING_SUPABASE_URL: \$\{\{ secrets\.VITE_STAGING_SUPABASE_URL \}\}/, 'the staging backend has separate configuration');
assert.match(workflow, /VITE_STAGING_SUPABASE_ANON_KEY: \$\{\{ secrets\.VITE_STAGING_SUPABASE_ANON_KEY \}\}/, 'the staging client uses its own publishable key');
assert.match(workflow, /VITE_POSTHOG_ENABLED: \$\{\{ vars\.VITE_POSTHOG_ENABLED \}\}/, 'the release preserves the explicit product analytics switch');
assert.match(workflow, /VITE_POSTHOG_KEY: \$\{\{ secrets\.VITE_POSTHOG_KEY \}\}/, 'the product analytics identifier uses the existing configured key');
assert.match(workflow, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/, 'candidate observer resolves the scoped job token through the gateway');
assert.doesNotMatch(workflow, /actions\/deploy-pages@|pages: write|continue-on-error: true/);
assert.doesNotMatch(workflow, /cat > \.env|SUPABASE_SERVICE_ROLE_KEY/, 'static release needs no admin database credential');
assert.match(workflow, /if: always\(\)[\s\S]*actions\/upload-artifact@/);
console.log('release workflow regression passed · one build, verified stable staging, exact Cloudflare promotion');
