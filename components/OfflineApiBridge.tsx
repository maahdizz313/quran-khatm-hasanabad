"use client";

import { useEffect } from "react";

const REMOTE_ORIGIN = "https://quran-khatm-hasanabad.onrender.com";
const FALLBACK_ORIGIN = "https://khatmshahidan.apps.teh11.abrhapaas.com";
const SERVER_UNREACHABLE_MESSAGE =
  "اینترنت گوشی متصل است اما پاسخی از سرور دریافت نشد (سرور در حال آماده‌سازی است یا مسیر اینترنت ناپایدار است). ۱۰ ثانیه دیگر دوباره تلاش کنید.";

type EnrichedVerse = {
  assignment_id: number;
  khatm_id: number;
  khatm_number: number;
  verse_id: number;
  global_number: number;
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  translation: string | null;
  page: number;
  juz: number;
  hizb: number;
};

type QuranBundle = {
  verses: EnrichedVerse[];
  pageStarts: [number, number][];
  juzStarts: [number, number][];
  hizbStarts: [number, number][];
};

let quranCache: QuranBundle | null = null;
let quranIndexCache: Map<string, number> | null = null;
let duasCache: { index: unknown[]; byId: Record<string, Record<string, unknown>> } | null = null;
let galleryCache: Record<string, string[]> | null = null;

function isNativeOfflineApp(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    NooraNative?: unknown;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  const isNative =
    Boolean(w.NooraNative) ||
    Boolean(w.Capacitor?.isNativePlatform && w.Capacitor.isNativePlatform());
  if (isNative) return true;

  const isLocalDev =
    process.env.NODE_ENV === "development" ||
    window.location.port !== "" ||
    window.location.hostname === "127.0.0.1";
  if (isLocalDev) return false;

  return window.location.hostname === "localhost";
}

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

async function fetchWithTimeout(url: string, init?: RequestInit, ms = 25000): Promise<Response> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await originalFetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
}

async function fetchRemoteApi(pathWithQuery: string, init?: RequestInit, ms = 25000): Promise<Response> {
  try {
    const primary = await fetchWithTimeout(`${REMOTE_ORIGIN}${pathWithQuery}`, init, ms);
    if (primary.ok || primary.status < 500) return primary;
  } catch {
    // fallback
  }
  return await fetchWithTimeout(`${FALLBACK_ORIGIN}${pathWithQuery}`, init, 15000);
}

let originalFetch: typeof window.fetch;

async function getQuranBundle(): Promise<{ bundle: QuranBundle; indexMap: Map<string, number> }> {
  if (quranCache && quranIndexCache) {
    return { bundle: quranCache, indexMap: quranIndexCache };
  }
  const res = await originalFetch("/offline-data/quran.json");
  const bundle = (await res.json()) as QuranBundle;
  const map = new Map<string, number>();
  bundle.verses.forEach((v, idx) => map.set(`${v.surah_number}:${v.ayah_number}`, idx));
  quranCache = bundle;
  quranIndexCache = map;
  return { bundle, indexMap: map };
}

function resolveDivSlice(
  starts: [number, number][],
  num: number,
  indexMap: Map<string, number>,
  verses: EnrichedVerse[]
): EnrichedVerse[] {
  const safe = Math.max(1, Math.min(starts.length, num));
  const [sS, sA] = starts[safe - 1];
  const startIdx = indexMap.get(`${sS}:${sA}`) ?? 0;
  let endIdx = verses.length;
  if (safe < starts.length) {
    const [eS, eA] = starts[safe];
    endIdx = indexMap.get(`${eS}:${eA}`) ?? verses.length;
  }
  return verses.slice(startIdx, endIdx);
}

function getLocalHistory(): EnrichedVerse[] {
  try {
    return JSON.parse(localStorage.getItem("noora_offline_history") || "[]");
  } catch {
    return [];
  }
}

function pushLocalHistory(v: EnrichedVerse) {
  try {
    const list = getLocalHistory();
    const updated = [v, ...list.filter((item) => item.global_number !== v.global_number)].slice(0, 40);
    localStorage.setItem("noora_offline_history", JSON.stringify(updated));
  } catch {
    // ignore storage quota
  }
}

