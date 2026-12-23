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
const pendingSuppressTimers: number[] = [];
let lastCleanedLayerId: number | null = null;
let lastCleanedLayerPath: string | null = null;

export function isNativeAndroidShell(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    NooraNative?: unknown;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  return Boolean(w.NooraNative) || Boolean(w.Capacitor?.isNativePlatform && w.Capacitor.isNativePlatform());
}

export function consumeSuppressedPopState(): boolean {
  if (pendingSuppressTimers.length === 0) return false;
  const timerId = pendingSuppressTimers.shift();
  if (timerId !== undefined && typeof window !== "undefined") {
    window.clearTimeout(timerId);
  }
  return true;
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
    const pushedPath = window.location.pathname;

    if (!isNativeAndroidShell()) {
      try {
        const nextState = { ...(window.history.state || {}), __nooraLayer: id };
        if (
          lastCleanedLayerId !== null &&
          lastCleanedLayerPath === pushedPath &&
          window.history.state?.__nooraLayer === lastCleanedLayerId
        ) {
          window.history.replaceState(nextState, "");
          lastCleanedLayerId = null;
          lastCleanedLayerPath = null;
        } else {
          window.history.pushState(nextState, "");
        }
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
        if (pushedBrowserHistory && !isNativeAndroidShell()) {
          if (
            window.location.pathname === pushedPath &&
            window.history.state?.__nooraLayer === id
          ) {
            lastCleanedLayerId = id;
            lastCleanedLayerPath = pushedPath;
          }
          window.setTimeout(() => {
            if (lastCleanedLayerId === id) {
              lastCleanedLayerId = null;
              lastCleanedLayerPath = null;
            }
            if (
              window.location.pathname === pushedPath &&
              window.history.state?.__nooraLayer === id
            ) {
              const timerId = window.setTimeout(() => {
                const tIdx = pendingSuppressTimers.indexOf(timerId);
                if (tIdx !== -1) pendingSuppressTimers.splice(tIdx, 1);
              }, 400);
              pendingSuppressTimers.push(timerId);
              try {
                window.history.back();
              } catch {
                window.clearTimeout(timerId);
                const tIdx = pendingSuppressTimers.indexOf(timerId);
                if (tIdx !== -1) pendingSuppressTimers.splice(tIdx, 1);
              }
            }
          }, 0);
        }
      }
    };
  }, [active, priority]);
}
