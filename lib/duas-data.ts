export type DuaSection = {
  arabic: string;
  persian: string;
  repeatTarget?: number;
  repeatLabel?: string;
};

export type DuaCategory = "mahdavi" | "ziyarat" | "munajat";

export type DuaItem = {
  id: string;
  title: string;
  subtitle: string;
  category: DuaCategory;
  badge: string;
  recommendedTime: string;
  audioUrl?: string;
  sections: DuaSection[];
};

export const DUA_CATEGORIES: { id: "all" | DuaCategory; label: string }[] = [
  { id: "all", label: "همه ادعیه (۷)" },
  { id: "mahdavi", label: "ادعیه مهدوی" },
  { id: "ziyarat", label: "زیارات و توسلات" },
  { id: "munajat", label: "مناجات‌ها" },
];

export const DUAS_LIST: DuaItem[] = [
  {
    id: "salamati",
    title: "دعای سلامتی امام زمان (عج)",
    subtitle: "اللَّهُمَّ كُنْ لِوَلِيِّكَ الْحُجَّةِ بْنِ الْحَسَنِ...",
    category: "mahdavi",
    badge: "روزانه",
    recommendedTime: "هر روز و پس از نمازهای واجب • با نوای استاد سماواتی",
    audioUrl: "/audio/salamati.mp3",
    sections: [],
  },
  {
    id: "faraj",
    title: "دعای فرج (إِلَهِي عَظُمَ الْبَلَاءُ)",
    subtitle: "إِلَهِي عَظُمَ الْبَلَاءُ وَ بَرِحَ الْخَفَاءُ...",
    category: "mahdavi",
    badge: "فرج",
    recommendedTime: "قنوت نمازها و ایام انتظار • با نوای علی فانی",
    audioUrl: "/audio/faraj.mp3",
    sections: [],
  },
  {
    id: "ashura",
    title: "زیارت عاشورا (کامل با شمارشگر لعن و سلام)",
    subtitle: "السَّلَامُ عَلَيْكَ يَا أَبَا عَبْدِ اللَّهِ...",
    category: "ziyarat",
    badge: "زیارت",
    recommendedTime: "هر روز و مراسم‌های هیئت • با نوای استاد سماواتی",
    audioUrl: "/audio/ashura.mp3",
    sections: [],
  },
  {
    id: "tawassul",
    title: "دعای توسل (کامل - چهارده معصوم)",
    subtitle: "اللَّهُمَّ إِنِّي أَسْأَلُكَ وَ أَتَوَجَّهُ إِلَيْكَ بِنَبِيِّكَ...",
    category: "ziyarat",
    badge: "توسل",
    recommendedTime: "شب‌های چهارشنبه و مجالس توسل • با نوای استاد سماواتی",
    audioUrl: "/audio/tawassul.mp3",
    sections: [],
  },
  {
    id: "kisa",
    title: "حدیث شریف کساء (کامل)",
    subtitle: "عَنْ فَاطِمَةَ الزَّهْرَاءِ (ع) بِنْتِ رَسُولِ اللَّهِ...",
    category: "ziyarat",
    badge: "حدیث کساء",
    recommendedTime: "برآورده شدن حاجات و مجالس اهل‌بیت • با نوای علی فانی",
    audioUrl: "/audio/kisa.mp3",
    sections: [],
  },
  {
    id: "kumayl",
    title: "دعای کمیل (کامل)",
    subtitle: "اللَّهُمَّ إِنِّي أَسْأَلُكَ بِرَحْمَتِكَ الَّتِي وَسِعَتْ كُلَّ شَيْءٍ...",
    category: "munajat",
    badge: "شب جمعه",
    recommendedTime: "شب‌های جمعه و نیمه شعبان • با نوای استاد سماواتی",
    audioUrl: "/audio/kumayl.mp3",
    sections: [],
  },
  {
    id: "kufah",
    title: "مناجات امیرالمؤمنین (ع) در مسجد کوفه",
    subtitle: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْأَمَانَ يَوْمَ لَا يَنْفَعُ مَالٌ وَ لَا بَنُونَ...",
    category: "munajat",
    badge: "مناجات",
    recommendedTime: "سحرها و شب‌های قدر • با نوای استاد سماواتی",
    audioUrl: "/audio/kufah.mp3",
    sections: [],
  },
];
