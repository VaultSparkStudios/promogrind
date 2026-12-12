import { useEffect, useState } from "react";
import { getSubscription, supabase, tryAuth } from "../auth.js";
import { identifyUser, isReferralAccountId, resetAnalytics, trackEvent } from "../analytics.js";
import { recordProjectActivation } from "../lib/projectActivation.js";

export function usePromoAuthSession() {
  const authReady = true;
  const [user, setUser] = useState(null);
  const [identityReady, setIdentityReady] = useState(false);
  const [proStatus, setProStatus] = useState(null);

  useEffect(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get("ref");
      if (isReferralAccountId(ref)) localStorage.setItem("pg_ref", ref);
    } catch {}
  }, []);

  useEffect(() => {
    if (!authReady) return;
    try {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const prefs = JSON.parse(localStorage.getItem("pg_alert_prefs") || "{}");
      Object.entries(prefs).forEach(([name, pref]) => {
        if (!pref.alert || !pref.targetDate || pref.notified) return;
        const target = new Date(pref.targetDate);
        const hoursUntil = (target - Date.now()) / 3600000;
        if (hoursUntil > 0 && hoursUntil <= 24) {
          new Notification(`PromoGrind: ${name} expires soon!`, {
            body: `This promo expires in ${Math.round(hoursUntil)} hours. Open the calculator now.`,
            icon: "/promogrind/favicon.svg",
          });
          pref.notified = true;
          localStorage.setItem("pg_alert_prefs", JSON.stringify(prefs));
        }
      });
    } catch {}
  }, [authReady]);

  useEffect(() => {
    let alive = true;
    let generation = 0;
    let selectedUserId;
    let timer;

    const writePlanKey = (sub) => {
      try {
        const planKey = sub?.status === "trial" ? "trial"
          : sub?.plan === "vault_sparked" ? "vault_sparked"
          : sub?.plan === "pro" ? "pro"
          : "free";
        localStorage.setItem("pg_pro_status", planKey);
      } catch {}
    };

    const acceptSession = (session, trackLogin = false) => {
      if (!alive) return;
      const currentUser = session?.user ?? null;
      const nextUserId = currentUser?.id ?? null;
      const changed = nextUserId !== selectedUserId;
      setUser(currentUser);
      setIdentityReady(true);
      if (!changed) return;
      selectedUserId = nextUserId;
      const selectedGeneration = ++generation;
      clearTimeout(timer);
      setProStatus(null);
      writePlanKey(null);
      if (!currentUser) {
        resetAnalytics();
        return;
      }
      // Defer provider calls until Supabase releases its auth callback lock.
      timer = setTimeout(async () => {
        try {
          if (currentUser.email_confirmed_at && currentUser.user_metadata?.signup_source === "promogrind") {
            void recordProjectActivation(currentUser.id, "confirmed_signup");
          }
          const sub = await getSubscription();
          if (!alive || generation !== selectedGeneration) return;
          setProStatus(sub);
          identifyUser(currentUser, sub);
          writePlanKey(sub);
          if (trackLogin) trackEvent("promogrind_account_login");
          window.VSSupabase = supabase;
          window.VaultSDK?.init("promogrind", { onReady: () => window.VaultSDK?.applyGates() });
          const refCode = localStorage.getItem("pg_ref");
          if (isReferralAccountId(refCode) && refCode !== currentUser.id) {
            const { error } = await supabase.from("referrals").insert({ referrer_id: refCode, referred_user_id: currentUser.id });
            if (!error && generation === selectedGeneration) localStorage.removeItem("pg_ref");
          }
        } catch { /* Keep account access usable when optional enrichment fails. */ }
      }, 0);
    };

    const bootstrapGeneration = generation;
    tryAuth().then(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (generation === bootstrapGeneration) acceptSession(session);
    }).catch(() => { if (generation === bootstrapGeneration) acceptSession(null); });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      acceptSession(event === "SIGNED_OUT" ? null : session, event === "SIGNED_IN");
    });

    return () => {
      alive = false;
      clearTimeout(timer);
      listener?.subscription?.unsubscribe();
    };
  }, []);

  return { authReady, identityReady, user, proStatus };
}
