import { isolatedHostedBackend, isStagingHost } from './backendTarget.mjs';

const env = import.meta.env ?? {};
export const isHostedStaging = isStagingHost(globalThis.location?.hostname ?? '');
export const browserBackend = isHostedStaging
  ? isolatedHostedBackend(env)
  : { origin: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_ANON_KEY };
