export type Speaker = "baba" | "mahdyar";
export type BabaMood = "welcome" | "laugh" | "tip" | "surprised" | "warm";
export type MahdyarMood = "curious" | "laugh" | "excited" | "surprised" | "sad" | "mischievous";
export type DialogueMood = BabaMood | MahdyarMood;

export type DialogueLine = {
  speaker: Speaker;
  mood: DialogueMood;
  text: string;
  audio?: string; // آماده برای فایل‌های MP3 بعدی داخل /audio/safiran/dialogue/
};

export type DialogueScene = {
  id: string;
  icon: string;
  badge: string;
  title: string;
  tip: string;
  lines: DialogueLine[];
};

export type GuideCard = {
  step: number;
  icon: string;
  badge: string;
  title: string;
  text: string;
  tip: string;
  lines: DialogueLine[];
};

export type SectionGuideItem = {
  key: string;
  icon: string;
  menuLabel: string;
  badge: string;
  title: string;
  text: string;
  tip: string;
  lines: DialogueLine[];
};

export type BattleHelpTopic = {
  id: string;
  icon: string;
  label: string;
  title: string;
  text: string;
  tip: string;
  lines: DialogueLine[];
};

export const SAGE_GUIDED_STORAGE_KEY = "noora_safiran_sage_guided_v4";
export const SAGE_SECTIONS_STORAGE_KEY = "noora_safiran_sage_sections_v3";
export const BATTLE_COACH_DONE_KEY = "noora_safiran_battle_coach_v4";
export const TUTORIAL_STAGE_DONE_KEY = "noora_safiran_tutorial_stage0_v1";

const EXISTING_CHARACTER_IMAGES = new Set<string>([
  "baba-dana.png",
]);

export function getCharacterImageCandidates(speaker: Speaker, mood: DialogueMood): string[] {
  const raw =
    speaker === "baba"
      ? [
          `baba-dana-${mood}.png`,
          `baba-dana-${mood}.jpg`,
          `baba-dana-${mood}.jpeg`,
          "baba-dana.png",
          "baba-dana.jpg",
          "baba-dana.jpeg",
        ]
      : [
          `mahdyar-${mood}.png`,
          `mahdyar-${mood}.jpg`,
          `mahdyar-${mood}.jpeg`,
          "mahdyar-curious.png",
          "mahdyar-curious.jpg",
          "mahdyar-curious.jpeg",
          "mahdyar.png",
          "mahdyar.jpg",
          "mahdyar.jpeg",
        ];
  return raw
    .filter((name) => EXISTING_CHARACTER_IMAGES.has(name))
    .map((name) => `/images/safiran/${name}`);
}

