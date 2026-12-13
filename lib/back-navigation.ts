"use client";

import { useEffect, useRef } from "react";

type BackEntry = {
  id: number;
  priority: number;
  onBack: () => void;
  pushedBrowserHistory: boolean;
};

let nextEntryId = 1;
const activeBackStack: BackEntry[] = [];

export function isNativeAndroidShell(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    NooraNative?: unknown;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  return Boolean(w.NooraNative) || Boolean(w.Capacitor?.isNativePlatform && w.Capacitor.isNativePlatform());
}

export function dispatchTopBackHandler(): boolean {
  if (activeBackStack.length === 0) return false;
  let bestIdx = 0;
  for (let i = 1; i < activeBackStack.length; i++) {
    const cur = activeBackStack[i];
    const best = activeBackStack[bestIdx];
    if (cur.priority > best.priority || (cur.priority === best.priority && cur.id > best.id)) {
      bestIdx = i;
    }
  }
  const [top] = activeBackStack.splice(bestIdx, 1);
  if (!top) return false;
  top.onBack();
  return true;
}

export function useBackHandler(active: boolean, onBack: () => void, priority = 10) {
  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;

    const id = nextEntryId++;
    let pushedBrowserHistory = false;

    if (!isNativeAndroidShell()) {
      try {
        window.history.pushState({ ...(window.history.state || {}), __nooraLayer: id }, "");
        pushedBrowserHistory = true;
      } catch {}
    }

    const entry: BackEntry = {
      id,
      priority,
      onBack: () => onBackRef.current(),
      pushedBrowserHistory,
    };
    activeBackStack.push(entry);

    return () => {
      const idx = activeBackStack.findIndex((item) => item.id === id);
      if (idx !== -1) {
        activeBackStack.splice(idx, 1);
        if (pushedBrowserHistory && window.history.state?.__nooraLayer === id) {
          try {
            window.history.back();
          } catch {}
        }
      }
    };
  }, [active, priority]);
}
