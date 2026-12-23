export function isNooraNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    NooraNative?: unknown;
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
    };
  };

  const ua = window.navigator?.userAgent || "";
  if (ua.includes("NooraAndroidApp")) return true;
  if (Boolean(w.NooraNative)) return true;
  if (w.Capacitor?.isNativePlatform && w.Capacitor.isNativePlatform()) return true;

  const platform = w.Capacitor?.getPlatform?.();
  if (platform === "android" || platform === "ios") return true;

  const proto = window.location?.protocol || "";
  if (proto === "capacitor:" || proto === "file:") return true;

  const host = window.location?.hostname || "";
  if ((host === "localhost" || host === "127.0.0.1") && /Android/i.test(ua)) {
    return true;
  }

  return false;
}

export function isStandaloneOrNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  if (isNooraNativeApp()) return true;
  const standalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(standalone);
}