// ==================== ۱. چهار پرده شروع بازی (مهدیار و بابا دانا) ====================
export const WELCOME_SCENES: DialogueScene[] = [
  {
    id: "welcome_1",
    icon: "🕌",
    badge: "پرده ۱ از ۴ • یار هشت‌ساله",
    title: "مهدیار و سؤال مهمش!",
    tip: "میدان اصلی توی دل و فکر آدمه؛ از همین هشت‌سالگی می‌تونی یار امام زمان (عج) باشی!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "curious",
        audio: "intro_1_01_m.mp3",
        text: "سلام بابا دانا! می‌شه اسم منو توی لیست یارهای امام زمان (عج) بنویسید؟ فقط قبلش بگم، فعلاً قدم به قفسه بالایی هم نمی‌رسه، ولی قول می‌دم اگه لازم شد روی چهارپایه بایستم!",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "intro_1_02_b.mp3",
        text: "سلام و صد سلام مهدیار جان! احتیاجی به چهارپایه نیست؛ این نبرد توی دل و فکر آدمه، نه توی قد و شمشیر!",
      },
      {
        speaker: "mahdyar",
        mood: "surprised",
        audio: "intro_1_03_m.mp3",
        text: "وای ببخشید بابا دانا، الان شکمم یه غرّش ترسناک کرد... اون دشمن نیست، هشدار گرسنگیِ زودهنگامه!",
      },
      {
        speaker: "baba",
        mood: "welcome",
        audio: "intro_1_04_b.mp3",
        text: "هاها، نوش جانت قهرمان! فعلاً حواست به سمت چپ باشه، یه مهمونای ناخوانده دارن میان سمت «خیمه عهد» تو.",
      },
    ],
  },
  {
    id: "welcome_2",
    icon: "⏳",
    badge: "پرده ۲ از ۴ • قانون ۳۰ دقیقه",
    title: "نقشه فوق‌سِری مهدیار!",
    tip: "هر روز ۳۰ دقیقه بازی کافیه؛ همه‌چیزت خودکار ذخیره می‌شه و فردا از همون‌جا ادامه می‌دی.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "mischievous",
        audio: "intro_2_01_m.mp3",
        text: "خب پس یه نقشه فوق‌سِری دارم! کل امروز بازی می‌کنم، فردا هم از ساعت‌های پس‌فردا قرض می‌گیرم! اصلاً خیلی آروم پلک می‌زنم شاید زمان کُند شه!",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "intro_2_02_b.mp3",
        text: "عجب محاسبه پیچیده‌ای! ولی نه پسرم، یار واقعی امام زمان (عج) به حرف مادر و پدر گوش می‌ده، به درس و کمک توی خونه می‌رسه و سر وقت هم می‌خوابه.",
      },
      {
        speaker: "mahdyar",
        mood: "laugh",
        audio: "intro_2_03_m.mp3",
        text: "چشم بابا دانا! راستش اگه دیر بخوابم، فردا صبح خودم شبیه دیو غفلت با چشمای نیمه‌باز می‌رم مدرسه!",
      },
      {
        speaker: "baba",
        mood: "warm",
        audio: "intro_2_04_b.mp3",
        text: "دقیقاً! واسه همین روزی ۳۰ دقیقه کافیه. همه‌چیزت خودکار ذخیره می‌شه و فردا دوباره از همون‌جا ادامه می‌دی.",
      },
    ],
  },
  {
    id: "welcome_3",
    icon: "✨",
    badge: "پرده ۳ از ۴ • چطور بازی کنیم؟",
    title: "نور زرد و کاشتن نیرو!",
    tip: "نورهای زرد رو بگیر ← از نوار پایین کارت بردار ← روی نیرو دوباره بزن تا قوی‌تر شه!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "surprised",
        audio: "intro_3_01_m.mp3",
        text: "بابا دانا! توی بازی یه زولبیای نورانی گرد از آسمون می‌افته پایین! اجازه هست یه گاز کوچولو بزنم؟",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "intro_3_02_b.mp3",
        text: "نه شکموی قهرمان، اون نور انرژیه! سریع بزن روش تا انرژی ✨ بگیری؛ به درد جنگ می‌خوره، نه چایی!",
      },
      {
        speaker: "mahdyar",
        mood: "curious",
        audio: "intro_3_03_m.mp3",
        text: "انرژی گرفتم، حالا از کجا نیرو بیارم؟ الان انقدر اخم جدی کنم که دیو غفلت بترسه برگرده؟",
      },
      {
        speaker: "baba",
        mood: "tip",
        audio: "intro_3_04_b.mp3",
        text: "اخم‌هات رو نگه دار! از نوار پایین صفحه کارت «یاد خدا» رو بردار و بذار توی خونه سبز. دوباره روش بزنی سطحش میره بالا و قوی‌تر می‌شه!",
      },
    ],
  },
  {
    id: "welcome_4",
    icon: "🏙️",
    badge: "پرده ۴ از ۴ • شهر، قرآن و راهنما",
    title: "معامله شیرین و دکمه کمک!",
    tip: "هر ۱ آیه قرآن در بخش ختم = ۸ سکه رایگان توی بازی! هر جا گیر کردی دکمه «👴 راهنما» هست.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "excited",
        audio: "intro_4_01_m.mp3",
        text: "وای شنیدم اگه توی بخش قرآن آیه بخونم اینجا سکه هدیه می‌گیرم! بذارید روی انگشتای پام بشمرم ده تا آیه چند تا می‌شه...",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "intro_4_02_b.mp3",
        text: "لازم به درآوردن جوراب نیست! هر یه آیه قرآن، ۸ تا سکه رایگان میاره توی تب «شهر» تا ساختمون‌هات رو بسازی و نیروهات قوی‌تر شن.",
      },
      {
        speaker: "mahdyar",
        mood: "mischievous",
        audio: "intro_4_03_m.mp3",
        text: "چه معامله خوبی! فقط بابا دانا، بوی سیب‌زمینی سرخ‌کرده که میاد حافظه‌م به اندازه ماهی قرمز می‌شه؛ اگه وسط راه یادم رفت چی؟",
      },
      {
        speaker: "baba",
        mood: "warm",
        audio: "intro_4_04_b.mp3",
        text: "خیالت راحت! هر وقت خواستی، دکمه «👴 راهنما» بالای صفحه رو بزن؛ خودم و تو دوباره همه چی رو مرور می‌کنیم. بزن بریم قرارگاه!",
      },
    ],
  },
];

