import { describe, expect, it } from 'vitest';
import { hostedSupabaseOrigin, isStagingHost, isolatedHostedBackend, isPublishableKey, STUDIO_STAGING_BACKEND_ORIGIN } from '../lib/backendTarget.mjs';

const production = 'https://abcdefghijklmnopqrst.supabase.co';
const staging = 'https://bcdefghijklmnopqrstu.supabase.co';
const browserKey = 'sb_publishable_stage_fixture';
const env = { VITE_SUPABASE_URL: production, VITE_STAGING_SUPABASE_URL: staging,
  VITE_SUPABASE_ANON_KEY: 'sb_publishable_prod_fixture', VITE_STAGING_SUPABASE_ANON_KEY: browserKey };

describe('release backend selection', () => {
  it('isolates the hosted staging and preview origins without classifying production or local fixtures as staging', () => {
    for (const host of ['staging.promogrind.bet', 'promogrind-staging.pages.dev', 'preview.promogrind-staging.pages.dev', 'preview.promogrind.pages.dev']) {
      expect(isStagingHost(host)).toBe(true);
    }
    for (const host of ['promogrind.bet', 'promogrind.pages.dev', 'localhost', 'promogrind-staging.pages.dev.example.test']) {
      expect(isStagingHost(host)).toBe(false);
    }
  });

  it('requires a distinct hosted backend and publishable credentials for staging', () => {
    expect(isolatedHostedBackend(env)).toEqual({ origin: staging, key: browserKey });
    expect(isolatedHostedBackend({ ...env, VITE_STAGING_SUPABASE_URL: production })).toBeNull();
    expect(isolatedHostedBackend({ ...env, VITE_STAGING_SUPABASE_URL: `${staging}/rest/v1` })).toBeNull();
    expect(isolatedHostedBackend({ ...env, VITE_STAGING_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY })).toBeNull();
    expect(isolatedHostedBackend({ ...env, VITE_STAGING_SUPABASE_ANON_KEY: 'sb_secret_fixture' })).toBeNull();
    const legacy = (role) => `header.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.fixture`;
    expect(isPublishableKey(legacy('anon'))).toBe(true);
    expect(isPublishableKey(legacy('service_role'))).toBe(false);
  });

  it('limits the Studio-hosted option to the exact PromoGrind staging gateway', () => {
    const candidate = { ...env, VITE_STAGING_SUPABASE_URL: `${STUDIO_STAGING_BACKEND_ORIGIN}/` };
    expect(isolatedHostedBackend(candidate)).toEqual({ origin: STUDIO_STAGING_BACKEND_ORIGIN, key: browserKey });
    expect(hostedSupabaseOrigin(STUDIO_STAGING_BACKEND_ORIGIN)).toBe('');
    for (const outside of [`${STUDIO_STAGING_BACKEND_ORIGIN}.example.test`, `${STUDIO_STAGING_BACKEND_ORIGIN}/rest/v1`,
      'https://another-project.staging.vaultsparkstudios.com', STUDIO_STAGING_BACKEND_ORIGIN.replace('https:', 'http:')]) {
      expect(isolatedHostedBackend({ ...candidate, VITE_STAGING_SUPABASE_URL: outside })).toBeNull();
    }
    expect(isolatedHostedBackend({ ...candidate, VITE_SUPABASE_URL: STUDIO_STAGING_BACKEND_ORIGIN })).toBeNull();
  });
});
