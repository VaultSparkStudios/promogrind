import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../analytics.js";
import { flagCalcUsed } from "./missions.js";

const KEY = "pg_session_valid_calculations";
const sessionTools = new Set();

export function useCalculatorActivation(slug, result, practice) {
  const [edits, setEdits] = useState(0);
  const processedEdits = useRef(0);
  useEffect(() => {
    if (edits === processedEdits.current) return;
    processedEdits.current = edits;
    if (!result || practice) return;
    const timer = setTimeout(() => {
      flagCalcUsed(slug);
      if (sessionTools.has(slug)) return;
      try {
        const stored = JSON.parse(sessionStorage.getItem(KEY) || "[]");
        if (Array.isArray(stored)) stored.forEach((tool) => sessionTools.add(tool));
      } catch {}
      if (sessionTools.has(slug)) return;
      const isFirst = sessionTools.size === 0;
      sessionTools.add(slug);
      try { sessionStorage.setItem(KEY, JSON.stringify([...sessionTools])); } catch {}
      if (isFirst) trackEvent("first_calc_run", { slug });
      trackEvent("calculator_result_valid", { slug });
    }, 500);
    return () => clearTimeout(timer);
  }, [edits, practice, result, slug]);
  return (event) => {
    if (!practice && event.isTrusted && event.target instanceof HTMLInputElement) setEdits((count) => count + 1);
  };
}
