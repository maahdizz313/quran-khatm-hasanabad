import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";

let cachedDb: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (cachedDb) return cachedDb;
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "khatm.sqlite");
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS tafsir_qa_cache (
      cache_key TEXT PRIMARY KEY,
      global_number INTEGER NOT NULL,
      question_text TEXT,
      response_text TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  cachedDb = db;
  return db;
}

async function queryAiWithFallback(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY || "free";
  const baseUrl = (
    process.env.DEEPSEEK_BASE_URL || "https://text.pollinations.ai/openai"
  ).replace(/\/$/, "");
  const model = process.env.DEEPSEEK_MODEL || "openai";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  // فقط در صورتی که کلید واقعی غیر از free وارد شده باشد، هدر Authorization بفرست
  if (apiKey && apiKey !== "free") {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  let lastStatus = 0;

  // تلاش اول و دوم روی اندپوینت اصلی سازگار با OpenAI
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 22000);
    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) return text;
      }
      lastStatus = res.status;
    } catch {
      clearTimeout(timeoutId);
    }

    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 800));
    }
  }

  // تلاش پشتیبان روی اندپوینت مستقیم Pollinations در صورت خطا دادن مسیر /openai
  const fallbackController = new AbortController();
  const fallbackTimeout = setTimeout(() => fallbackController.abort(), 22000);
  try {
    const fallbackRes = await fetch("https://text.pollinations.ai/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        model: "openai",
        seed: 42,
      }),
      signal: fallbackController.signal,
    });
    clearTimeout(fallbackTimeout);

    if (fallbackRes.ok) {
      const rawText = (await fallbackRes.text()).trim();
      if (rawText) return rawText;
    }
    lastStatus = fallbackRes.status;
  } catch {
    clearTimeout(fallbackTimeout);
  }

  throw new Error(
    lastStatus
      ? `سرویس هوش مصنوعی موقتاً پاسخ نداد (کد ${lastStatus}). لطفاً چند ثانیه دیگر دوباره بزنید.`
      : "ارتباط با سرویس هوش مصنوعی برقرار نشد. وضعیت اینترنت یا فیلترشکن را بررسی کنید."
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      surahNumber,
      ayahNumber,
      globalNumber,
      surahName,
      arabicText,
      translation,
      question,
      userQuestion,
    } = body;

    if (!globalNumber || !arabicText) {
      return NextResponse.json(
        { success: false, message: "اطلاعات آیه ناقص است." },
        { status: 400 }
      );
    }

    const rawQuestion = String(question || userQuestion || "").trim();
    const normalizedQuestion = rawQuestion
      .replace(/\s+/g, " ")
      .replace(/[؟?]/g, "")
      .trim();

    const cacheKey = normalizedQuestion
      ? `qa:${globalNumber}:${createHash("sha256")
          .update(normalizedQuestion)
          .digest("hex")
          .slice(0, 24)}`
      : `base:${globalNumber}`;

    const db = getDb();
    const cachedRow = db
      .prepare("SELECT response_text FROM tafsir_qa_cache WHERE cache_key = ?")
      .get(cacheKey) as { response_text: string } | undefined;

    if (cachedRow?.response_text) {
      return NextResponse.json({
        success: true,
        tafsir: cachedRow.response_text,
        answer: cachedRow.response_text,
        cached: true,
      });
    }

    const systemPrompt = `تو یک پژوهشگر دقیق و مستند علوم قرآنی و تفسیری شیعه هستی.
قوانین بسیار سخت‌گیرانه که باید بدون استثنا رعایت کنی:
۱. دقت و مستندسازی کامل: فقط بر اساس تفاسیر معتبر و شناخته‌شده شیعه (تفسیر المیزان علامه طباطبایی، تفسیر نمونه آیت‌الله مکارم شیرازی و تفسیر نور حجت‌الاسلام قرائتی) پاسخ بده و در انتهای هر نکته کلیدی، نام منبع تفسیری را در پرانتز ذکر کن (مثلاً: (تفسیر نمونه) یا (تفسیر المیزان)).
۲. ممنوعیت مطلق حدس و گمان: هرگز حدیث جعلی، داستان غیرمستند یا شأن نزول ساختگی بیان نکن. اگر برای آیه‌ای شأن نزول خاص و قطعی در منابع معتبر وجود ندارد، صریحاً بنویس: «در منابع معتبر تفسیری شأن نزول خاصی برای این آیه نقل نشده است و پیام آیه عام و همگانی است.»
۳. تمرکز دقیق بر پرسش: اگر کاربر سؤال مشخصی پرسیده است، مستقیماً و منحصراً به همان سؤال پاسخ بده و از کلی‌گویی تکراری تپرهیز.
۴. ساختار پاسخ: شفاف، روان، فارسی معیار، دسته‌بندی‌شده با بولت‌های کوتاه و کاربردی (حداکثر ۱۸۰ تا ۲۳۰ کلمه).`;

    const userPrompt = normalizedQuestion
      ? `آیه مورد نظر:
سوره مبارکه «${surahName}» (شماره ${surahNumber})، آیه ${ayahNumber} (شماره ترتیبی قرآن: ${globalNumber})
متن عربی: ${arabicText}
ترجمه فارسی: ${translation || "ثبت نشده"}

پرسش مشخص کاربر درباره این آیه:
«${rawQuestion}»

لطفاً منحصراً به همین پرسش کاربر، به صورت دقیق، مستند به منابع تفسیری معتبر (المیزان، نمونه، نور) و بدون حاشیه‌پردازی پاسخ بده.`
      : `آیه مورد نظر:
سوره مبارکه «${surahName}» (شماره ${surahNumber})، آیه ${ayahNumber} (شماره ترتیبی قرآن: ${globalNumber})
متن عربی: ${arabicText}
ترجمه فارسی: ${translation || "ثبت نشده"}

لطفاً یک تدبر کوتاه، دقیق و مستند درباره این آیه در ۳ بخش مجزا ارائه بده:
• **مفهوم محوری آیه** (با استناد به تفسیر المیزان یا نمونه)
• **نکته ظریف تفسیری** (با ذکر نام مفسر/منبع)
• **پیام کاربردی برای زندگی امروز** (برگرفته از تفسیر نور)`;

    const replyText = await queryAiWithFallback(systemPrompt, userPrompt);

    db.prepare(
      `INSERT OR REPLACE INTO tafsir_qa_cache (cache_key, global_number, question_text, response_text)
       VALUES (?, ?, ?, ?)`
    ).run(cacheKey, globalNumber, rawQuestion || null, replyText);

    return NextResponse.json({
      success: true,
      tafsir: replyText,
      answer: replyText,
      cached: false,
    });
  } catch (error) {
    console.error("AI Tafsir API Error:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "در حال حاضر امکان دریافت پاسخ مستند وجود ندارد.",
      },
      { status: 500 }
    );
  }
}