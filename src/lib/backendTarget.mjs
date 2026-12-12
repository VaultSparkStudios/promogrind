export const STUDIO_STAGING_BACKEND_ORIGIN = 'https://promogrind.staging.vaultsparkstudios.com';

export function isStagingHost(hostname) {
  return hostname === 'staging.promogrind.bet' || /(?:^|\.)promogrind-staging\.pages\.dev$/.test(hostname)
    || hostname.endsWith('.promogrind.pages.dev');
}

export function hostedSupabaseOrigin(value) {
  try {
    const url = new URL(value);
    if (/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url.origin) && url.href === `${url.origin}/`) return url.origin;
  } catch { /* Invalid configuration cannot select a hosted target. */ }
  return '';
}

export function isPublishableKey(value) {
  if (typeof value !== 'string') return false;
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return true;
  const [header, payload, signature, extra] = value.split('.');
  if (!header || !payload || !signature || extra !== undefined) return false;
  try { return JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/'))).role === 'anon'; }
  catch { return false; }
}

export function isolatedHostedBackend(env) {
  const target = env.VITE_STAGING_SUPABASE_URL;
  const origin = target === STUDIO_STAGING_BACKEND_ORIGIN || target === `${STUDIO_STAGING_BACKEND_ORIGIN}/`
    ? STUDIO_STAGING_BACKEND_ORIGIN
    : hostedSupabaseOrigin(target);
  const production = hostedSupabaseOrigin(env.VITE_SUPABASE_URL);
  const key = env.VITE_STAGING_SUPABASE_ANON_KEY;
  return origin && production && origin !== production && key !== env.VITE_SUPABASE_ANON_KEY && isPublishableKey(key)
    ? { origin, key }
    : null;
}