// ==================== ۲. دیالوگ بخش‌به‌بخش قرارگاه و پایان‌ها ====================
export const HUB_SECTION_DIALOGUES: Record<string, SectionGuideItem> = {
  hub_intro: {
    key: "hub_intro",
    icon: "🕌",
    menuLabel: "معرفی قرارگاه (لابی)",
    badge: "قرارگاه • لابی",
    title: "اتاق کنترل سفینه نیست!",
    tip: "دکمه زرد «شروع مرحله» داستان اصلیه؛ دکمه سبز «چالش امروز» نبرد موج‌به‌موجه.",
    text: "برای شروع بزن روی دکمه زرد «شروع مرحله». دکمه سبز «چالش امروز» هم نبرد موج‌به‌موجه.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "surprised",
        audio: "hub_intro_01_m.mp3",
        text: "وای چقدر دکمه رنگی! اینجا اتاق کنترل سفینه فضاییه؟ کدومو بزنم که یهو پرتاب نشم سمت ماه؟",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "hub_intro_02_b.mp3",
        text: "کمربندتو نبند، روی زمین می‌مونیم! برای شروع بزن روی دکمه زرد «شروع مرحله»؛ دکمه سبز «چالش امروز» هم نبرد موج‌به‌موجه.",
      },
      {
        speaker: "mahdyar",
        mood: "curious",
        audio: "hub_intro_03_m.mp3",
        text: "اون ۴ تا تب پایین چی‌ان؟",
      },
      {
        speaker: "baba",
        mood: "tip",
        audio: "hub_intro_04_b.mp3",
        text: "«مراحل»، «شهر»، «راهنما» و «رتبه‌ها»! هر کدوم رو اولین بار باز کنی، خودم با تو می‌ام و توضیحش می‌دم.",
      },
    ],
  },
  tab_story: {
    key: "tab_story",
    icon: "📜",
    menuLabel: "بخش مراحل (۱ تا ۱۶)",
    badge: "تب مراحل",
    title: "پله‌های نردبون پیروزی!",
    tip: "هر مرحله باز رو لمس کنی مستقیم می‌ری توی نبردش!",
    text: "مثل پله‌های نردبون، هر مرحله رو که ببری درِ بعدی خودش باز می‌شه؛ تازه وسطاش نیروهای تازه هم میاد.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "curious",
        audio: "tab_story_01_m.mp3",
        text: "بابا دانا، چرا بقیه مراحل قفل زدن؟ شاید با من قهرن؟",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "tab_story_02_b.mp3",
        text: "نه پسرم، خجالتین! مثل پله‌های نردبون، هر مرحله رو که ببری درِ بعدی خودش باز می‌شه؛ تازه وسطاش نیروهای تازه هم میاد.",
      },
    ],
  },
  deck_picker: {
    key: "deck_picker",
    icon: "🃏",
    menuLabel: "چیدن و ارتقای نیروها",
    badge: "ترکیب نیروها",
    title: "زیپ کوله پاره می‌شه!",
    tip: "تا ۴ کارت آزاد رو انتخاب کن؛ دکمه زرد زیر هر کارت سطحش رو تا ۵ بالا می‌بره.",
    text: "توی هر نبرد تا ۴ تا نیرو جا داری. بزن روی هر کارت باز تا بیاد توی ترکیبت؛ دکمه زرد زیرش هم با سکه سطحش رو تا ۵ بالا می‌بره.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "mischievous",
        audio: "deck_01_m.mp3",
        text: "نمی‌شه همه‌ی ۷ تا نیرو رو بچپونم توی کوله و ببرم جنگ؟ قول می‌دم زیپشو تا ته بکشم!",
      },
      {
        speaker: "baba",
        mood: "tip",
        audio: "deck_02_b.mp3",
        text: "زیپ کوله پاره می‌شه! توی هر نبرد تا ۴ تا جا داری. بزن روی هر کارت باز تا بیاد توی ترکیبت؛ دکمه زرد زیرش هم با سکه سطحش رو تا ۵ بالا می‌بره.",
      },
    ],
  },
  tab_utopia: {
    key: "tab_utopia",
    icon: "🏙️",
    menuLabel: "شهر و جایزه قرآن",
    badge: "آرمان‌شهر • قرآن",
    title: "ساختمون بساز و قوی شو!",
    tip: "هر ۱ آیه قرآن در بخش ختم، ۸ سکه رایگان برای همین شهر بهت می‌ده!",
    text: "هر یه آیه قرآن توی بخش ختم، ۸ تا سکه رایگان میاره اینجا؛ باهاشون این ۵ تا ساختمون رو بساز تا توی همه جنگ‌ها قوی‌تر شی.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "surprised",
        audio: "tab_utopia_01_m.mp3",
        text: "وای چه ساختمونای قشنگی! ولی صبر کنید حساب کنم... اگه ده تا آیه بخونم... اِ، انگشتای دستم تموم شد!",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "tab_utopia_02_b.mp3",
        text: "همه رو یه جا حساب نکن قهرمان! هر یه آیه قرآن توی بخش ختم، ۸ تا سکه رایگان میاره اینجا؛ باهاشون این ۵ تا ساختمون رو بساز تا توی همه جنگ‌ها قوی‌تر شی.",
      },
    ],
  },
  tab_counters: {
    key: "tab_counters",
    icon: "⚔️",
    menuLabel: "کی ضد کیه؟",
    badge: "راهنمای نبرد",
    title: "برگه تقلب رسمی و مجاز!",
    tip: "قبل از مراحل سخت، یه نگاه بنداز کدوم نیرو جلوی کدوم دشمن بهتره.",
    text: "هر دشمن یه قلق داره؛ قبل از مراحل سخت یه نگاه بنداز که بهترین نیرو رو بفرستی جلو.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "mischievous",
        audio: "tab_counters_01_m.mp3",
        text: "اوه! برگه تقلب رسمی گذاشتین اینجا؟ قانونیِ قانونی هست دیگه؟",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "tab_counters_02_b.mp3",
        text: "اینجا کاملاً مجازه! هر دشمن یه قلق داره؛ قبل از مراحل سخت یه نگاه بنداز که بهترین نیرو رو بفرستی جلو.",
      },
    ],
  },
  tab_leaderboard: {
    key: "tab_leaderboard",
    icon: "🏆",
    menuLabel: "جدول رتبه‌ها",
    badge: "جدول رتبه‌ها",
    title: "امضای قهرمانی مهدیار!",
    tip: "با ساختن حساب کاربری اسمت توی جدول هفته، ماه و کل ثبت می‌شه.",
    text: "اگه حساب کاربری بسازی اسمت میاد تو جدول! ولی فعلاً مهم‌تر از امضا اینه که هر روز از دیروز خودت بهتر شی.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "excited",
        audio: "tab_lb_01_m.mp3",
        text: "یعنی از الان تمرین کنم چطور امضای قهرمانی بزنم برای جدول برترین‌ها؟",
      },
      {
        speaker: "baba",
        mood: "warm",
        audio: "tab_lb_02_b.mp3",
        text: "اگه حساب کاربری بسازی اسمت میاد تو جدول! ولی فعلاً مهم‌تر از امضا اینه که هر روز از دیروز خودت بهتر شی.",
      },
    ],
  },
  phase_dossier: {
    key: "phase_dossier",
    icon: "🎉",
    menuLabel: "پرونده بعد از برد",
    badge: "آفرین قهرمان!",
    title: "خیمه عهد سالم موند!",
    tip: "داستان کوتاه رو بخون و به سؤالش جواب بده تا +۲۰ سکه دیگه هم بگیری!",
    text: "۳۵ تا سکه گرفتی. این داستان کوتاه رو بخون؛ به سؤالش درست جواب بدی ۲۰ تا سکه دیگه هم می‌بری!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "excited",
        audio: "win_01_m.mp3",
        text: "بردییییم! دیدید حتی یه چین هم روی پرده خیمه نیفتاد؟! مأموریت بعدی جام جهانیه یا مرحله دو؟",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "win_02_b.mp3",
        text: "فعلاً مرحله دو قهرمان! ۳۵ تا سکه گرفتی. این داستان کوتاه رو بخون؛ به سؤالش درست جواب بدی ۲۰ تا سکه دیگه هم می‌بری!",
      },
    ],
  },
  phase_endless_summary: {
    key: "phase_endless_summary",
    icon: "⚡",
    menuLabel: "نتیجه چالش امروز",
    badge: "خسته نباشی!",
    title: "ماراتن شست دست راست!",
    tip: "تمام سکه‌هات ذخیره شد؛ از تب «شهر» برای رکورد بالاتر قدرت بگیر!",
    text: "مدالت همین سکه‌های ذخیره شده است پسرم! می‌تونی بری جدول رتبه‌ها یا اگه از نیم ساعتت مونده، رکورد خودت رو بزنی.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "laugh",
        audio: "endless_01_m.mp3",
        text: "آخ، شست دست راستم الان یه ماراتن دوید! براش مدال نمی‌دن؟",
      },
      {
        speaker: "baba",
        mood: "warm",
        audio: "endless_02_b.mp3",
        text: "مدالت همین سکه‌های ذخیره شده است پسرم! می‌تونی بری جدول رتبه‌ها یا اگه از نیم ساعتت مونده، رکورد خودت رو بزنی.",
      },
    ],
  },
  phase_gameover: {
    key: "phase_gameover",
    icon: "💪",
    menuLabel: "وقتی می‌بازیم چیکار کنیم؟",
    badge: "عیبی نداره!",
    title: "انگار سلف‌سرویسه!",
    tip: "دفعه بعد زودتر نور زردها رو بزن و اگه سکه داری قبلش یه سر به «شهر» بزن.",
    text: "فدای سرت قهرمان! دفعه بعد زودتر نور زردها رو بزن و اگه سکه داری قبلش برو توی «شهر»!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "sad",
        audio: "lose_01_m.mp3",
        text: "ببخشید بابا دانا، فکر کنم فقط دو ثانیه پلک زدم؛ برگشتم دیدم دشمن‌ها رفتن تو خیمه انگار سلف‌سرویسه!",
      },
      {
        speaker: "baba",
        mood: "warm",
        audio: "lose_02_b.mp3",
        text: "فدای سرت قهرمان! منم یه بار توی شطرنج سر سه حرکت کیش‌و‌مات شدم. دفعه بعد زودتر نور زردها رو بزن و اگه سکه داری قبلش برو توی «شهر»!",
      },
    ],
  },
};

