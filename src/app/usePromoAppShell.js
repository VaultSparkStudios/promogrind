import React from "react";
import { FX } from "../contexts.jsx";
import { K, KD, KL, f } from "../lib/shared.js";
import { loadData, readLocalWorkspace, readSyncDiagnostics, saveData, triggerQueueFlush } from "../sync.js";
import { useViewport } from "./responsive.js";

export function usePromoAppShell({ onboardingKey, workspaceOwner }) {
  const [darkMode, setDarkMode] = React.useState(() => {
    try {
      return localStorage.getItem("pg_theme") !== "light";
    } catch {
      return true;
    }
  });
  Object.assign(K, darkMode ? KD : KL);
  React.useEffect(() => {
    try {
      localStorage.setItem("pg_theme", darkMode ? "dark" : "light");
    } catch {}
    document.body.style.background = K.bg;
    document.body.style.color = K.tx;
    document.body.classList.toggle("light", !darkMode);
  }, [darkMode]);

  const toggleTheme = () => setDarkMode((current) => !current);
  const [compactMode, setCompactMode] = React.useState(() => {
    try {
      return localStorage.getItem("pg_compact") === "true";
    } catch {
      return false;
    }
  });
  const toggleCompact = () => setCompactMode((current) => {
    const next = !current;
    try {
      localStorage.setItem("pg_compact", String(next));
    } catch {}
    return next;
  });

  const [workspace, setWorkspace] = React.useState(() => ({ owner: undefined, data: {} }));
  const workspaceReady = workspaceOwner !== undefined && workspace.owner === workspaceOwner;
  const appData = workspaceReady ? workspace.data : {};
  const [syncStatus, setSyncStatus] = React.useState(null);
  const [syncDiagnostics, setSyncDiagnostics] = React.useState(() => readSyncDiagnostics(null));
  const syncTimer = React.useRef(null);
  const generation = React.useRef(0);
  const saveSequence = React.useRef(0);

  const viewport = useViewport();

  const [currency, setCurrency] = React.useState(() => {
    try {
      return localStorage.getItem("pg_currency") || "USD";
    } catch {
      return "USD";
    }
  });
  React.useEffect(() => {
    try { localStorage.setItem('pg_currency', currency); } catch {}
  }, [currency]);
  const currencyCtxVal = React.useMemo(() => {
    const fx = FX[currency] || FX.USD;
    return { ...fx, fmt: (value) => fx.sym + f(Number(value || 0) * (fx.rate || 1)) };
  }, [currency]);

  const [isOnline, setIsOnline] = React.useState(() => {
    try {
      return navigator.onLine;
    } catch {
      return true;
    }
  });

  React.useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      const currentGeneration = generation.current;
      triggerQueueFlush(workspaceOwner ?? null).finally(() => {
        if (generation.current === currentGeneration) setSyncDiagnostics(readSyncDiagnostics(workspaceOwner ?? null));
      }).catch(() => {});
    };
    const onOffline = () => {
      setIsOnline(false);
      setSyncDiagnostics(readSyncDiagnostics(workspaceOwner ?? null));
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [workspaceOwner]);

  React.useEffect(() => {
    const currentGeneration = ++generation.current;
    clearTimeout(syncTimer.current);
    setSyncStatus(workspaceOwner ? "loading" : null);
    setSyncDiagnostics(readSyncDiagnostics(workspaceOwner ?? null));
    if (workspaceOwner === undefined) return;
    if (workspaceOwner === null) {
      setWorkspace({ owner: null, data: readLocalWorkspace() });
      return;
    }
    (async () => {
      await triggerQueueFlush(workspaceOwner);
      const data = await loadData(workspaceOwner, { strict: true });
      if (currentGeneration !== generation.current) return;
      setWorkspace({ owner: workspaceOwner, data });
      setSyncDiagnostics(readSyncDiagnostics(workspaceOwner));
      setSyncStatus(null);
    })().catch(() => {
      if (currentGeneration !== generation.current) return;
      setWorkspace({ owner: workspaceOwner, data: readLocalWorkspace(workspaceOwner) });
      setSyncStatus("error");
    });
    return () => { generation.current++; clearTimeout(syncTimer.current); };
  }, [workspaceOwner]);

  const syncAppData = React.useCallback((nextData, { requireCloudConfirmation = false, trackerImport } = {}) => {
    if (!workspaceReady) return false;
    const currentGeneration = generation.current;
    const save = ++saveSequence.current;
    if (!requireCloudConfirmation && !trackerImport) setWorkspace({ owner: workspaceOwner, data: nextData });
    setSyncStatus("syncing");
    return saveData(nextData, workspaceOwner, appData, { trackerImport }).then(({ cloud, data, importedBets }) => {
      if (currentGeneration !== generation.current) return false;
      if (save !== saveSequence.current) return importedBets ?? true;
      setWorkspace({ owner: workspaceOwner, data });
      setSyncStatus(cloud ? "saved" : "local");
      setSyncDiagnostics(readSyncDiagnostics(workspaceOwner));
      clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => setSyncStatus(null), 2000);
      return importedBets ?? true;
    }).catch(() => {
      if (currentGeneration !== generation.current || save !== saveSequence.current) return false;
      setWorkspace({ owner: workspaceOwner, data: readLocalWorkspace(workspaceOwner) });
      setSyncStatus("error");
      setSyncDiagnostics(readSyncDiagnostics(workspaceOwner));
      return false;
    });
  }, [appData, workspaceReady, workspaceOwner]);

  const [showCalcSearch, setShowCalcSearch] = React.useState(false);
  const [showOnboarding, setShowOnboarding] = React.useState(() => {
    try {
      return !localStorage.getItem(onboardingKey);
    } catch {
      return false;
    }
  });
  const dismissOnboarding = React.useCallback(() => {
    try {
      localStorage.setItem(onboardingKey, "1");
    } catch {}
    setShowOnboarding(false);
  }, [onboardingKey]);

  return {
    darkMode,
    toggleTheme,
    compactMode,
    toggleCompact,
    appData,
    syncAppData: workspaceReady ? syncAppData : undefined,
    workspaceReady,
    syncStatus,
    syncDiagnostics,
    winW: viewport.width,
    viewport,
    isMobile: viewport.isMobile,
    isTablet: viewport.isTablet,
    isDesktop: viewport.isDesktop,
    currency,
    setCurrency,
    currencyCtxVal,
    isOnline,
    showCalcSearch,
    setShowCalcSearch,
    showOnboarding,
    dismissOnboarding,
  };
}
