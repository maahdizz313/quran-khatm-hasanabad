export type Martyr = {
  id: number;
  name: string;
  title?: string;
  birthYear: string;
  martyrdomDate: string;
  martyrdomPlace: string;
  image: string;
  gallery: string[];
  biography: string;
  will: string;
};

const MARTYR_NAMES = [
  "شهید هادی حسن",
  "شهید غلامعلی آقامحمدی",
  "شهید حسین نیکوگفتار",
  "شهید علیرضا ابوالقاسم",
  "شهید سیدحسن احسانی راد",
  "شهید سیدابراهیم احسانی راد",
  "شهید حسن محمدحسن",
  "شهید سعید مهرجو",
  "شهید علیرضا لطیفی",
  "شهید رستم ثاقبی",
  "شهید رامین مرادی",
  "شهید شمس الله اله وردی",
  "شهید علی اصغر نوده فراهانی",
  "شهید علی یوسفی",
];

export const MARTYRS: Martyr[] = MARTYR_NAMES.map((fullName, index) => {
  const num = index + 1;
  return {
    id: num,
    name: fullName,
    title: "شهید والامقام حسن‌آباد خالصه",
    birthYear: "۱۳۴۵",
    martyrdomDate: "۱۳۶۵",
    martyrdomPlace: "جبهه‌های حق علیه باطل",
    image: `/shohada/${num}.jpg`,
    // مسیر عکس‌های مراسم تشییع و ختم (در صورت وجود در پوشه public/shohada/gallery نمایش داده می‌شوند)
    gallery: [
      `/shohada/gallery/${num}-1.jpg`,
      `/shohada/gallery/${num}-2.jpg`,
      `/shohada/gallery/${num}-3.jpg`,
      `/shohada/gallery/${num}-4.jpg`,
    ],
    biography: `زندگینامه ${fullName}؛ این بخش آماده درج خاطرات، ویژگی‌های اخلاقی و نحوه شهادت این شهید بزرگوار در فایل lib/martyrs.ts است.`,
    will: `فرازی از وصیت‌نامه ${fullName}؛ «پشتیبان ولایت فقیه باشید و قرآن کریم را سرلوحه زندگی خود قرار دهید...» (متن کامل وصیت‌نامه در فایل lib/martyrs.ts قابل ویرایش است).`,
  };
});