export const HUB_GUIDE_MENU_KEYS: string[] = [
  "hub_intro",
  "tab_story",
  "deck_picker",
  "tab_utopia",
  "tab_counters",
  "tab_leaderboard",
];

// ==================== ۳. آموزش ۶ قدمی داخل نبرد (مرحله ۱) ====================
export const BATTLE_COACH_STEPS: GuideCard[] = [
  {
    step: 1,
    icon: "✨",
    badge: "قدم ۱ از ۶ • نور انرژی",
    title: "زولبیای نورانی نه، انرژیه!",
    text: "روی گوی زرد آسمونی بزن تا انرژی ✨ بگیری.",
    tip: "هر وقت نور زرد دیدی، سریع بزن روش قبل از اینکه بره!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "surprised",
        audio: "battle_1_01_m.mp3",
        text: "بابا دانا! یه زولبیای نورانی گرد از آسمون افتاد پایین! اجازه هست یه گاز کوچولو بزنم؟",
      },
      {
        speaker: "baba",
        mood: "laugh",
        audio: "battle_1_02_b.mp3",
        text: "نه شکموی قهرمان، اون نور انرژیه! سریع بزن روش تا انرژی ✨ بگیری؛ به درد جنگ می‌خوره، نه چایی!",
      },
    ],
  },
  {
    step: 2,
    icon: "🌱",
    badge: "قدم ۲ از ۶ • کاشتن نیرو",
    title: "از نوار پایین نیرو بکار!",
    text: "کارت «یاد خدا» رو از نوار پایین بردار و توی خونه سبز بکار.",
    tip: "اگه کارت کم‌رنگه یعنی هنوز انرژی زردت به اندازه قیمتش نرسیده.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "mischievous",
        audio: "battle_2_01_m.mp3",
        text: "انرژی گرفتم! الان انقدر اخم جدی می‌کنم که این دیو خواب‌آلود بترسه برگرده... هوف! بیشتر شبیه عطسه شد!",
      },
      {
        speaker: "baba",
        mood: "tip",
        audio: "battle_2_02_b.mp3",
        text: "اخم‌هات رو نگه دار! از نوار پایین صفحه کارت «یاد خدا» رو بردار و بذارش توی یه خونه سبز درست جلوی راهش.",
      },
    ],
  },
  {
    step: 3,
    icon: "⭐",
    badge: "قدم ۳ از ۶ • ارتقای نیرو",
    title: "یه دونه کاردرست!",
    text: "دوباره بزن روی همون نیرویی که کاشتی تا بره سطح ۲.",
    tip: "دو تا نیروی سطح ۲ خیلی قوی‌تر از کلی نیروی سطح ۱ هستن!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "excited",
        audio: "battle_3_01_m.mp3",
        text: "تق! ببینید چه قشنگ می‌زنه! الان اگه پنجاه تا ازش بذارم کنار هم، فکر کنم دست همو بگیرن سرود بخونن!",
      },
      {
        speaker: "baba",
        mood: "tip",
        audio: "battle_3_02_b.mp3",
        text: "یه دونه کاردرست بهتر از یه لشکر شلوغه! دوباره بزن روی همون نیرو که کاشتی تا بره سطح ۲ و تیرهاش حسابی قوی شن.",
      },
    ],
  },
  {
    step: 4,
    icon: "⛺",
    badge: "قدم ۴ از ۶ • جان خیمه",
    title: "نکنه خیمه سرما خورده؟",
    text: "عدد کنار ⛺ جان خیمه عهدته؛ نذار دشمن‌ها صفرش کنن!",
    tip: "توی همون ردیفی که دشمن میاد نیرو بذار تا به خیمه نرسه.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "surprised",
        audio: "battle_4_01_m.mp3",
        text: "ای وای! عدد کنار ⛺ بالای صفحه کم شد؛ نکنه خیمه سرما خورده؟ برم براش پتو بیارم؟",
      },
      {
        speaker: "baba",
        mood: "warm",
        audio: "battle_4_02_b.mp3",
        text: "نه پسرم، اون جان خیمه عهدته! دشمن‌ها توی هر ردیف از چپ میان سمت راست؛ نذار به خیمه برسن و صفرش کنن.",
      },
    ],
  },
  {
    step: 5,
    icon: "🤲",
    badge: "قدم ۵ از ۶ • دکمه‌های کمکی",
    title: "حذف و دکمه‌های بالای صفحه",
    text: "«🕌 توسل» جان خیمه رو پر می‌کنه؛ «🤲 یا صاحب‌الزمان!» موج نور می‌زنه؛ «♻ حذف» نیروی خودت رو برمی‌داره.",
    tip: "هر وقت نیاز داشتی نفس بکشی یا فکر کنی، دکمه «⏸» رو بزن!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "curious",
        audio: "battle_5_01_m.mp3",
        text: "ببخشید بابا دانا، این دکمه «♻ حذف» دشمن رو حذف می‌کنه یا خودم رو؟ «۲×» هم کارتون‌ها رو تند می‌کنه؟",
      },
      {
        speaker: "baba",
        mood: "tip",
        audio: "battle_5_02_b.mp3",
        text: "«♻ حذف» برای برداشتن نیروی خودته که جاشو عوض کنی! «🕌 توسل» توی ۵۰٪ جان خیمه و نیروها رو پر می‌کنه. «🤲 یا صاحب‌الزمان!» توی ۱۰۰٪ یه موج نور می‌زنه! «۱× / ۲×» سرعته و «⏸» استراحت.",
      },
    ],
  },
  {
    step: 6,
    icon: "🚩",
    badge: "قدم ۶ از ۶ • پیروزی",
    title: "حافظه ماهی قرمز و دکمه کمک!",
    text: "نوار پایین-راست تا پرچم پیروزی رو نشون می‌ده؛ دکمه «👴 راهنما» هم همیشه بالاست!",
    tip: "بزن بریم خیمه عهد رو با هم حفظ کنیم قهرمان!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "laugh",
        audio: "battle_6_01_m.mp3",
        text: "همه‌شو مثل آب خوردن یاد گرفتم! فقط یه مشکل کوچیک: بوی سیب‌زمینی سرخ‌کرده که میاد، حافظه‌م به اندازه ماهی قرمز می‌شه!",
      },
      {
        speaker: "baba",
        mood: "warm",
        audio: "battle_6_02_b.mp3",
        text: "خیالت راحت! نوار کوچیک پایین-راست نشون می‌ده چقدر تا پرچم پیروزی مونده؛ هر وقت هم یادت رفت، دکمه «👴 راهنما» بالای صفحه رو بزن تا دوباره بیام کمکت.",
      },
    ],
  },
];

