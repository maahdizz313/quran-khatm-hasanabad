import { NextRequest, NextResponse } from "next/server";
import {
  getCachedTafsir,
  saveCachedTafsir,
  getVerifiedTafsirSource,
} from "@/lib/local-db";

type TafsirMode = "summary" | "nemouneh" | "almizan" | "noor" | "qa";

const MODE_INSTRUCTIONS: Record<TafsirMode, string> = {
  summary:
    "بر اساس متن «تفسیر نور» ارائه‌شده، یک جمع‌بندی روان، صمیمی و کاربردی (۴ تا ۵ خط) درباره پیام اصلی آیه و کاربرد آن در زندگی امروز بنویس.",
  nemouneh:
    "بر اساس متن «تفسیر نور» و ترجمه معتبر، نکات تربیتی و اجتماعی این آیه را به زبان شیوا بیان کن.",
  almizan:
    "بر اساس متن «تفسیر نور» و سیاق آیات، مفهوم دقیق واژگان و پیام محوری آیه را توضیح بده.",
  noor:
    "نکات و پیام‌های اصلی «تفسیر نور» (حجت‌الاسلام قرائتی) که در متن زیر آمده را بدون کم و کاست و به صورت شماره‌گذاری‌شده (۳ تا ۵ نکته) و روان تنظیم کن.",
  qa:
    "به سوال کاربر درباره این آیه با تکیه دقیق بر متن «تفسیر نور» و ترجمه معتبر، پاسخی مستند و محترمانه بده.",
};

/**
 * استخراج آنلاین و فشرده متن واقعی «تفسیر نور» (حجت‌الاسلام قرائتی) از پایگاه رسمی gharaati.ir
 */
