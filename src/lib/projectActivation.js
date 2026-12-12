import { supabase } from "../auth.js";
import { campaignLabel } from "../analytics.js";

const acknowledged = new Set();
const pending = new Map();

export function recordProjectActivation(userId, event) {
  const key = `${userId}:${event}`;
  if (acknowledged.has(key)) return Promise.resolve(true);
  if (pending.has(key)) return pending.get(key);
  const operation = (async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id !== userId) return false;
      const { data, error } = await supabase.rpc("record_promogrind_activation", {
        p_event: event,
        p_source: campaignLabel(localStorage.getItem("pg_utm_source")),
      });
      if (error || data !== true) return false;
      acknowledged.add(key);
      return true;
    } catch { return false; }
    finally { pending.delete(key); }
  })();
  pending.set(key, operation);
  return operation;
}
