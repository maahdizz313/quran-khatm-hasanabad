import { MARTYRS, type Martyr } from "./martyrs";

function toEnglishDigits(str: string): string {
  return str.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}

const PERSIAN_OCCASIONS: Record<string, string> = {
  "1/1": "آغاز نوروز باستانی و بهار طبیعت",
  "1/12": "روز جمهوری اسلامی ایران",
  "1/13": "روز طبیعت",
  "3/14": "رحلت جانگداز حضرت امام خمینی (ره)",
  "3/15": "قیام خونین ۱۵ خرداد",
  "3/29": "شهادت دکتر مصطفی چمران",
  "4/7": "شهادت آیت‌الله بهشتی و ۷۲ تن از یاران انقلاب",
  "6/8": "شهادت شهیدان رجایی و باهنر",
  "6/17": "قیام ۱۷ شهریور",
  "6/31": "آغاز هفته دفاع مقدس",
  "8/13": "روز دانش‌آموز و تسخیر لانه جاسوسی",
  "9/9": "روز بسیج مستضعفین",
  "9/16": "روز دانشجو",
  "10/9": "روز بصیرت و میثاق امت با ولایت",
  "10/13": "شهادت سردار دل‌ها حاج قاسم سلیمانی",
  "11/12": "بازگشت تاریخی امام خمینی (ره) به میهن",
  "11/22": "پیروزی شکوهمند انقلاب اسلامی",
  "12/22": "روز بزرگداشت شهدا",
  "12/29": "روز ملی شدن صنعت نفت ایران",
};

const HIJRI_OCCASIONS: Record<string, string> = {
  "1/9": "تاسوعای حسینی",
  "1/10": "عاشورای حسینی و شهادت امام حسین (ع)",
  "1/12": "شهادت امام زین‌العابدین (ع)",
  "2/20": "اربعین حسینی",
  "2/28": "رحلت پیامبر اکرم (ص) و شهادت امام حسن مجتبی (ع)",
  "2/30": "شهادت امام رضا (ع)",
  "3/8": "شهادت امام حسن عسکری (ع)",
  "3/9": "آغاز امامت حضرت ولی‌عصر (عج)",
  "3/17": "ولادت پیامبر اکرم (ص) و امام جعفر صادق (ع)",
  "4/8": "ولادت امام حسن عسکری (ع)",
  "5/5": "ولادت حضرت زینب کبری (س)",
  "6/3": "شهادت حضرت فاطمه زهرا (س)",
  "6/20": "ولادت حضرت فاطمه زهرا (س) و روز مادر",
  "7/1": "ولادت امام محمد باقر (ع)",
  "7/3": "شهادت امام علی النقی الهادی (ع)",
  "7/10": "ولادت امام محمد تقی (ع)",
  "7/13": "ولادت امام علی (ع) و روز پدر",
  "7/15": "وفات حضرت زینب کبری (س)",
  "7/25": "شهادت امام موسی کاظم (ع)",
  "7/27": "مبعث حضرت رسول اکرم (ص)",
  "8/3": "ولادت امام حسین (ع) و روز پاسدار",
  "8/4": "ولادت حضرت ابوالفضل العباس (ع) و روز جانباز",
  "8/5": "ولادت امام سجاد (ع)",
  "8/11": "ولادت حضرت علی اکبر (ع) و روز جوان",
  "8/15": "ولادت باسعادت حضرت مهدی (عج) - نیمه شعبان",
  "9/15": "ولادت امام حسن مجتبی (ع)",
  "9/19": "ضربت خوردن امیرالمؤمنین امام علی (ع)",
  "9/21": "شهادت امیرالمؤمنین امام علی (ع)",
  "10/1": "عید سعید فطر",
  "10/25": "شهادت امام جعفر صادق (ع)",
  "11/1": "ولادت حضرت معصومه (س) و روز دختر",
  "11/11": "ولادت امام رضا (ع)",
  "11/29": "شهادت امام محمد تقی (ع)",
  "12/7": "شهادت امام محمد باقر (ع)",
  "12/9": "روز عرفه",
  "12/10": "عید سعید قربان",
  "12/18": "عید سعید غدیر خم",
};

