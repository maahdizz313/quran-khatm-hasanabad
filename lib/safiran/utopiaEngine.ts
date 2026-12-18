export type DefenderKey = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";
export type EnemyKey = "ghofl" | "tardid" | "naomidi" | "boss";

export interface UtopiaBuilding {
  id: "minaret" | "academy" | "bazaar" | "citadel" | "observatory";
  title: string;
  subtitle: string;
  maxLevel: number;
  baseCost: number;
  effectLabel: (lvl: number) => string;
}

export interface WaveBoon {
  id: string;
  title: string;
  desc: string;
  badge: string;
  apply: (mods: RunModifiers) => RunModifiers;
}

export interface RunModifiers {
  damageMult: number;
  fireRateMult: number;
  sunGainMult: number;
  shieldHpMult: number;
  slowPowerBonus: number;
  counterBonusMult: number;
}

export interface DailyChallengeInfo {
  dateKey: string;
  title: string;
  subtitle: string;
  focusEnemy: EnemyKey;
  recommendedDefender: DefenderKey;
  rewardGems: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  startingSun: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  rankTitle: string;
  bestWave: number;
  utopiaLevel: number;
  score: number;
  isPlayer?: boolean;
}

export const DEFAULT_RUN_MODIFIERS: RunModifiers = {
  damageMult: 1,
  fireRateMult: 1,
  sunGainMult: 1,
  shieldHpMult: 1,
  slowPowerBonus: 0,
  counterBonusMult: 1.65,
};

// ارکان «قرارگاه منتظران» با نام‌های واقعی و ملموس
export const UTOPIA_BUILDINGS: UtopiaBuilding[] = [
  {
    id: "minaret",
    title: "محراب نماز و یاد خدا",
    subtitle: "قدرت ایستادگی باورها در میدان بیشتر می‌شه",
    maxLevel: 10,
    baseCost: 35,
    effectLabel: (lvl) => `+${lvl * 8}% قدرت اثرگذاری`,
  },
  {
    id: "bazaar",
    title: "سفره توکل و صلوات",
    subtitle: "توکل بیشتری برای چیدن سنگرها به دست میاری",
    maxLevel: 10,
    baseCost: 30,
    effectLabel: (lvl) => `+${lvl * 10}% ذخیره توکل`,
  },
  {
    id: "academy",
    title: "کتابخانه معرفت",
    subtitle: "باورها با سرعت بیشتری جلوی آفت‌ها می‌ایستن",
    maxLevel: 10,
    baseCost: 40,
    effectLabel: (lvl) => `+${lvl * 7}% سرعت عمل`,
  },
  {
    id: "citadel",
    title: "حصار تقوا و صبر",
    subtitle: "استقامت سپرها و سنگرهای دل بیشتر می‌شه",
    maxLevel: 10,
    baseCost: 35,
    effectLabel: (lvl) => `+${lvl * 12}% استقامت سنگر`,
  },
  {
    id: "observatory",
    title: "رصدخانه بصیرت",
    subtitle: "تشخیص حق و باطل دقیق‌تر و پاداش بیشتر می‌شه",
    maxLevel: 10,
    baseCost: 45,
    effectLabel: (lvl) => `+${lvl * 10}% بصیرت و توشه`,
  },
];

