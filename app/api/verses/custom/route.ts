import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

type VerseRecord = {
  id: number;
  global_number: number;
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  translation: string | null;
};

let cachedVerses: VerseRecord[] | null = null;

function getVersesList(): VerseRecord[] {
  if (cachedVerses) return cachedVerses;
  const jsonPath = path.join(process.cwd(), "data", "quran.json");
  const raw = fs.readFileSync(jsonPath, "utf8");
  cachedVerses = JSON.parse(raw) as VerseRecord[];
  return cachedVerses;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const surah = Number(searchParams.get("surah"));
  const ayahParam = searchParams.get("ayah");

  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    return NextResponse.json(
      { success: false, message: "شماره سوره معتبر نیست." },
      { status: 400 }
    );
  }

  try {
    const allVerses = getVersesList();
    const surahVerses = allVerses
      .filter((v) => v.surah_number === surah)
      .sort((a, b) => a.ayah_number - b.ayah_number)
      .map((v) => ({
        assignment_id: -v.global_number,
        khatm_id: 0,
        khatm_number: 0,
        verse_id: v.id,
        global_number: v.global_number,
        surah_number: v.surah_number,
        ayah_number: v.ayah_number,
        arabic_text: v.arabic_text,
        translation: v.translation,
      }));

    if (ayahParam) {
      const ayah = Number(ayahParam);
      const single = surahVerses.find((v) => v.ayah_number === ayah);
      if (!single) {
        return NextResponse.json(
          { success: false, message: "آیه مورد نظر در این سوره یافت نشد." },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, verse: single, verses: surahVerses });
    }

    return NextResponse.json({
      success: true,
      verses: surahVerses,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "خطا در بارگذاری اطلاعات قرآن کریم." },
      { status: 500 }
    );
  }
}
