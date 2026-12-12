export const widgetTools = new Set(["profit-boost", "bonus-bet", "arb-2way", "no-vig", "kelly", "ev"]);
export const widgetPath = (slug) => `/widgets/?tool=${encodeURIComponent(slug)}`;
