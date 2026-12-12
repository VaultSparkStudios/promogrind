import fs from 'node:fs';
import path from 'node:path';
import { verifyStagedAccount } from './lib/staging-account-browser.mjs';
import { hostedSupabaseOrigin, isolatedHostedBackend } from '../src/lib/backendTarget.mjs';
import { RELEASE_BINDING_FILE, STAGING_ACCOUNT_CHECKS } from './lib/cloudflare-pages-release.mjs';

const site = 'https://staging.promogrind.bet';
const commit = process.env.GITHUB_SHA;
const staging = isolatedHostedBackend(process.env);
const email = process.env.PROMOGRIND_STAGING_TEST_EMAIL;
const password = process.env.PROMOGRIND_STAGING_TEST_PASSWORD;
const production = hostedSupabaseOrigin(process.env.VITE_SUPABASE_URL);

try {
  if (!/^[0-9a-f]{40}$/.test(commit ?? '') || !staging || !email || !password) {
    throw new Error('Exact staging SHA, isolated backend and dedicated staging account are required.');
  }
  const response = await fetch(`${site}/_release.json`, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12_000) });
  const release = response.ok ? await response.json() : null;
  const candidate = JSON.parse(fs.readFileSync(path.join('dist', RELEASE_BINDING_FILE), 'utf8'));
  if (release?.commit !== commit || candidate.commit !== commit || release.contentDigest !== candidate.contentDigest
    || release.indexSha256 !== candidate.indexSha256) throw new Error('Hosted staging did not serve the exact candidate.');

  await verifyStagedAccount({ site, backend: staging.origin, production, email, password, release: candidate });
  const receipt = { commit, contentDigest: release.contentDigest, indexSha256: release.indexSha256, site, stagedBackend: staging.origin, verifiedAt: new Date().toISOString(), checks: STAGING_ACCOUNT_CHECKS };
  const dir = path.resolve('artifacts/cloudflare-pages');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `staging-account-${commit}.json`), `${JSON.stringify(receipt, null, 2)}\n`);
  console.log('Isolated hosted account smoke passed for the exact staging artifact.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