async function fetchOnlineTafsirNoor(surah: number, ayah: number): Promise<string> {
  const existing = getVerifiedTafsirSource(surah, ayah, "noor");
  if (existing) return existing.slice(0, 1200);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const url = `https://gharaati.ir/tafsir.php?sura=${surah}&aya=${ayah}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; QuranKhatmBot/1.0)",
      },
      cache: "force-cache",
    });

    clearTimeout(timer);
    if (!res.ok) return "";

    const html = await res.text();

    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, "\n")
      .replace(/&nbsp;|&zwnj;/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 30 && /[\u0600-\u06FF]/.test(line))
      .filter(
        (line) =>
          !line.includes("پایگاه جامع استاد") &&
          !line.includes("کلیه حقوق") &&
          !line.includes("جستجو در") &&
          !line.includes("صفحه اصلی")
      )
      .join("\n");

    if (cleaned.length > 80) {
      // محدودسازی به ۱۲۰۰ کاراکتر برای جلوگیری از خطای 402 (سقف طول پرامپت رایگان)
      const finalSourceText = cleaned.slice(0, 1200);
      try {
        const { getDb } = await import("@/lib/local-db");
        getDb()
          .prepare(
            `INSERT INTO verified_tafsir_sources (surah_number, ayah_number, source, raw_text)
             VALUES (?, ?, 'noor', ?)
             ON CONFLICT(surah_number, ayah_number, source)
             DO UPDATE SET raw_text = excluded.raw_text`
          )
          .run(surah, ayah, finalSourceText);
      } catch {
        // نادیده گرفتن خطای کش
      }
      return finalSourceText;
    }

    return "";
  } catch {
    return "";
  }
}

/**
 * دریافت ترجمه معتبر فارسی (مکارم شیرازی) برای آیه جاری
 */
async function fetchVerifiedContext(surah: number, ayah: number): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/fa.makarem`, {
      signal: controller.signal,
      cache: "force-cache",
    });

    clearTimeout(timer);
    if (!res.ok) return "";

    const data = await res.json();
    const text = data?.data?.text;
    return text ? `ترجمه معتبر [مکارم شیرازی]: ${text}` : "";
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const surahNumber = Number(body.surahNumber);
    const ayahNumber = Number(body.ayahNumber);
    const surahName = String(body.surahName || "");
    const arabicText = String(body.arabicText || "");
    const translation = String(body.translation || "");
    const mode = (body.mode as TafsirMode) || "summary";
    const question = String(body.question || "").trim();

    if (!surahNumber || !ayahNumber || !arabicText) {
      return NextResponse.json(
        { success: false, message: "اطلاعات آیه ناقص است." },
        { status: 400 }
      );
    }

    if (mode === "qa" && !question) {
      return NextResponse.json(
        { success: false, message: "لطفاً سوال خود را درباره آیه وارد کنید." },
        { status: 400 }
      );
    }

    // ۱. بررسی کش خروجی نهایی در SQLite
    if (mode !== "qa") {
      const cached = getCachedTafsir(surahNumber, ayahNumber, mode);
      if (cached) {
        return NextResponse.json({
          success: true,
          content: cached,
          cached: true,
          grounded: cached.includes("تفسیر نور"),
        });
      }
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    const rawBaseUrl = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/$/, "");
    const modelName = process.env.DEEPSEEK_MODEL || "deepseek-chat";

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "کلید هوش مصنوعی (DEEPSEEK_API_KEY) هنوز در تنظیمات سرور ثبت نشده است.",
        },
        { status: 503 }
      );
    }

    const endpointUrl =
      rawBaseUrl.endsWith("/v1") || rawBaseUrl.endsWith("/openai")
        ? `${rawBaseUrl}/chat/completions`
        : `${rawBaseUrl}/v1/chat/completions`;

    // ۲. دریافت همزمان متن فشرده «تفسیر نور» + ترجمه معتبر
    const [tafsirNoorText, verifiedContext] = await Promise.all([
      fetchOnlineTafsirNoor(surahNumber, ayahNumber),
      fetchVerifiedContext(surahNumber, ayahNumber),
    ]);

    const hasNoorSource = Boolean(tafsirNoorText);

    const systemPrompt = hasNoorSource
      ? "تو یک پژوهشگر امین قرآنی هستی. فقط بر اساس «متن تفسیر نور (قرائتی)» و ترجمه معتبر ارائه‌شده پاسخ بده. هیچ حدیث، روایت یا شأن نزولی خارج از این متن از خودت اضافه نکن."
      : "تو یک پژوهشگر امین قرآنی هستی. فقط بر اساس متن عربی آیه و ترجمه معتبر ارائه‌شده توضیح بده و از نقل حدیث یا داستان شأن نزول خودداری کن.";

    const userPrompt = `سوره ${surahName} (${surahNumber}) - آیه ${ayahNumber}
آیه: ${arabicText}
${translation ? `ترجمه: ${translation}` : ""}
${verifiedContext ? `\n${verifiedContext}` : ""}
${hasNoorSource ? `\nمتن تفسیر نور (قرائتی):\n${tafsirNoorText}\n` : ""}
دستور: ${MODE_INSTRUCTIONS[mode]}
${mode === "qa" ? `سوال: ${question}` : ""}`;

    // ۳. ارسال به سرویس هوش مصنوعی با تلاش مجدد خودکار
    let aiRes: Response | null = null;
    let lastStatus = 0;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        aiRes = await fetch(endpointUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: modelName,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: 0.15,
            max_tokens: 550,
          }),
        });

        if (aiRes.ok) break;
        lastStatus = aiRes.status;
      } catch {
        // تلاش مجدد
      }

      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
      }
    }

    if (!aiRes || !aiRes.ok) {
      return NextResponse.json(
        {
          success: false,
          message: `در حال حاضر ارتباط با سرویس تفسیر هوشمند برقرار نشد (کد ${lastStatus || "شبکه"}). لطفاً چند ثانیه دیگر دوباره کلیک کنید.`,
        },
        { status: 502 }
      );
    }

    const aiData = await aiRes.json();
    let content: string = aiData?.choices?.[0]?.message?.content?.trim() || "";

    if (!content) {
      return NextResponse.json(
        { success: false, message: "پاسخی از هوش مصنوعی دریافت نشد." },
        { status: 502 }
      );
    }

    if (hasNoorSource) {
      content += `\n\n📌 منبع مستند: تفسیر نور (حجت‌الاسلام محسن قرائتی)`;
    }

    if (mode !== "qa") {
      try {
        saveCachedTafsir(surahNumber, ayahNumber, mode, content);
      } catch (dbErr) {
        console.error("Tafsir cache save error:", dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      content,
      cached: false,
      grounded: hasNoorSource,
    });
  } catch (error) {
    console.error("Tafsir API Exception:", error);
    return NextResponse.json(
      { success: false, message: "خطای داخلی در پردازش تفسیر آیه." },
      { status: 500 }
    );
  }
}