// جدول تقابل باورهای قرآنی و آفت‌های درون
export const MORAL_COUNTERS: Array<{
  viceKey: EnemyKey;
  viceName: string;
  viceTitle: string;
  viceDesc: string;
  virtueKey: DefenderKey;
  virtueName: string;
  virtueTitle: string;
  counterRule: string;
}> = [
  {
    viceKey: "ghofl",
    viceName: "غفلت و فراموشی",
    viceTitle: "بی‌خبری از یاد خدا",
    viceDesc: "یواش و دسته‌جمعی جلو میاد تا یاد خدا و هدف زندگی رو از سرت بندازه.",
    virtueKey: "torch",
    virtueName: "یاد خدا",
    virtueTitle: "بیداری دل",
    counterRule: "یاد مداوم خدا غفلت رو در هم می‌شکنه و دل رو بیدار نگه می‌داره!",
  },
  {
    viceKey: "tardid",
    viceName: "وسوسه و شک",
    viceTitle: "سریع و بهانه‌جو",
    viceDesc: "تند حرکت می‌کنه و مدام مسیر عوض می‌کنه تا دلت رو دو به شک کنه.",
    virtueKey: "ilm",
    virtueName: "کتاب معرفت",
    virtueTitle: "بصیرت قرآنی",
    counterRule: "معرفت قرآن و اهل‌بیت (ع) راه وسوسه‌ها رو می‌بنده و شبهه رو از بین می‌بره!",
  },
  {
    viceKey: "naomidi",
    viceName: "ناامیدی",
    viceTitle: "سنگین و زره سنگی",
    viceDesc: "با زره سنگی القا می‌کنه که «دیگه فایده‌ای نداره و راه برگشتی نیست».",
    virtueKey: "lightning",
    virtueName: "برق امید",
    virtueTitle: "امید به رحمت خدا",
    counterRule: "یادآوری رحمت خدا و وعده ظهور، زره ناامیدی رو می‌شکنه و زمین‌گیرش می‌کنه!",
  },
  {
    viceKey: "boss",
    viceName: "هوای نفس",
    viceTitle: "فرمانده لغزش‌ها",
    viceDesc: "وقتی وارد می‌شه، غفلت و وسوسه رو هم تندتر می‌کنه تا خیمه عهد رو بشکنه.",
    virtueKey: "isar",
    virtueName: "ایثار و تقوا",
    virtueTitle: "نه گفتن به هوس",
    counterRule: "با صبر و تقوا جلوش رو بگیر و با ایثار و توسل به اهل‌بیت (ع) شکستش بده!",
  },
];

// توشه‌های تقویتی بین موج‌ها
export const WAVE_BOONS_POOL: WaveBoon[] = [
  {
    id: "truth_lens",
    title: "توکل استوار",
    desc: "قدرت ایستادگی همه باورها ۲۰٪ بیشتر می‌شه.",
    badge: "+۲۰٪ قدرت",
    apply: (m) => ({ ...m, damageMult: +(m.damageMult + 0.2).toFixed(2) }),
  },
  {
    id: "swift_wisdom",
    title: "بصیرت سریع",
    desc: "همه باورها ۱۸٪ سریع‌تر واکنش نشون می‌دن.",
    badge: "+۱۸٪ سرعت",
    apply: (m) => ({ ...m, fireRateMult: +(m.fireRateMult + 0.18).toFixed(2) }),
  },
  {
    id: "sky_blessing",
    title: "برکت ذکر و صلوات",
    desc: "ذخیره توکلی که به دست میاری ۲۵٪ بیشتر می‌شه.",
    badge: "+۲۵٪ توکل",
    apply: (m) => ({ ...m, sunGainMult: +(m.sunGainMult + 0.25).toFixed(2) }),
  },
  {
    id: "iron_patience",
    title: "صبر پولادین",
    desc: "استقامت همه سپرها و سنگرها ۳۰٪ بیشتر می‌شه.",
    badge: "+۳۰٪ استقامت",
    apply: (m) => ({ ...m, shieldHpMult: +(m.shieldHpMult + 0.3).toFixed(2) }),
  },
  {
    id: "hope_surge",
    title: "امید زنده",
    desc: "برق امید سرعت آفت‌ها رو خیلی بیشتر مهار می‌کنه.",
    badge: "+۱۵٪ مهار سرعت",
    apply: (m) => ({ ...m, slowPowerBonus: +(m.slowPowerBonus + 0.15).toFixed(2) }),
  },
  {
    id: "moral_clarity",
    title: "تشخیص حق از باطل",
    desc: "اثرگذاری هر باور در برابر دشمن تخصصی خودش ۳۰٪ بیشتر می‌شه.",
    badge: "+۳۰٪ بصیرت",
    apply: (m) => ({ ...m, counterBonusMult: +(m.counterBonusMult + 0.3).toFixed(2) }),
  },
];

export function getBuildingUpgradeCost(b: UtopiaBuilding, currentLevel: number): number {
  return Math.max(5, Math.round((b.baseCost * Math.pow(1.42, currentLevel)) / 5) * 5);
}

export function computeCityModifiers(levels: Record<string, number>): RunModifiers {
  const minaret = levels.minaret || 0;
  const bazaar = levels.bazaar || 0;
  const academy = levels.academy || 0;
  const citadel = levels.citadel || 0;
  const observatory = levels.observatory || 0;

  return {
    damageMult: +(1 + minaret * 0.08).toFixed(2),
    sunGainMult: +(1 + bazaar * 0.1).toFixed(2),
    fireRateMult: +(1 + academy * 0.07).toFixed(2),
    shieldHpMult: +(1 + citadel * 0.12).toFixed(2),
    slowPowerBonus: +(observatory * 0.02).toFixed(2),
    counterBonusMult: +(1.65 + observatory * 0.1).toFixed(2),
  };
}