// ==================== ۴. منوی کمک سریع وسط نبرد ====================
export const BATTLE_HELP_TOPICS: BattleHelpTopic[] = [
  {
    id: "plant",
    icon: "🌱",
    label: "چطوری نیرو بذارم و قوی کنم؟",
    title: "کاشتن و ارتقای نیروها",
    text: "از نوار پایین کارت روشن رو بردار و بذار توی خونه سبز. دوباره روش بزنی قوی‌تر می‌شه!",
    tip: "می‌تونی کارت رو با انگشتت هم بکشی و بندازی توی خونه سبز.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "curious",
        text: "دوباره یادم رفت نیروها رو از کجا بیارم توی زمین!",
      },
      {
        speaker: "baba",
        mood: "tip",
        text: "از نوار پایین صفحه روی یه کارت روشن بزن و بعد بزن توی خونه سبز! دوباره روی همون نیرو بزنی سطحش میره بالا و تیرهاش قوی‌تر می‌شن.",
      },
    ],
  },
  {
    id: "energy",
    icon: "✨",
    label: "نور زرد و گل صلوات چیه؟",
    title: "جمع کردن انرژی نور",
    text: "روی گوی‌های زرد بزن؛ از مرحله ۲ گل صلوات هم خودش انرژی می‌سازه!",
    tip: "اول بازی اگه گل صلوات داری، زودتر یکی دو تاش رو بکار.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "surprised",
        text: "کارت‌ها کم‌رنگ شدن! نکنه انرژی نورم تموم شده؟",
      },
      {
        speaker: "baba",
        mood: "tip",
        text: "سریع روی گوی‌های زرد آسمون بزن تا انرژی ✨ بگیری! اگه از مرحله ۲ به بعد «گل صلوات» هم بکاری، خودش برات نور می‌سازه و سرعت نیروهای کنارش رو بیشتر می‌کنه.",
      },
    ],
  },
  {
    id: "buttons",
    icon: "⚡",
    label: "دکمه‌های بالای صفحه چین؟",
    title: "دکمه‌های کمکی بالای نبرد",
    text: "توسل جان رو پر می‌کنه، یا صاحب‌الزمان موج نور می‌زنه، ۱×/۲× سرعته و ⏸ استراحت.",
    tip: "عدد کنار ⛺ جان خیمه‌ات رو نشون می‌ده؛ نذار صفر شه!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "curious",
        text: "دکمه‌های بالای صفحه کدوم‌شون چی کار می‌کردن؟",
      },
      {
        speaker: "baba",
        mood: "tip",
        text: "«🕌 توسل» در ۵۰٪ جان خیمه و نیروها رو پر می‌کنه. «🤲 یا صاحب‌الزمان!» در ۱۰۰٪ موج نور می‌زنه. «۱×/۲×» سرعته و «⏸» بازی رو نگه می‌داره.",
      },
    ],
  },
  {
    id: "enemies",
    icon: "👾",
    label: "دشمن‌ها کی‌ان و چیکار کنم؟",
    title: "قلقِ شکست دادن دشمن‌ها",
    text: "غفلت ← یاد خدا | تردید ← کتاب معرفت | ناامیدی ← برق امید | هوای نفس ← سپر صبر + تقوا + ایثار.",
    tip: "اگه یه ردیف خالی بود و دشمن اومد توش، سریع همون ردیف نیرو بذار.",
    lines: [
      {
        speaker: "mahdyar",
        mood: "surprised",
        text: "این دشمن‌ها هر کدوم یه سازی می‌زنن! جلوی کدوم چی بذارم؟",
      },
      {
        speaker: "baba",
        mood: "tip",
        text: "غفلت با «یاد خدا»، تردید که خط عوض می‌کنه با «کتاب معرفت»، ناامیدیِ سنگی با «برق امید»، و فرمانده هوای نفس با «سپر صبر، نگین تقوا و بمب ایثار»!",
      },
    ],
  },
  {
    id: "recycle",
    icon: "♻",
    label: "دکمه حذف و نوار پیروزی چیه؟",
    title: "برداشتن نیرو و دیدن پیشرفت",
    text: "«♻ حذف» نیروی خودت رو برمی‌داره؛ نوار پایین-راست تا پرچم پیروزی رو نشون می‌ده.",
    tip: "تا وقتی دکمه «حذف» قرمزه، حواست باشه اشتباهی روی نیرویی نزنی!",
    lines: [
      {
        speaker: "mahdyar",
        mood: "curious",
        text: "اگه یه نیرو رو اشتباه گذاشتم و خواستم بدونم چقدر تا برد مونده چی؟",
      },
      {
        speaker: "baba",
        mood: "tip",
        text: "پایین صفحه بزن روی «♻ حذف» و بعد روی اون نیرو تا برداشته شه! نوار کوچیک پایین-راست هم نشون می‌ده چقدر تا پرچم پیروزی مونده.",
      },
    ],
  },
];

