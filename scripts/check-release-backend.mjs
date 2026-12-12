import { readFileSync } from 'node:fs';
import { PROMOGRIND_PROJECT_REF } from './lib/supabase-deploy-plan.mjs';
import { hostedSupabaseOrigin, isPublishableKey, isolatedHostedBackend } from '../src/lib/backendTarget.mjs';

const calculator = JSON.parse(readFileSync(new URL('../supabase/functions/calc-api/calculator-contract.json', import.meta.url), 'utf8'));

async function fetchBackend(backend, path, label, options = {}) {
  try {
    return await fetch(new URL(path, backend), { ...options, redirect: 'error', signal: AbortSignal.timeout(12_000) });
  } catch (error) {
    const code = error.cause?.code ?? error.name;
    const detail = typeof code === 'string' && /^[a-z0-9_]+$/i.test(code) ? ` (${code})` : '';
    throw new Error(`${label} could not reach ${path} without redirects${detail}.`);
  }
}

const readJson = (response) => response.ok ? response.json().catch(() => null) : null;

async function verifyStagingAuth({ origin, key }) {
  const response = await fetchBackend(origin, '/auth/v1/health', 'Staging Auth', { headers: { apikey: key } });
  const auth = await readJson(response);
  if (!['GoTrue', 'Auth'].includes(auth?.name) || typeof auth?.version !== 'string') {
    throw new Error(`Staging Auth health contract unavailable (HTTP ${response.status}).`);
  }
}

async function verifyBackend(backend, publishableKey, label) {
  const headers = { apikey: publishableKey, 'content-type': 'application/json' };
  const workspace = await fetchBackend(backend, '/rest/v1/rpc/promogrind_release_contract', label, {
    method: 'POST', headers, body: '{}',
  });
  if (await readJson(workspace) !== 'workspace/1+activation/1') {
    throw new Error(`${label} workspace activation and save contract unavailable (HTTP ${workspace.status}).`);
  }
  const response = await fetchBackend(backend, '/functions/v1/calc-api', label);
  const liveContract = await readJson(response);
  if (liveContract?.version !== calculator.version) {
    throw new Error(`${label} calculator API contract ${calculator.version} unavailable (HTTP ${response.status}).`);
  }
  for (const endpoint of calculator.endpoints) {
    const examples = (endpoint.aliasFor ? calculator.endpoints.find(({ path }) => path === endpoint.aliasFor) : endpoint)?.examples ?? [];
    if (!examples.length) throw new Error(`Calculator API ${endpoint.path} is missing a versioned release example.`);
    for (const { input, expected } of examples) {
      const sample = await fetchBackend(backend, `/functions/v1/calc-api${endpoint.path}`, label, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
      });
      const payload = await readJson(sample);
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
  const required = ['VITE_STAGING_SUPABASE_URL', 'VITE_STAGING_SUPABASE_ANON_KEY'];
  if (environment !== 'production') required.push('PROMOGRIND_STAGING_TEST_EMAIL', 'PROMOGRIND_STAGING_TEST_PASSWORD');
  const missing = required.filter((name) => !process.env[name]?.trim());
  if (missing.length) throw new Error(`Missing release configuration: ${missing.join(', ')}.`);
  const backend = hostedSupabaseOrigin(process.env.VITE_SUPABASE_URL);
  if (backend !== `https://${PROMOGRIND_PROJECT_REF}.supabase.co`) throw new Error('VITE_SUPABASE_URL must name the pinned production origin.');
  const publishableKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!isPublishableKey(publishableKey)) throw new Error('A publishable production backend key is required for the release probe.');
  const staging = isolatedHostedBackend(process.env);
  if (!staging) throw new Error('Configure a distinct hosted staging Supabase origin and its publishable key before promotion.');
  if (environment !== 'production') {
    await verifyStagingAuth(staging);
    await verifyBackend(staging.origin, staging.key, 'Staging');
  }
  if (environment !== 'staging') await verifyBackend(backend, publishableKey, 'Production');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
