/**
 * PromoGrind — Unified Analytics
 *
 * This module intentionally avoids static imports of PostHog / Sentry so the
 * main app bundle does not pay their parse cost on first paint. Libraries are
 * loaded when product telemetry is enabled or an exception needs reporting.
 */
import { createTelemetryBuffer } from "./lib/telemetryBuffer.js";
import { isHostedStaging } from './lib/runtimeBackend.js';

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY;
const POSTHOG_ENABLED = import.meta.env.VITE_POSTHOG_ENABLED === "true";
const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
const IS_PROD = import.meta.env.PROD;

let posthogReady = false;
let initPromise = null;
let sentryPromise = null;
let posthogClient = null;
let sentryModule = null;
let sentryIdentity = null;
const monitorErrors = Boolean(SENTRY_DSN && IS_PROD && !isHostedStaging);
const pendingExceptions = createTelemetryBuffer(10);
const funnelEvents = new Set(['landing_page_view', 'first_calc_run', 'calculator_result_valid']);
const pendingFunnel = createTelemetryBuffer(12);
const campaigns = new Set(["direct", "search", "organic", "referral", "email", "social", "seo", "promo", "beta", "google", "bing", "newsletter"]);

export function campaignLabel(value, fallback = "direct") {
  const label = typeof value === "string" ? value.toLowerCase().trim() : "";
  return campaigns.has(label) ? label : fallback;
}

export function isReferralAccountId(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
}

function readUtmAttribution() {
  try {
    return {
      utm_source: campaignLabel(localStorage.getItem("pg_utm_source")),
      utm_medium: campaignLabel(localStorage.getItem("pg_utm_medium")),
      utm_campaign: campaignLabel(localStorage.getItem("pg_utm_campaign")),
    };
  } catch {
    return {};
  }
}

export function initAnalytics() {
  if (isHostedStaging || initPromise) return initPromise;

  initPromise = (async () => {
    const tasks = [];
    if (monitorErrors && !sentryModule) {
      window.addEventListener('error', onBrowserError);
      window.addEventListener('unhandledrejection', onBrowserRejection);
    }

    if (POSTHOG_ENABLED && POSTHOG_KEY) {
      tasks.push(
        import("posthog-js").then((module) => {
          const posthog = module.default;
          posthog.init(POSTHOG_KEY, {
            api_host: "https://us.i.posthog.com",
            capture_pageview: false,
            capture_pageleave: false,
            persistence: "localStorage+cookie",
            autocapture: false,
            // PromoGrind uses Supabase-backed feature flags — disable PostHog polling/remote config
            advanced_disable_decide: true,
            advanced_disable_feature_flags: true,
            advanced_disable_feature_flags_on_first_load: true,
            advanced_disable_toolbar_metrics: true,
            disable_surveys: true,
            disable_session_recording: true,
            // Silence verbose console output in production; keep dev signal
            debug: !IS_PROD,
            loaded: (ph) => {
              if (IS_PROD) {
                try { ph.debug(false); } catch {}
              }
            },
            before_send: (event) => {
              if (!event) return event;
              const clean = { ...event.properties };
              for (const key of ['$current_url', '$referrer', '$initial_current_url', '$initial_referrer']) {
                try {
                  const url = new URL(clean[key]);
                  const pathname = url.pathname.startsWith('/land/') ? '/land' : url.pathname;
                  clean[key] = url.origin === location.origin ? url.origin + pathname : url.origin;
                } catch { delete clean[key]; }
              }
              for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'referral_source', 'creator']) {
                if (key in clean) clean[key] = campaignLabel(clean[key]);
              }
              return { ...event, properties: clean };
            },
          });
          posthogClient = posthog;
          posthogReady = true;
          pendingFunnel.drain((event, props) => posthog.capture(event, props));
        }),
      );
    }

    await Promise.all(tasks);
  })().catch(() => {});

  return initPromise;
}

function onBrowserError(event) {
  if (event.error instanceof Error) captureException(event.error);
}

function onBrowserRejection(event) {
  if (event.reason instanceof Error) captureException(event.reason);
}

function loadErrorMonitoring() {
  sentryPromise ??= import('@sentry/react').then((module) => {
    module.init({
      dsn: SENTRY_DSN,
      environment: 'production',
      sendDefaultPii: false,
      beforeBreadcrumb(breadcrumb) {
        if (['console', 'fetch', 'xhr', 'ui.click', 'ui.input'].includes(breadcrumb.category)) return null;
        if (breadcrumb.category === 'navigation') {
          for (const field of ['from', 'to']) {
            if (typeof breadcrumb.data?.[field] === 'string') breadcrumb.data[field] = breadcrumb.data[field].split(/[?#]/)[0];
          }
        }
        return breadcrumb;
      },
      beforeSend(event) {
        if (event.request?.url) event.request = { url: event.request.url.split(/[?#]/)[0] };
        return event;
      },
    });
    sentryModule = module;
    window.removeEventListener('error', onBrowserError);
    window.removeEventListener('unhandledrejection', onBrowserRejection);
    if (sentryIdentity) {
      module.setUser({ id: sentryIdentity.id });
      module.setTag('plan', sentryIdentity.plan);
    }
    pendingExceptions.drain((error, context) => module.captureException(error, { extra: context }));
  }).catch(() => { sentryPromise = null; });
}

export function identifyUser(user, sub) {
  if (!user) return;
  const plan = sub?.plan ?? "free";
  const status = sub?.status ?? "none";
  const utm = readUtmAttribution();

  if (posthogReady && posthogClient) {
    posthogClient.identify(user.id, {
      plan,
      status,
      trial: status === "trial",
      ...utm,
    });
  }

  if (monitorErrors) sentryIdentity = { id: user.id, plan };
  if (sentryModule) {
    sentryModule.setUser({ id: user.id });
    sentryModule.setTag("plan", plan);
  }
}

export function resetAnalytics() {
  if (posthogReady && posthogClient) posthogClient.reset();
  sentryIdentity = null;
  sentryModule?.setUser(null);
}

export function trackEvent(event, props = {}) {
  try {
    if (posthogReady && posthogClient) posthogClient.capture(event, props);
    else if (POSTHOG_ENABLED && POSTHOG_KEY && !isHostedStaging && funnelEvents.has(event)) pendingFunnel.push(event, props);
  } catch {}
}

export function trackPage(slug) {
  try {
    if (posthogReady && posthogClient) {
      const utm = readUtmAttribution();
      posthogClient.capture("$pageview", {
        $current_url: `${window.location.origin}/${slug}`,
        slug,
        ...utm,
      });
    }
  } catch {}
}

export function captureException(error, context = {}) {
  if (!monitorErrors) return;
  try {
    if (sentryModule) sentryModule.captureException(error, { extra: context });
    else {
      pendingExceptions.push(error, context);
      loadErrorMonitoring();
    }
  } catch {}
}