// ==================== ۵. معرفی دونفره نیروها و دشمن‌ها ====================
export const DEFENDER_DIALOGUES: Record<
  "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar",
  DialogueLine[]
> = {
  torch: [
    { speaker: "mahdyar", mood: "curious", audio: "def_torch_01_m.mp3", text: "این چراغه چراغ‌قوه شب‌خوابه؟" },
    { speaker: "baba", mood: "laugh", audio: "def_torch_02_b.mp3", text: "اسمش «یاد خدا»ست! مثل فانوس وسط تاریکی مستقیم تیر می‌زنه و دیو غفلت رو بیدار و سر جاش می‌شونه." },
  ],
  salawat: [
    { speaker: "mahdyar", mood: "surprised", audio: "def_salawat_01_m.mp3", text: "اِ! این گل خوشگله مگه دستکش بوکس داره؟" },
    { speaker: "baba", mood: "laugh", audio: "def_salawat_02_b.mp3", text: "نه، مسئول تغذیه‌ست! خودش برات نور زرد ✨ می‌سازه و سرعت نیروهای بغل دستش رو هم بیشتر می‌کنه." },
  ],
  shield: [
    { speaker: "mahdyar", mood: "laugh", audio: "def_shield_01_m.mp3", text: "من وقتی دمپاییام گم می‌شه و دیر می‌رسم صبرم تموم می‌شه! کاش این سپرو داشتم!" },
    { speaker: "baba", mood: "tip", audio: "def_shield_02_b.mp3", text: "«سپر صبر» مثل دیوار جلوی دشمن می‌ایسته؛ اگه «یاد خدا» رو بذاری درست پشت سرش، تیرهاش دو برابر قوی‌تر می‌شن!" },
  ],
  lightning: [
    { speaker: "mahdyar", mood: "excited", audio: "def_light_01_m.mp3", text: "زِرِق! بابا دانا، این باطری ماشین‌اسباب‌بازی منو هم شارژ می‌کنه؟" },
    { speaker: "baba", mood: "tip", audio: "def_light_02_b.mp3", text: "اونو نه، اما دل‌ها رو شارژ می‌کنه! «برق امید» وقتی به یک نقطه می‌خوره، دشمن‌های نزدیک به هم رو ۲ تا ۳ ثانیه برق می‌گیره و سرعتشون رو نصف می‌کنه." },
  ],
  ilm: [
    { speaker: "mahdyar", mood: "surprised", audio: "def_ilm_01_m.mp3", text: "کاش کتاب ریاضی منم این‌جوری سه تا تیر نوری با هم می‌زد... البته به سمت مشق‌هام!" },
    { speaker: "baba", mood: "laugh", audio: "def_ilm_02_b.mp3", text: "«کتاب معرفت» هم‌زمان بالا، وسط و پایین رو می‌بینه و جلوی شبح تردید رو می‌گیره." },
  ],
  taqwa: [
    { speaker: "mahdyar", mood: "curious", audio: "def_taqwa_01_m.mp3", text: "این نگین سبز چرا این‌قدر برق می‌زنه؟" },
    { speaker: "baba", mood: "tip", audio: "def_taqwa_02_b.mp3", text: "اسمش «نگین تقوا»ست! دور خودش یه حلقه نور سبز داره؛ هر دشمنی نزدیکش بیاد، بدون نوبت پشت‌سرهم آسیب می‌بینه!" },
  ],
  isar: [
    { speaker: "mahdyar", mood: "surprised", audio: "def_isar_01_m.mp3", text: "وای! من برم زیر میز قایم شم الان می‌ترکه!" },
    { speaker: "baba", mood: "warm", audio: "def_isar_02_b.mp3", text: "نترس، فقط برای دشمن‌هاست! «بمب ایثار» از خودش می‌گذره تا بقیه در امان بمونن؛ همون لحظه کاشتن، دشمن‌های دورشو یکجا پاک می‌کنه!" },
  ],
};