export function getDeterministicDailyChallenge(date = new Date()): DailyChallengeInfo {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const dateKey = `${y}-${m}-${d}`;

  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }

  const scenarios: Array<Omit<DailyChallengeInfo, "dateKey">> = [
    {
      title: "هجوم غفلت‌های روزمره",
      subtitle: "غفلت‌ها زیاد شدن! با یاد خدا دل رو بیدار نگه دار.",
      focusEnemy: "ghofl",
      recommendedDefender: "torch",
      rewardGems: 90,
      enemyHpMult: 1.15,
      enemySpeedMult: 1.12,
      startingSun: 225,
    },
    {
      title: "طوفان وسوسه و شک",
      subtitle: "وسوسه‌ها تند حرکت می‌کنن! کتاب معرفت رو در خطوط بچین.",
      focusEnemy: "tardid",
      recommendedDefender: "ilm",
      rewardGems: 105,
      enemyHpMult: 1.1,
      enemySpeedMult: 1.25,
      startingSun: 250,
    },
    {
      title: "سنگینی ناامیدی",
      subtitle: "ناامیدی با زره سنگی اومده! برق امید و سپر صبر رو آماده کن.",
      focusEnemy: "naomidi",
      recommendedDefender: "lightning",
      rewardGems: 120,
      enemyHpMult: 1.3,
      enemySpeedMult: 0.95,
      startingSun: 275,
    },
    {
      title: "نبرد با هوای نفس",
      subtitle: "تمام توان توکل و تقوا رو جمع کن تا از خیمه عهد دفاع کنیم!",
      focusEnemy: "boss",
      recommendedDefender: "salawat",
      rewardGems: 135,
      enemyHpMult: 1.2,
      enemySpeedMult: 1.1,
      startingSun: 300,
    },
  ];

  const picked = scenarios[hash % scenarios.length];
  return { dateKey, ...picked };
}

export function pickThreeRandomBoons(waveNumber: number): WaveBoon[] {
  const pool = [...WAVE_BOONS_POOL];
  const result: WaveBoon[] = [];
  let seed = waveNumber * 97 + 13;
  while (result.length < 3 && pool.length > 0) {
    seed = (seed * 48271) % 2147483647;
    const idx = seed % pool.length;
    result.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return result;
}

export function getCompetitiveLeaderboard(
  playerName: string,
  playerBestWave: number,
  playerUtopiaLevel: number
): LeaderboardEntry[] {
  const playerScore = playerBestWave * 140 + playerUtopiaLevel * 85;
  const rivals: LeaderboardEntry[] = [
    { id: "r1", name: "امیرعلی", rankTitle: "سفیر آماده ظهور", bestWave: 28, utopiaLevel: 19, score: 28 * 140 + 19 * 85 },
    { id: "r2", name: "فاطمه زهرا", rankTitle: "نگهبان خیمه عهد", bestWave: 22, utopiaLevel: 15, score: 22 * 140 + 15 * 85 },
    { id: "r3", name: "محمدطاها", rankTitle: "یاور با بصیرت", bestWave: 17, utopiaLevel: 11, score: 17 * 140 + 11 * 85 },
    { id: "r4", name: "زینب", rankTitle: "منتظر کوشا", bestWave: 12, utopiaLevel: 8, score: 12 * 140 + 8 * 85 },
    { id: "r5", name: "رضا", rankTitle: "سفیر تازه‌نفس", bestWave: 7, utopiaLevel: 4, score: 7 * 140 + 4 * 85 },
  ];

  const me: LeaderboardEntry = {
    id: "player_me",
    name: playerName || "شما",
    rankTitle:
      playerBestWave >= 25
        ? "سفیر آماده ظهور"
        : playerBestWave >= 15
        ? "نگهبان خیمه عهد"
        : playerBestWave >= 8
        ? "یاور با بصیرت"
        : "سفیر تازه‌نفس",
    bestWave: playerBestWave,
    utopiaLevel: playerUtopiaLevel,
    score: playerScore,
    isPlayer: true,
  };

  return [...rivals, me].sort((a, b) => b.score - a.score);
}