const PERSIAN_MONTHS = [
  "",
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const HIJRI_MONTHS = [
  "",
  "محرم",
  "صفر",
  "ربیع‌الاول",
  "ربیع‌الثانی",
  "جمادی‌الاول",
  "جمادی‌الثانی",
  "رجب",
  "شعبان",
  "رمضان",
  "شوال",
  "ذی‌القعده",
  "ذی‌الحجه",
];

const GREGORIAN_MONTHS_FA = [
  "",
  "ژانویه",
  "فوریه",
  "مارس",
  "آوریل",
  "مه",
  "ژوئن",
  "ژوئیه",
  "آگوست",
  "سپتامبر",
  "اکتبر",
  "نوامبر",
  "دسامبر",
];

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export type MartyrEvent = {
  martyr: Martyr;
  type: "birth" | "martyrdom";
};

export type TodayCalendarInfo = {
  persianFullText: string;
  hijriFullText: string;
  gregorianFullText: string;
  occasionText: string | null;
  martyrEvents: MartyrEvent[];
};

export function getTodayMartyrEvents(persianMonth: number, persianDay: number): MartyrEvent[] {
  const events: MartyrEvent[] = [];

  for (const martyr of MARTYRS) {
    const birthParts = toEnglishDigits(martyr.birthYear).split("/");
    if (birthParts.length === 3) {
      const bMonth = Number(birthParts[1]);
      const bDay = Number(birthParts[2]);
      if (bMonth === persianMonth && bDay === persianDay) {
        events.push({ martyr, type: "birth" });
      }
    }

    const mParts = toEnglishDigits(martyr.martyrdomDate).split("/");
    if (mParts.length === 3) {
      const mMonth = Number(mParts[1]);
      const mDay = Number(mParts[2]);
      if (mMonth === persianMonth && mDay === persianDay) {
        events.push({ martyr, type: "martyrdom" });
      }
    }
  }

  return events;
}

export function getTodayCalendarInfo(date: Date = new Date()): TodayCalendarInfo {
  const weekday = new Intl.DateTimeFormat("fa-IR", { weekday: "long" }).format(date);

  const pParts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const pYear = Number(pParts.find((p) => p.type === "year")?.value || 1405);
  const pMonth = Number(pParts.find((p) => p.type === "month")?.value || 1);
  const pDay = Number(pParts.find((p) => p.type === "day")?.value || 1);

  let hYear = 1448;
  let hMonth = 1;
  let hDay = 1;
  try {
    const hParts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(date);
    hYear = Number(hParts.find((p) => p.type === "year")?.value || 1448);
    hMonth = Number(hParts.find((p) => p.type === "month")?.value || 1);
    hDay = Number(hParts.find((p) => p.type === "day")?.value || 1);
  } catch {
    const hParts = new Intl.DateTimeFormat("en-US-u-ca-islamic", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(date);
    hYear = Number(hParts.find((p) => p.type === "year")?.value || 1448);
    hMonth = Number(hParts.find((p) => p.type === "month")?.value || 1);
    hDay = Number(hParts.find((p) => p.type === "day")?.value || 1);
  }

  const gYear = date.getFullYear();
  const gMonth = date.getMonth() + 1;
  const gDay = date.getDate();

  const persianFullText = `امروز ${weekday} ${PERSIAN_DIGITS(pDay)} ${PERSIAN_MONTHS[pMonth] || ""} ماه ${PERSIAN_DIGITS(pYear)}`;
  const hijriFullText = `${PERSIAN_DIGITS(hDay)} ${HIJRI_MONTHS[hMonth] || ""} ${PERSIAN_DIGITS(hYear)} قمری`;
  const gregorianFullText = `${PERSIAN_DIGITS(gDay)} ${GREGORIAN_MONTHS_FA[gMonth] || ""} ${PERSIAN_DIGITS(gYear)} میلادی`;

  const pOccasion = PERSIAN_OCCASIONS[`${pMonth}/${pDay}`];
  const hOccasion = HIJRI_OCCASIONS[`${hMonth}/${hDay}`];

  let occasionText: string | null = null;
  if (pOccasion && hOccasion) {
    occasionText = `${hOccasion} • ${pOccasion}`;
  } else {
    occasionText = hOccasion || pOccasion || null;
  }

  const martyrEvents = getTodayMartyrEvents(pMonth, pDay);

  return {
    persianFullText,
    hijriFullText,
    gregorianFullText,
    occasionText,
    martyrEvents,
  };
}