export const ENEMY_DIALOGUES: Record<"ghofl" | "tardid" | "naomidi" | "boss", DialogueLine[]> = {
  ghofl: [
    { speaker: "mahdyar", mood: "surprised", audio: "en_ghofl_01_m.mp3", text: "این چرا عین دوشنبه صبح ساعت ۷ بدون صبحونه راه میره؟!" },
    { speaker: "baba", mood: "laugh", audio: "en_ghofl_02_b.mp3", text: "چون «دیو غفلت»ه؛ خواب‌آلوده و یادش رفته اصلاً کجا اومده. با «یاد خدا» بیدارش کن برگرده!" },
  ],
  tardid: [
    { speaker: "mahdyar", mood: "surprised", audio: "en_tardid_01_m.mp3", text: "اِ! یه لحظه وایسا ببینمت، این که داره لی‌لی‌بازی می‌کنه هی می‌پره اون یکی ردیف!" },
    { speaker: "baba", mood: "tip", audio: "en_tardid_02_b.mp3", text: "«شبح تردید»ه، می‌خواد گیجت کنه! «کتاب معرفت» بذار که هر سه ردیف رو با هم ببنده." },
  ],
  naomidi: [
    { speaker: "mahdyar", mood: "sad", audio: "en_naomidi_01_m.mp3", text: "بابا دانا، این لباسش عین کوه سنگیه... نکنه ناهار بتن خورده باشه؟" },
    { speaker: "baba", mood: "warm", audio: "en_naomidi_02_b.mp3", text: "هیکلش گول‌زننده است پسرم! «غول ناامیدی» می‌خواد بگی نمی‌شه؛ با «برق امید» کُندش کن تا ببینی خیلی هم خوب شکست می‌خوره." },
  ],
  boss: [
    { speaker: "mahdyar", mood: "surprised", audio: "en_boss_01_m.mp3", text: "یا خدا! این چرا طوری میاد تو که انگار کنترل تلویزیون رو گرفته دستش و صاحب‌خونه شده؟!" },
    { speaker: "baba", mood: "laugh", audio: "en_boss_02_b.mp3", text: "دقیقاً همین‌طوره! «هوای نفس» فقط می‌گه «هر چی دلت خواست بکن». با «سپر صبر»، «نگین تقوا» و «بمب ایثار» حسابشو می‌رسیم!" },
  ],
};

