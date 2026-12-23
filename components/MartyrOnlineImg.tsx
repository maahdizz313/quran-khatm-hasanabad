"use client";

import { useEffect, useState } from "react";

const REMOTE_ORIGIN = "https://quran-khatm-hasanabad.onrender.com";

function resolveUrl(src: string): string {
  if (!src || src.startsWith("http")) return src;
  if (typeof window !== "undefined") {
    const w = window as unknown as {
      NooraNative?: unknown;
      Capacitor?: { isNativePlatform?: () => boolean };
    };
    const isNative =
      Boolean(w.NooraNative) ||
      Boolean(w.Capacitor?.isNativePlatform && w.Capacitor.isNativePlatform());
    if (isNative && src.startsWith("/shohada/")) {
      return `${REMOTE_ORIGIN}${src}`;
    }
  }
  return src;
}

export default function MartyrOnlineImg({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    const sync = () => {
      setIsOffline(!navigator.onLine);
      if (navigator.onLine) setFailed(false);
      setResolvedSrc(resolveUrl(src));
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, [src]);

  if (isOffline || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1 bg-[#0B1D2E]/90 p-2 text-center text-amber-500 ${className || ""}`}
      >
        <span className="text-2xl">📡</span>
        <span className="text-[10px] font-bold leading-4">
          برای نمایش تصویر اینترنت را روشن کنید
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