const OFFLINE_KHATM_MESSAGE =
  "اتصال اینترنت برقرار نیست. تا زمانی که اینترنت وصل نشود، امکان استفاده از بخش ختم آیه‌ای وجود ندارد؛ اما بقیه بخش‌های برنامه (قرآن کریم (متن کامل)، ادعیه و زیارات منتخب، یادمان شهدا، اوقات شرعی و بازی سفیران) بدون اینترنت کاملاً در دسترس هستند.";

const OFFLINE_SAFIRAN_ACCOUNTS_KEY = "noora_safiran_offline_accounts_v1";

type OfflineSafiranAccount = {
  id: string;
  fullName: string;
  username: string;
  password: string;
  bestWave: number;
  bestScore: number;
  utopiaLevel: number;
  saveState: Record<string, unknown>;
  dailyUsedSeconds: number;
  dailyUsageDate: string;
  needsCloudSync?: boolean;
};

function getOfflineTehranDateKey(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function normalizeOfflineUsername(raw: string): string {
  return String(raw || "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .trim()
    .toLowerCase();
}

function readOfflineSafiranAccounts(): Record<string, OfflineSafiranAccount> {
  try {
    const raw = localStorage.getItem(OFFLINE_SAFIRAN_ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeOfflineSafiranAccounts(map: Record<string, OfflineSafiranAccount>) {
  try {
    localStorage.setItem(OFFLINE_SAFIRAN_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {}
}

function parseJsonBody(init?: RequestInit): Record<string, unknown> {
  try {
    if (init?.body && typeof init.body === "string") {
      return JSON.parse(init.body) as Record<string, unknown>;
    }
  } catch {}
  return {};
}

async function handleOfflineFirstSafiranApi(
  pathname: string,
  search: string,
  init?: RequestInit
): Promise<Response> {
  const body = parseJsonBody(init);
  const today = getOfflineTehranDateKey();
  const accounts = readOfflineSafiranAccounts();

  if (pathname === "/api/safiran/register") {
    const fullName = String(body.fullName || "").replace(/s+/g, " ").trim();
    const rawUser = String(body.username || "").trim();
    const normUser = normalizeOfflineUsername(rawUser);
    const password = String(body.password || "");

    if (fullName.length < 3) {
      return jsonRes({ success: false, message: "نام و نام خانوادگی را کامل وارد کنید." }, 400);
    }
    if (normUser.length < 3) {
      return jsonRes({ success: false, message: "نام کاربری باید حداقل ۳ کاراکتر باشد." }, 400);
    }
    if (password.length < 4) {
      return jsonRes({ success: false, message: "رمز عبور باید حداقل ۴ کاراکتر باشد." }, 400);
    }

    if (navigator.onLine) {
      try {
        const remote = await fetchRemoteApi(`${pathname}${search}`, init, 8000);
        const data = await remote.clone().json().catch(() => null);
        if (remote.ok && data?.success && data?.player) {
          accounts[normUser] = {
            id: String(data.player.id),
            fullName: String(data.player.fullName || fullName),
            username: normUser,
            password,
            bestWave: Number(data.player.bestWave || 0),
            bestScore: Number(data.player.bestScore || 0),
            utopiaLevel: Number(data.player.utopiaLevel || 0),
            saveState: (data.player.saveState as Record<string, unknown>) || {},
            dailyUsedSeconds: Number(data.player.dailyUsedSeconds || 0),
            dailyUsageDate: String(data.player.dailyUsageDate || today),
            needsCloudSync: false,
          };
          writeOfflineSafiranAccounts(accounts);
          return jsonRes(data, 200);
        }
        if (remote.status >= 400 && remote.status < 500 && data?.message) {
          return jsonRes(data, remote.status);
        }
      } catch {}
    }

    if (accounts[normUser]) {
      return jsonRes(
        { success: false, message: "این نام کاربری قبلاً ثبت شده است. از بخش «ورود به حساب قبلی» وارد شوید." },
        409
      );
    }

    const created: OfflineSafiranAccount = {
      id: `offline_${normUser}_${Date.now()}`,
      fullName,
      username: normUser,
      password,
      bestWave: 0,
      bestScore: 0,
      utopiaLevel: 0,
      saveState: {},
      dailyUsedSeconds: 0,
      dailyUsageDate: today,
      needsCloudSync: true,
    };
    accounts[normUser] = created;
    writeOfflineSafiranAccounts(accounts);
    return jsonRes({ success: true, offlineMode: true, player: created }, 200);
  }

  if (pathname === "/api/safiran/login") {
    const normUser = normalizeOfflineUsername(String(body.username || ""));
    const password = String(body.password || "");

    if (navigator.onLine) {
      try {
        const remote = await fetchRemoteApi(`${pathname}${search}`, init, 8000);
        const data = await remote.clone().json().catch(() => null);
        if (remote.ok && data?.success && data?.player) {
          accounts[normUser] = {
            id: String(data.player.id),
            fullName: String(data.player.fullName || normUser),
            username: normUser,
            password,
            bestWave: Number(data.player.bestWave || 0),
            bestScore: Number(data.player.bestScore || 0),
            utopiaLevel: Number(data.player.utopiaLevel || 0),
            saveState: (data.player.saveState as Record<string, unknown>) || {},
            dailyUsedSeconds: Number(data.player.dailyUsedSeconds || 0),
            dailyUsageDate: String(data.player.dailyUsageDate || today),
            needsCloudSync: false,
          };
          writeOfflineSafiranAccounts(accounts);
          return jsonRes(data, 200);
        }
        if (remote.status >= 400 && remote.status < 500 && data?.message) {
          return jsonRes(data, remote.status);
        }
      } catch {}
    }

    const localAcc = accounts[normUser];
    if (!localAcc) {
      return jsonRes(
        {
          success: false,
          message: "این حساب روی این گوشی ذخیره نشده است. برای اولین ورود اینترنت را روشن کنید یا یک حساب جدید بسازید.",
        },
        404
      );
    }
    if (localAcc.password && localAcc.password !== password) {
      return jsonRes({ success: false, message: "رمز عبور اشتباه است." }, 401);
    }
    return jsonRes({ success: true, offlineMode: true, player: localAcc }, 200);
  }

  if (pathname === "/api/safiran/sync") {
    const playerId = String(body.playerId || "");
    const addPlayedSeconds = Math.max(0, Number(body.addPlayedSeconds || 0));
    const entry = Object.values(accounts).find((a) => a.id === playerId);

    let nextUsed = addPlayedSeconds;
    let nextWave = Number(body.bestWave || 0);
    let nextScore = Number(body.bestScore || 0);
    let nextUtopia = Number(body.utopiaLevel || 0);
    let nextSave = (body.saveState as Record<string, unknown>) || {};

    if (entry) {
      const prevUsed = entry.dailyUsageDate === today ? entry.dailyUsedSeconds : 0;
      nextUsed = Math.min(1800, prevUsed + addPlayedSeconds);
      nextWave = Math.max(entry.bestWave, nextWave);
      nextScore = Math.max(entry.bestScore, nextScore);
      nextUtopia = Math.max(entry.utopiaLevel, nextUtopia);
      if (body.saveState && typeof body.saveState === "object") {
        nextSave = body.saveState as Record<string, unknown>;
      } else {
        nextSave = entry.saveState || {};
      }
      entry.dailyUsedSeconds = nextUsed;
      entry.dailyUsageDate = today;
      entry.bestWave = nextWave;
      entry.bestScore = nextScore;
      entry.utopiaLevel = nextUtopia;
      entry.saveState = nextSave;
      writeOfflineSafiranAccounts(accounts);
    }

    if (navigator.onLine && playerId && !playerId.startsWith("offline_")) {
      try {
        const remote = await fetchRemoteApi(`${pathname}${search}`, init, 8000);
        if (remote.ok) return remote;
      } catch {}
    }

    return jsonRes(
      {
        success: true,
        offlineMode: true,
        dailyUsedSeconds: nextUsed,
        dailyUsageDate: today,
        bestWave: nextWave,
        bestScore: nextScore,
        utopiaLevel: nextUtopia,
        saveState: nextSave,
      },
      200
    );
  }

  if (pathname === "/api/safiran/score") {
    const playerId = String(body.playerId || "");
    const entry = Object.values(accounts).find((a) => a.id === playerId);
    if (entry) {
      entry.bestWave = Math.max(entry.bestWave, Number(body.waveReached || 0));
      entry.bestScore = Math.max(entry.bestScore, Number(body.score || 0));
      entry.utopiaLevel = Math.max(entry.utopiaLevel, Number(body.utopiaLevel || 0));
      writeOfflineSafiranAccounts(accounts);
    }
    if (navigator.onLine && playerId && !playerId.startsWith("offline_")) {
      try {
        const remote = await fetchRemoteApi(`${pathname}${search}`, init, 8000);
        if (remote.ok) return remote;
      } catch {}
    }
    return jsonRes({ success: true, offlineMode: true }, 200);
  }

  if (pathname === "/api/safiran/leaderboard") {
    if (navigator.onLine) {
      try {
        const remote = await fetchRemoteApi(`${pathname}${search}`, init, 8000);
        if (remote.ok) return remote;
      } catch {}
    }
    const qs = new URLSearchParams(search);
    const pId = qs.get("playerId") || "";
    const sorted = Object.values(accounts)
      .sort((a, b) => b.bestScore - a.bestScore || b.bestWave - a.bestWave)
      .map((acc, idx) => ({
        id: acc.id,
        name: acc.fullName,
        rank: idx + 1,
        rankTitle: acc.bestWave >= 10 ? "فرمانده نور" : acc.bestWave >= 4 ? "نگهبان خیمه" : "سفیر تازه‌نفس",
        bestWave: acc.bestWave,
        utopiaLevel: acc.utopiaLevel,
        score: acc.bestScore,
        isPlayer: acc.id === pId,
      }));
    const myEntry = sorted.find((e) => e.id === pId) || null;
    return jsonRes({ success: true, offlineMode: true, entries: sorted, myEntry }, 200);
  }

  return jsonRes({ success: true, offlineMode: true }, 200);
}

export default function OfflineApiBridge() {
  useEffect(() => {
    if (!isNativeOfflineApp()) return;
    const w = window as unknown as { __nooraOfflinePatched?: boolean };
    if (w.__nooraOfflinePatched) return;
    w.__nooraOfflinePatched = true;

    originalFetch = window.fetch.bind(window);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
    }
    if ("caches" in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
    }

    const OrigAudio = window.Audio;
    const PatchedAudio = function (src?: string) {
      let resolved = src;
      if (
        typeof src === "string" &&
        (src.startsWith("/audio/") || src.startsWith("/shohada/wills/") || src === "/shohada-music.mp3")
      ) {
        resolved = `${REMOTE_ORIGIN}${src}`;
      }
      return new OrigAudio(resolved);
    } as unknown as typeof window.Audio;
    PatchedAudio.prototype = OrigAudio.prototype;
    window.Audio = PatchedAudio;

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const rawUrl =
        typeof input === "string"
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;

      const parsed = new URL(rawUrl, window.location.origin);
      const pathname = parsed.pathname;

      if (!pathname.startsWith("/api/")) {
        return originalFetch(input, init);
      }

      // 0. /api/safiran/* (Offline-First Local Account + Cloud Sync)
      if (pathname.startsWith("/api/safiran/")) {
        return handleOfflineFirstSafiranApi(pathname, parsed.search, init);
      }

      // 1. /api/verses/custom (100% offline local Quran)
      if (pathname === "/api/verses/custom") {
        const { bundle, indexMap } = await getQuranBundle();
        const mode = parsed.searchParams.get("mode") || "surah";
        let slice: EnrichedVerse[] = [];
        if (mode === "page") {
          slice = resolveDivSlice(bundle.pageStarts, Number(parsed.searchParams.get("page") || 1), indexMap, bundle.verses);
        } else if (mode === "juz") {
          slice = resolveDivSlice(bundle.juzStarts, Number(parsed.searchParams.get("juz") || 1), indexMap, bundle.verses);
        } else if (mode === "hizb") {
          slice = resolveDivSlice(bundle.hizbStarts, Number(parsed.searchParams.get("hizb") || 1), indexMap, bundle.verses);
        } else {
          const surah = Number(parsed.searchParams.get("surah") || 1);
          slice = bundle.verses.filter((v) => v.surah_number === surah);
        }
        const first = slice[0];
        return jsonRes({
          success: true,
          meta: { page: first?.page ?? 1, juz: first?.juz ?? 1, hizb: first?.hizb ?? 1 },
          verses: slice,
        });
      }

      // 2. /api/duas (100% offline local Duas)
      if (pathname === "/api/duas") {
        if (!duasCache) {
          const r = await originalFetch("/offline-data/duas.json");
          duasCache = await r.json();
        }
        const id = parsed.searchParams.get("id");
        if (!id) {
          return jsonRes({ success: true, duas: duasCache?.index || [] });
        }
        const rawDua = duasCache?.byId?.[id];
        if (!rawDua) {
          return jsonRes({ success: false, message: "دعا یافت نشد" }, 404);
        }
        const dua = { ...rawDua };
        if (typeof dua.audioUrl === "string" && dua.audioUrl.startsWith("/audio/")) {
          dua.audioUrl = `${REMOTE_ORIGIN}${dua.audioUrl}`;
        }
        return jsonRes({ success: true, dua });
      }

      // 3. /api/shohada-gallery (Online images from REMOTE_ORIGIN, offline notice when disconnected)
      if (pathname === "/api/shohada-gallery") {
        if (!navigator.onLine) {
          return jsonRes(
            {
              success: false,
              offline: true,
              images: [],
              message: "برای مشاهده تصاویر و آلبوم عکس شهدا، اینترنت گوشی را روشن کنید.",
            },
            503
          );
        }
        if (!galleryCache) {
          const r = await originalFetch("/offline-data/shohada-gallery.json");
          galleryCache = await r.json();
        }
        const id = parsed.searchParams.get("id") || "";
        const rawList = galleryCache?.[id] || [];
        const fullUrls = rawList.map((img) =>
          img.startsWith("http") ? img : `${REMOTE_ORIGIN}${img}`
        );
        return jsonRes({ success: true, images: fullUrls });
      }

      // 4. /api/stats (Requires internet for live global Khatm stats)
      if (pathname === "/api/stats") {
        if (!navigator.onLine) {
          return jsonRes({ success: false, offline: true, message: OFFLINE_KHATM_MESSAGE }, 503);
        }
        try {
          const remote = await fetchRemoteApi("/api/stats", { cache: "no-store" }, 25000);
          if (remote.ok) return remote;
        } catch {
          // timeout
        }
        return jsonRes({ success: false, offline: false, message: SERVER_UNREACHABLE_MESSAGE }, 503);
      }

      // 5. /api/verses/next (Requires internet for Khatm-e-Ayeh)
      if (pathname === "/api/verses/next") {
        if (!navigator.onLine) {
          return jsonRes({ success: false, offline: true, message: OFFLINE_KHATM_MESSAGE }, 503);
        }
        try {
          const remote = await fetchRemoteApi(
            "/api/verses/next",
            { method: "POST", cache: "no-store" },
            25000
          );
          if (remote.ok) {
            const data = await remote.clone().json();
            if (data?.verse) pushLocalHistory(data.verse);
            return remote;
          }
        } catch {
          // timeout
        }
        return jsonRes({ success: false, offline: false, message: SERVER_UNREACHABLE_MESSAGE }, 503);
      }

      // 6. /api/verses/history
      if (pathname === "/api/verses/history") {
        if (navigator.onLine) {
          try {
            const remote = await fetchWithTimeout(`${REMOTE_ORIGIN}/api/verses/history`, { cache: "no-store" }, 3000);
            if (remote.ok) return remote;
          } catch {
            // fallback
          }
        }
        return jsonRes({ success: true, verses: getLocalHistory() });
      }

      // 7. /api/tafsir
      if (pathname === "/api/tafsir") {
        if (navigator.onLine) {
          try {
            return await fetchWithTimeout(`${REMOTE_ORIGIN}/api/tafsir`, init, 8000);
          } catch {
            // fallback
          }
        }
        return jsonRes({
          success: true,
          tafsir: "در حالت آفلاین، متن و ترجمه کامل آیه در دسترس شماست. برای دریافت تفسیر هوشمند، اینترنت گوشی را روشن کنید.",
        });
      }

      return originalFetch(input, init);
    };
  }, []);

  return null;
}
