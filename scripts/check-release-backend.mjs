import { readFileSync } from 'node:fs';
import { assertTargetAdminUrl } from './lib/supabase-deploy-plan.mjs';
import { isPublishableKey, isolatedHostedBackend } from '../src/lib/backendTarget.mjs';

const calculator = JSON.parse(readFileSync(new URL('../supabase/functions/calc-api/calculator-contract.json', import.meta.url), 'utf8'));

async function verifyBackend(backend, publishableKey, label) {
  const headers = { apikey: publishableKey, 'content-type': 'application/json' };
  const workspace = await fetch(new URL('/rest/v1/rpc/promogrind_release_contract', backend), {
    method: 'POST', headers, body: '{}', redirect: 'error', signal: AbortSignal.timeout(12_000),
  });
  if (!workspace.ok || await workspace.json() !== 'workspace/1+activation/1') {
    throw new Error(`${label} workspace activation and save contract unavailable (HTTP ${workspace.status}).`);
  }
  const response = await fetch(new URL('/functions/v1/calc-api', backend), { redirect: 'error', signal: AbortSignal.timeout(12_000) });
  const liveContract = response.ok ? await response.json() : null;
  if (liveContract?.version !== calculator.version) {
    throw new Error(`${label} calculator API is missing the candidate contract revision (HTTP ${response.status}).`);
  }
  for (const endpoint of calculator.endpoints) {
    const examples = (endpoint.aliasFor ? calculator.endpoints.find(({ path }) => path === endpoint.aliasFor) : endpoint)?.examples ?? [];
    if (!examples.length) throw new Error(`Calculator API ${endpoint.path} is missing a versioned release example.`);
    for (const { input, expected } of examples) {
      const sample = await fetch(new URL(`/functions/v1/calc-api${endpoint.path}`, backend), {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input), redirect: 'error', signal: AbortSignal.timeout(12_000),
      });
      const payload = sample.ok ? await sample.json() : null;
      if (!Object.entries(expected).every(([field, value]) => payload?.result?.[field] === value)) {
        throw new Error(`${label} calculator API failed ${endpoint.path} contract ${calculator.version} example (HTTP ${sample.status}).`);
      }
    }
  }
  console.log(`${label} backend verified · atomic workspace and activation · calculator API ${calculator.version}`);
}

try {
  const [environment = 'both', ...extra] = process.argv.slice(2);
  if (extra.length || !['staging', 'production', 'both'].includes(environment)) {
    throw new Error('Usage: node scripts/check-release-backend.mjs [staging|production|both]');
  }
  const backend = new URL(assertTargetAdminUrl(process.env.VITE_SUPABASE_URL));
  const publishableKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!isPublishableKey(publishableKey)) throw new Error('A publishable production backend key is required for the release probe.');
  const staging = isolatedHostedBackend(process.env);
  if (!staging) throw new Error('Configure a distinct hosted staging Supabase origin and its publishable key before promotion.');
  if (environment !== 'production') await verifyBackend(staging.origin, staging.key, 'Staging');
  if (environment !== 'staging') await verifyBackend(backend, publishableKey, 'Production');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
