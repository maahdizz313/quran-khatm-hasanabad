import fs from "node:fs";
import path from "node:path";
import { supabase } from "@/lib/supabase";
import {
  assignNextVerseLocal,
  getKhatmStatsLocal,
  getUserHistoryLocal,
  type AssignedVerseResult,
  type VerseRecord,
} from "@/lib/local-db";

type ActiveKhatmRow = {
  id: number;
  khatm_number: number;
};

const TOTAL_VERSES = 6236;
let versesMapCache: Map<number, VerseRecord> | null = null;

function getLocalVersesMap(): Map<number, VerseRecord> {
  if (versesMapCache) return versesMapCache;
  const jsonPath = path.join(process.cwd(), "data", "quran.json");
  const raw = fs.readFileSync(jsonPath, "utf8");
  const list = JSON.parse(raw) as VerseRecord[];
  const map = new Map<number, VerseRecord>();
  for (const item of list) {
    map.set(item.global_number, item);
  }
  versesMapCache = map;
  return map;
}

function shouldUseLocalOnly(): boolean {
  return (
    process.env.USE_LOCAL_STORAGE === "true" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    (!process.env.SUPABASE_SECRET_KEY && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

// ==========================================
// ۱. تخصیص آیه بعدی (فقط ثبت سابقه در Supabase)
// ==========================================
export async function assignNextVerseHybrid(
  tokenHash: string
): Promise<AssignedVerseResult> {
  if (shouldUseLocalOnly()) {
    return assignNextVerseLocal(tokenHash);
  }

  try {
    const versesMap = getLocalVersesMap();

    // ۱. یافتن یا ثبت دستگاه
    let { data: device } = await supabase
      .from("devices")
      .select("id")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (!device) {
      const { data: insertedDevice, error: devErr } = await supabase
        .from("devices")
        .insert({ token_hash: tokenHash })
        .select("id")
        .single();
      if (devErr) throw devErr;
      device = insertedDevice;
    }

    // ۲. یافتن ختم فعال
    const { data: initialKhatm } = await supabase
      .from("khatms")
      .select("id, khatm_number")
      .eq("status", "active")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    let activeKhatm: ActiveKhatmRow | null = initialKhatm as ActiveKhatmRow | null;

    if (!activeKhatm) {
      const { data: maxKhatm } = await supabase
        .from("khatms")
        .select("khatm_number")
        .order("khatm_number", { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextNum: number = Number(maxKhatm?.khatm_number ?? 0) + 1;
      const { data: newKhatm, error: kErr } = await supabase
        .from("khatms")
        .insert({ khatm_number: nextNum, status: "active" })
        .select("id, khatm_number")
        .single();
      if (kErr) throw kErr;
      activeKhatm = newKhatm as ActiveKhatmRow;
    }

    // ۳. محاسبه شماره آیه بعدی (با حلقه ایمن در برابر تداخل هم‌زمان کاربران)
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: lastRow } = await supabase
        .from("verse_assignments")
        .select("global_number")
        .eq("khatm_id", activeKhatm.id)
        .order("global_number", { ascending: false })
        .limit(1)
        .maybeSingle();

      let nextGlobalNumber = (lastRow?.global_number ?? 0) + 1;

      if (nextGlobalNumber > TOTAL_VERSES) {
        await supabase
          .from("khatms")
          .update({ status: "completed", completed_at: new Date().toISOString() })
          .eq("id", activeKhatm.id);

        const nextNum: number = Number(activeKhatm.khatm_number) + 1;
        const { data: createdKhatm, error: createErr } = await supabase
          .from("khatms")
          .insert({ khatm_number: nextNum, status: "active" })
          .select("id, khatm_number")
          .single();

        if (createErr) {
          const { data: existingActive } = await supabase
            .from("khatms")
            .select("id, khatm_number")
            .eq("status", "active")
            .order("id", { ascending: true })
            .limit(1)
            .single();
          if (existingActive) activeKhatm = existingActive as ActiveKhatmRow;
          continue;
        }
        activeKhatm = createdKhatm as ActiveKhatmRow;
        nextGlobalNumber = 1;
      }

      const { data: insertedAssign, error: assignErr } = await supabase
        .from("verse_assignments")
        .insert({
          khatm_id: activeKhatm.id,
          device_id: device.id,
          verse_id: nextGlobalNumber,
          global_number: nextGlobalNumber,
        })
        .select("id")
        .single();

      // اگر کاربر دیگری هم‌زمان همین شماره آیه را گرفت، یک بار دیگر شماره بعدی را بخوان
      if (assignErr) {
        if (assignErr.code === "23505") continue;
        throw assignErr;
      }

      if (nextGlobalNumber === TOTAL_VERSES) {
        await supabase
          .from("khatms")
          .update({ status: "completed", completed_at: new Date().toISOString() })
          .eq("id", activeKhatm.id);

        await supabase
          .from("khatms")
          .insert({ khatm_number: activeKhatm.khatm_number + 1, status: "active" });
      }

      const verse = versesMap.get(nextGlobalNumber);
      if (!verse) {
        throw new Error(`آیه شماره ${nextGlobalNumber} در فایل قرآن یافت نشد.`);
      }

      return {
        assignment_id: insertedAssign.id,
        khatm_id: activeKhatm.id,
        khatm_number: activeKhatm.khatm_number,
        verse_id: verse.id,
        global_number: verse.global_number,
        surah_number: verse.surah_number,
        ayah_number: verse.ayah_number,
        arabic_text: verse.arabic_text,
        translation: verse.translation,
      };
    }

    throw new Error("ترافیک لحظه‌ای بالا بود، لطفاً دوباره تلاش کنید.");
  } catch (err) {
    console.warn("Supabase unavailable, falling back to local SQLite:", err);
    return assignNextVerseLocal(tokenHash);
  }
}

// ==========================================
// ۲. دریافت آمار ختم‌ها از Supabase
// ==========================================
export async function getKhatmStatsHybrid(tokenHash: string | null) {
  if (shouldUseLocalOnly()) {
    return getKhatmStatsLocal(tokenHash);
  }

  try {
    const { data: activeKhatm } = await supabase
      .from("khatms")
      .select("id, khatm_number")
      .eq("status", "active")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    const { count: completedCount } = await supabase
      .from("khatms")
      .select("*", { count: "exact", head: true })
      .eq("status", "completed");

    let currentKhatmAssigned = 0;
    if (activeKhatm) {
      const { count } = await supabase
        .from("verse_assignments")
        .select("*", { count: "exact", head: true })
        .eq("khatm_id", activeKhatm.id);
      currentKhatmAssigned = count ?? 0;
    }

    let myAssigned = 0;
    if (tokenHash) {
      const { data: device } = await supabase
        .from("devices")
        .select("id")
        .eq("token_hash", tokenHash)
        .maybeSingle();

      if (device) {
        const { count } = await supabase
          .from("verse_assignments")
          .select("*", { count: "exact", head: true })
          .eq("device_id", device.id);
        myAssigned = count ?? 0;
      }
    }

    return {
      currentKhatmAssigned,
      myAssigned,
      completedKhatms: completedCount ?? 0,
      khatmNumber: activeKhatm?.khatm_number ?? 1,
    };
  } catch {
    return getKhatmStatsLocal(tokenHash);
  }
}

// ==========================================
// ۳. دریافت تاریخچه کاربر از Supabase
// ==========================================
export async function getUserHistoryHybrid(
  tokenHash: string,
  limit = 30
): Promise<AssignedVerseResult[]> {
  if (shouldUseLocalOnly()) {
    return getUserHistoryLocal(tokenHash, limit);
  }

  try {
    const versesMap = getLocalVersesMap();

    const { data: device } = await supabase
      .from("devices")
      .select("id")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (!device) return [];

    const { data: rows, error } = await supabase
      .from("verse_assignments")
      .select("id, khatm_id, global_number, khatms(khatm_number)")
      .eq("device_id", device.id)
      .order("id", { ascending: false })
      .limit(limit);

    if (error || !rows) return [];

    const results: AssignedVerseResult[] = [];
    for (const row of [...rows].reverse()) {
      const v = versesMap.get(row.global_number);
      const khatmObj = Array.isArray(row.khatms) ? row.khatms[0] : row.khatms;
      if (v) {
        results.push({
          assignment_id: row.id,
          khatm_id: row.khatm_id,
          khatm_number: khatmObj?.khatm_number ?? 1,
          verse_id: v.id,
          global_number: v.global_number,
          surah_number: v.surah_number,
          ayah_number: v.ayah_number,
          arabic_text: v.arabic_text,
          translation: v.translation,
        });
      }
    }
    return results;
  } catch {
    return getUserHistoryLocal(tokenHash, limit);
  }
}

