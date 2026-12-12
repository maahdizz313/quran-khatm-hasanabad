import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { HIZB_STARTS, JUZ_STARTS, PAGE_STARTS } from "@/lib/quran-divisions";

type VerseRecord = {
  id: number;
  global_number: number;
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  translation: string | null;
};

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

let cachedEnriched: EnrichedVerse[] | null = null;
let cachedIndexMap: Map<string, number> | null = null;

function buildStartGlobals(
  starts: [number, number][],
  sorted: VerseRecord[],
  map: Map<string, number>
): number[] {
  return starts.map(([s, a]) => {
    const idx = map.get(`${s}:${a}`) ?? 0;
    return sorted[idx]?.global_number ?? 1;
  });
}

function findDiv(startGlobals: number[], globalNum: number): number {
  let res = 1;
  for (let i = 0; i < startGlobals.length; i++) {
    if (globalNum >= startGlobals[i]) res = i + 1;
    else break;
  }
  return res;
}

function getEnrichedData() {
  if (cachedEnriched && cachedIndexMap) {
    return { verses: cachedEnriched, indexMap: cachedIndexMap };
  }
  const jsonPath = path.join(process.cwd(), "data", "quran.json");
  const raw = fs.readFileSync(jsonPath, "utf8");
  const sorted = (JSON.parse(raw) as VerseRecord[]).sort(
    (a, b) => a.global_number - b.global_number
  );

  const map = new Map<string, number>();
  sorted.forEach((v, idx) => {
    map.set(`${v.surah_number}:${v.ayah_number}`, idx);
  });

  const pageGlobals = buildStartGlobals(PAGE_STARTS, sorted, map);
  const juzGlobals = buildStartGlobals(JUZ_STARTS, sorted, map);
  const hizbGlobals = buildStartGlobals(HIZB_STARTS, sorted, map);

  const enriched: EnrichedVerse[] = sorted.map((v) => ({
    assignment_id: -v.global_number,
    khatm_id: 0,
    khatm_number: 0,
    verse_id: v.id,
    global_number: v.global_number,
    surah_number: v.surah_number,
    ayah_number: v.ayah_number,
    arabic_text: v.arabic_text,
    translation: v.translation,
    page: findDiv(pageGlobals, v.global_number),
    juz: findDiv(juzGlobals, v.global_number),
    hizb: findDiv(hizbGlobals, v.global_number),
  }));

  cachedEnriched = enriched;
  cachedIndexMap = map;
  return { verses: enriched, indexMap: map };
}

function resolveIndex(
  starts: [number, number][],
  oneBasedNumber: number,
  indexMap: Map<string, number>,
  totalLen: number
): { startIdx: number; endIdx: number } {
  const safeNum = Math.max(1, Math.min(starts.length, oneBasedNumber));
  const [sSurah, sAyah] = starts[safeNum - 1];
  const startIdx = indexMap.get(`${sSurah}:${sAyah}`) ?? 0;

  let endIdx = totalLen;
  if (safeNum < starts.length) {
    const [eSurah, eAyah] = starts[safeNum];
    endIdx = indexMap.get(`${eSurah}:${eAyah}`) ?? totalLen;
  }
  return { startIdx, endIdx };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "surah";

  try {
    const { verses, indexMap } = getEnrichedData();
    let slice: EnrichedVerse[] = [];

    if (mode === "page") {
      const page = Number(searchParams.get("page") || 1);
      if (!Number.isInteger(page) || page < 1 || page > 604) {
        return NextResponse.json({ success: false, message: "شماره صفحه باید بین ۱ تا ۶۰۴ باشد." }, { status: 400 });
      }
      const { startIdx, endIdx } = resolveIndex(PAGE_STARTS, page, indexMap, verses.length);
      slice = verses.slice(startIdx, endIdx);
    } else if (mode === "juz") {
      const juz = Number(searchParams.get("juz") || 1);
      if (!Number.isInteger(juz) || juz < 1 || juz > 30) {
        return NextResponse.json({ success: false, message: "شماره جزء باید بین ۱ تا ۳۰ باشد." }, { status: 400 });
      }
      const { startIdx, endIdx } = resolveIndex(JUZ_STARTS, juz, indexMap, verses.length);
      slice = verses.slice(startIdx, endIdx);
    } else if (mode === "hizb") {
      const hizb = Number(searchParams.get("hizb") || 1);
      if (!Number.isInteger(hizb) || hizb < 1 || hizb > 120) {
        return NextResponse.json({ success: false, message: "شماره حزب باید بین ۱ تا ۱۲۰ باشد." }, { status: 400 });
      }
      const { startIdx, endIdx } = resolveIndex(HIZB_STARTS, hizb, indexMap, verses.length);
      slice = verses.slice(startIdx, endIdx);
    } else {
      const surah = Number(searchParams.get("surah") || 1);
      if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
        return NextResponse.json({ success: false, message: "شماره سوره معتبر نیست." }, { status: 400 });
      }
      slice = verses.filter((v) => v.surah_number === surah);
    }

    const first = slice[0];
    return NextResponse.json({
      success: true,
      meta: {
        page: first?.page ?? 1,
        juz: first?.juz ?? 1,
        hizb: first?.hizb ?? 1,
      },
      verses: slice,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "خطا در بارگذاری اطلاعات قرآن کریم." },
      { status: 500 }
    );
  }
}
