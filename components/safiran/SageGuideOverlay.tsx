"use client";

import React, { useEffect, useState } from "react";

export type SageTargetPoint = {
  x: number;
  y: number;
  radius?: number;
  label?: string;
};

type SageGuideProps = {
  message: string;
  badge?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  minimized?: boolean;
  onRestore?: () => void;
  compact?: boolean;
  backdrop?: boolean;
  centered?: boolean;
  targetPoint?: SageTargetPoint | null;
};

const cutoutUrlMemoryCache = new Map<string, string>();
const cutoutPendingCache = new Map<string, Promise<string | null>>();

function computeCleanCutoutOnce(candidates: string[]): Promise<string | null> {
  const cacheKey = candidates.join("|");
  const hit = cutoutUrlMemoryCache.get(cacheKey);
  if (hit) return Promise.resolve(hit);
  const pending = cutoutPendingCache.get(cacheKey);
  if (pending) return pending;

  const task = new Promise<string | null>((resolve) => {
    let idx = 0;
    const tryLoad = () => {
      if (idx >= candidates.length) {
        resolve(null);
        return;
      }
      const src = candidates[idx++];
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const rawW = img.naturalWidth || img.width;
          const rawH = img.naturalHeight || img.height;
          const maxDim = 240;
          const scale = Math.min(1, maxDim / Math.max(1, rawW, rawH));
          const w = Math.max(1, Math.round(rawW * scale));
          const h = Math.max(1, Math.round(rawH * scale));

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            cutoutUrlMemoryCache.set(cacheKey, src);
            resolve(src);
            return;
          }

          ctx.drawImage(img, 0, 0, w, h);
          const imageData = ctx.getImageData(0, 0, w, h);
          const data = imageData.data;

          const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
          let bgR = 0, bgG = 0, bgB = 0;
          for (const c of corners) {
            bgR += data[c];
            bgG += data[c + 1];
            bgB += data[c + 2];
          }
          bgR /= 4;
          bgG /= 4;
          bgB /= 4;

          const totalPixels = w * h;
          const visited = new Uint8Array(totalPixels);
          const isBg = new Uint8Array(totalPixels);
          const queue = new Int32Array(totalPixels);
          let head = 0;
          let tail = 0;

          const matchesBg = (pIdx: number) => {
            const o = pIdx * 4;
            const dr = data[o] - bgR;
            const dg = data[o + 1] - bgG;
            const db = data[o + 2] - bgB;
            return dr * dr + dg * dg + db * db < 1936;
          };

          for (let x = 0; x < w; x++) {
            const top = x;
            const bot = (h - 1) * w + x;
            if (!visited[top] && matchesBg(top)) { visited[top] = 1; isBg[top] = 1; queue[tail++] = top; }
            if (!visited[bot] && matchesBg(bot)) { visited[bot] = 1; isBg[bot] = 1; queue[tail++] = bot; }
          }
          for (let y = 0; y < h; y++) {
            const left = y * w;
            const right = y * w + (w - 1);
            if (!visited[left] && matchesBg(left)) { visited[left] = 1; isBg[left] = 1; queue[tail++] = left; }
            if (!visited[right] && matchesBg(right)) { visited[right] = 1; isBg[right] = 1; queue[tail++] = right; }
          }

          while (head < tail) {
            const cur = queue[head++];
            const cx = cur % w;
            const cy = (cur - cx) / w;
            if (cx > 0) { const n = cur - 1; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
            if (cx < w - 1) { const n = cur + 1; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
            if (cy > 0) { const n = cur - w; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
            if (cy < h - 1) { const n = cur + w; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
          }

          let minX = w, minY = h, maxX = 0, maxY = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const p = y * w + x;
              const o = p * 4;
              if (isBg[p]) {
                data[o + 3] = 0;
              } else {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }

          ctx.putImageData(imageData, 0, 0);
          let outUrl = "";
          if (maxX > minX && maxY > minY) {
            const cropW = maxX - minX + 1;
            const cropH = maxY - minY + 1;
            const cropped = document.createElement("canvas");
            cropped.width = cropW;
            cropped.height = cropH;
            const cCtx = cropped.getContext("2d");
            if (cCtx) {
              cCtx.drawImage(canvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
              outUrl = cropped.toDataURL("image/png");
            }
          }
          if (!outUrl) outUrl = canvas.toDataURL("image/png");
          cutoutUrlMemoryCache.set(cacheKey, outUrl);
          resolve(outUrl);
        } catch {
          cutoutUrlMemoryCache.set(cacheKey, src);
          resolve(src);
        }
      };
      img.onerror = tryLoad;
      img.src = src;
    };
    tryLoad();
  });

  cutoutPendingCache.set(cacheKey, task);
  return task;
}

function useCleanCharacterCutout(candidates: string[]) {
  const cacheKey = candidates.join("|");
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(() => cutoutUrlMemoryCache.get(cacheKey) || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    computeCleanCutoutOnce(candidates).then((url) => {
      if (cancelled) return;
      if (url) setCutoutUrl(url);
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [cacheKey]);

  return { cutoutUrl, failed };
}

export function SageAvatarSvg({
  size = 180,
}: {
  talking?: boolean;
  size?: number;
}) {
  const height = Math.round(size * 1.25);
  const { cutoutUrl, failed } = useCleanCharacterCutout([
    "/images/safiran/baba-dana.jpg",
    "/images/safiran/baba-dana.png",
    "/images/safiran/baba-dana.jpeg",
  ]);

  return (
    <div style={{ width: size, height }} className="relative select-none">
      {cutoutUrl ? (
        <img
          src={cutoutUrl}
          alt="بابا دانا"
          draggable={false}
          className="h-full w-full object-contain object-bottom drop-shadow-[0_12px_20px_rgba(15,23,42,0.45)]"
        />
      ) : failed ? (
        <div className="flex h-full w-full items-center justify-center text-6xl">
          {"👴"}
        </div>
      ) : null}
    </div>
  );
}

export default function SageGuideOverlay({
  message,
  badge = "بابا دانا",
  actionLabel,
  onAction,
  onDismiss,
  minimized = false,
  onRestore,
  compact = false,
  backdrop = false,
  centered = false,
  targetPoint = null,
}: SageGuideProps) {
  const { cutoutUrl } = useCleanCharacterCutout([
    "/images/safiran/baba-dana.jpg",
    "/images/safiran/baba-dana.png",
    "/images/safiran/baba-dana.jpeg",
  ]);

  const overlayContainerRef = React.useRef<HTMLDivElement | null>(null);
  const cardWrapRef = React.useRef<HTMLDivElement | null>(null);
  const [arrowGeom, setArrowGeom] = useState<{
    sx: number;
    sy: number;
    cx: number;
    cy: number;
    ex: number;
    ey: number;
    angleDeg: number;
    tx: number;
    ty: number;
    radius: number;
  } | null>(null);

  useEffect(() => {
    if (!centered || !targetPoint || minimized) {
      setArrowGeom(null);
      return;
    }

    const computeArrow = () => {
      const container = overlayContainerRef.current;
      const card = cardWrapRef.current;
      if (!container || !card) return;

      const stageW = container.clientWidth || 1;
      const stageH = container.clientHeight || 1;
      const cardCenterX = card.offsetLeft + card.offsetWidth / 2;
      const cardCenterY = card.offsetTop + card.offsetHeight / 2;
      const halfW = card.offsetWidth / 2;
      const halfH = card.offsetHeight / 2;

      const tx = Math.max(20, Math.min(stageW - 20, targetPoint.x));
      const ty = Math.max(20, Math.min(stageH - 20, targetPoint.y));
      const radius = targetPoint.radius ?? 34;

      const dx = tx - cardCenterX;
      const dy = ty - cardCenterY;
      const dist = Math.hypot(dx, dy);
      if (dist < 12) {
        setArrowGeom(null);
        return;
      }

      const ux = dx / dist;
      const uy = dy / dist;

      // نقطه خروج فلش از لبه کادر مرکزی بابا دانا
      const scaleX = Math.abs(ux) > 0.001 ? halfW / Math.abs(ux) : 9999;
      const scaleY = Math.abs(uy) > 0.001 ? halfH / Math.abs(uy) : 9999;
      const edgeT = Math.min(scaleX, scaleY) + 6;
      const sx = cardCenterX + ux * edgeT;
      const sy = cardCenterY + uy * edgeT;

      // نقطه رسیدن فلش درست کنار حلقه هدف
      const endOffset = Math.min(dist * 0.45, radius + 10);
      const ex = tx - ux * endOffset;
      const ey = ty - uy * endOffset;

      // نقطه کنترل انحنای ملایم فلش
      const midX = (sx + ex) / 2;
      const midY = (sy + ey) / 2;
      const perpX = -uy;
      const perpY = ux;
      const bend = Math.min(34, dist * 0.14) * (dx >= 0 ? -1 : 1);
      const cx = midX + perpX * bend;
      const cy = midY + perpY * bend;

      const angleDeg = (Math.atan2(ey - cy, ex - cx) * 180) / Math.PI;
      setArrowGeom({ sx, sy, cx, cy, ex, ey, angleDeg, tx, ty, radius });
    };

    const rafId = window.requestAnimationFrame(computeArrow);
    window.addEventListener("resize", computeArrow);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", computeArrow);
    };
  }, [centered, targetPoint, minimized, message]);

  if (minimized) {
    return (
      <button
        type="button"
        onClick={onRestore}
        title="باز کردن راهنمای بابا دانا"
        className="fixed bottom-2.5 left-2.5 z-50 flex items-center gap-1.5 rounded-2xl border-2 border-amber-500/90 bg-[#fffdf8]/95 px-2.5 py-1 shadow-xl transition hover:scale-105 active:scale-95"
      >
        <span className="text-[11px] font-black text-amber-950">{"راهنمای بابا دانا"}</span>
        {cutoutUrl && (
          <img
            src={cutoutUrl}
            alt="بابا دانا"
            className="h-9 w-9 object-contain object-top"
          />
        )}
      </button>
    );
  }

  if (centered) {
    // جابه‌جایی هوشمند و جزئی کادر مرکزی تا روی خودِ نیروی هدف نیفتد
    const isTargetLeft = Boolean(targetPoint && targetPoint.x < 240);
    const isTargetBottom = Boolean(targetPoint && targetPoint.y > 230);
    const shiftClass = isTargetLeft
      ? "translate-x-10 sm:translate-x-16 -translate-y-2"
      : isTargetBottom
      ? "-translate-y-8 sm:-translate-y-10"
      : "";

    return (
      <div
        ref={overlayContainerRef}
        dir="rtl"
        className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      >
        {backdrop && (
          <div className="absolute inset-0 bg-slate-950/45 transition-opacity" />
        )}

        {/* حلقه نورانی و فلش اشاره‌گر از بابا دانا به سمت همان نیرو */}
        {arrowGeom && (
          <>
            <div
              style={{
                left: `${arrowGeom.tx}px`,
                top: `${arrowGeom.ty}px`,
                width: `${arrowGeom.radius * 2}px`,
                height: `${arrowGeom.radius * 2}px`,
                transform: "translate(-50%, -50%)",
              }}
              className="pointer-events-none absolute z-20 rounded-full border-2 border-amber-300 bg-amber-300/15 shadow-[0_0_26px_rgba(251,191,36,0.95)]"
            >
              <span className="absolute inset-0 rounded-full border-2 border-amber-200 animate-ping opacity-80" />
              {targetPoint?.label && (
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200 bg-slate-950/90 px-2.5 py-0.5 text-[10px] font-black text-amber-300 shadow-md">
                  {targetPoint.label}
                </span>
              )}
            </div>

            <svg
              className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <filter id="sageArrowGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#f59e0b" floodOpacity="0.95" />
                </filter>
              </defs>
              <path
                d={`M ${arrowGeom.sx} ${arrowGeom.sy} Q ${arrowGeom.cx} ${arrowGeom.cy} ${arrowGeom.ex} ${arrowGeom.ey}`}
                fill="none"
                stroke="#0f172a"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d={`M ${arrowGeom.sx} ${arrowGeom.sy} Q ${arrowGeom.cx} ${arrowGeom.cy} ${arrowGeom.ex} ${arrowGeom.ey}`}
                fill="none"
                stroke="#fde047"
                strokeWidth="4.5"
                strokeDasharray="10 6"
                strokeLinecap="round"
                filter="url(#sageArrowGlow)"
              />
              <g
                transform={`translate(${arrowGeom.ex}, ${arrowGeom.ey}) rotate(${arrowGeom.angleDeg})`}
                filter="url(#sageArrowGlow)"
              >
                <polygon
                  points="12,0 -10,-10 -5,0 -10,10"
                  fill="#fde047"
                  stroke="#0f172a"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </>
        )}

        {/* کادر مرکزی بابا دانا */}
        <div className="absolute inset-0 z-40 flex items-center justify-center p-3">
          <div
            ref={cardWrapRef}
            className={`pointer-events-auto relative w-full max-w-[330px] sm:max-w-[400px] transition-transform duration-300 ${shiftClass}`}
          >
            <div className="rounded-3xl border-2 border-amber-400 bg-[#fffdf8]/98 py-3 pr-3.5 pl-[104px] sm:py-3.5 sm:pr-4 sm:pl-[142px] text-right shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
              <div className="mb-1 flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-100/95 px-2 py-0.5 text-[10px] sm:text-[11px] font-black text-amber-950">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  <span>{badge}</span>
                </span>

                {onDismiss && (
                  <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="بستن راهنما"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[11px] font-black text-slate-600 transition hover:bg-rose-100 hover:text-rose-700"
                  >
                    {"✕"}
                  </button>
                )}
              </div>

              <p className="text-[11px] sm:text-[12.5px] font-bold leading-5 sm:leading-6 text-slate-800">
                {message}
              </p>

              {actionLabel && onAction && (
                <div className="mt-2 flex justify-start">
                  <button
                    type="button"
                    onClick={onAction}
                    className="rounded-xl bg-gradient-to-l from-emerald-600 to-teal-700 px-3.5 py-1.5 text-[11px] sm:text-xs font-black text-white shadow-md transition hover:brightness-110 active:scale-95"
                  >
                    {actionLabel}
                  </button>
                </div>
              )}
            </div>

            {/* تصویر بابا دانا کنار کادر مرکزی */}
            <div className="pointer-events-none absolute -bottom-1.5 -left-1.5 sm:-bottom-2 sm:-left-2 z-10">
              <div className="block sm:hidden">
                <SageAvatarSvg talking={true} size={102} />
              </div>
              <div className="hidden sm:block">
                <SageAvatarSvg talking={true} size={140} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {backdrop && (
        <div className="fixed inset-0 z-40 bg-slate-950/55 transition-opacity" />
      )}

      <div
        dir="rtl"
        className={`fixed z-50 left-2 right-2 mx-auto sm:mx-0 sm:right-auto ${
          compact
            ? "bottom-2 sm:left-3 max-w-[440px] sm:w-[460px]"
            : "bottom-3 sm:left-4 max-w-[460px] sm:w-[490px]"
        }`}
      >
        <div className="relative">
          {/* باکس راهنمای واکنش‌گرا برای موبایل و دسکتاپ */}
          <div
            className={`rounded-3xl border-2 border-amber-500/90 bg-[#fffdf8]/98 py-3 pr-3.5 sm:py-4 sm:pr-4 text-right shadow-[0_18px_42px_rgba(15,23,42,0.42)] ${
              compact
                ? "pl-[112px] sm:pl-[175px]"
                : "pl-[124px] sm:pl-[195px]"
            }`}
          >
            <div className="mb-1 flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-100/90 px-2 py-0.5 text-[10px] sm:text-[11px] font-black text-amber-950">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                <span>{badge}</span>
              </span>

              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="بستن راهنما"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[11px] font-black text-slate-600 transition hover:bg-rose-100 hover:text-rose-700"
                >
                  {"✕"}
                </button>
              )}
            </div>

            <p className="text-[11.5px] sm:text-[13px] font-bold leading-5 sm:leading-6 text-slate-800">
              {message}
            </p>

            {actionLabel && onAction && (
              <div className="mt-2 flex justify-start">
                <button
                  type="button"
                  onClick={onAction}
                  className="rounded-xl bg-gradient-to-l from-emerald-700 to-teal-700 px-3.5 py-1.5 text-[11px] sm:text-xs font-black text-amber-100 shadow-sm transition hover:brightness-110 active:scale-95"
                >
                  {actionLabel}
                </button>
              </div>
            )}
          </div>

          {/* تصویر بابا دانا در گوشه پایین-چپ با مقیاس جداگانه برای موبایل و دسکتاپ */}
          <div className="pointer-events-none absolute -bottom-1.5 -left-1.5 sm:-bottom-2 sm:-left-3 z-10">
            <div className="block sm:hidden">
              <SageAvatarSvg talking={true} size={compact ? 112 : 124} />
            </div>
            <div className="hidden sm:block">
              <SageAvatarSvg talking={true} size={compact ? 175 : 195} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