// سازگاری با ارجاعات قبلی
export const WELCOME_GUIDE_STEPS: GuideCard[] = WELCOME_SCENES.map((sc, i) => ({
  step: i + 1,
  icon: sc.icon,
  badge: sc.badge,
  title: sc.title,
  text: sc.lines[sc.lines.length - 1]?.text || "",
  tip: sc.tip,
  lines: sc.lines,
}));

export const HUB_SECTION_GUIDES = HUB_SECTION_DIALOGUES;
export const BATTLE_COACH_DIALOGUES = BATTLE_COACH_STEPS;
export const BATTLE_HELP_DIALOGUES = BATTLE_HELP_TOPICS;

export const KID_DEFENDER_GUIDES: Record<keyof typeof DEFENDER_DIALOGUES, string> = {
  torch: DEFENDER_DIALOGUES.torch[1].text,
  salawat: DEFENDER_DIALOGUES.salawat[1].text,
  shield: DEFENDER_DIALOGUES.shield[1].text,
  lightning: DEFENDER_DIALOGUES.lightning[1].text,
  ilm: DEFENDER_DIALOGUES.ilm[1].text,
  taqwa: DEFENDER_DIALOGUES.taqwa[1].text,
  isar: DEFENDER_DIALOGUES.isar[1].text,
};

export const KID_ENEMY_GUIDES: Record<keyof typeof ENEMY_DIALOGUES, string> = {
  ghofl: ENEMY_DIALOGUES.ghofl[1].text,
  tardid: ENEMY_DIALOGUES.tardid[1].text,
  naomidi: ENEMY_DIALOGUES.naomidi[1].text,
  boss: ENEMY_DIALOGUES.boss[1].text,
};
