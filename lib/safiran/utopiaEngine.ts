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

// بناهای «شهر نور» با اسم‌های ساده و ملموس برای بچه‌ها
export const UTOPIA_BUILDINGS: UtopiaBuilding[] = [
  {
    id: "minaret",
    title: "برج بزرگ شهر",
    subtitle: "تیرهای قهرمان‌ها قوی‌تر می‌شن",
    maxLevel: 10,
    baseCost: 35,
    effectLabel: (lvl) => `+${lvl * 8}% قدرت تیرها`,
  },
  {
    id: "bazaar",
    title: "باغ خورشید",
    subtitle: "نور و سکه بیشتری از آسمون می‌گیری",
    maxLevel: 10,
    baseCost: 30,
    effectLabel: (lvl) => `+${lvl * 10}% نور بیشتر`,
  },
  {
    id: "academy",
    title: "مدرسه قهرمان‌ها",
    subtitle: "قهرمان‌ها تندتر شلیک می‌کنن",
    maxLevel: 10,
    baseCost: 40,
    effectLabel: (lvl) => `+${lvl * 7}% سرعت شلیک`,
  },
  {
    id: "citadel",
    title: "دیوار قلعه",
    subtitle: "جون سپرها و برج‌ها بیشتر می‌شه",
    maxLevel: 10,
    baseCost: 35,
    effectLabel: (lvl) => `+${lvl * 12}% جون بیشتر`,
  },
  {
    id: "observatory",
    title: "رصدخانه ستاره",
    subtitle: "ضربه‌های ضد و جایزه سکه نور بیشتر می‌شه",
    maxLevel: 10,
    baseCost: 45,
    effectLabel: (lvl) => `+${lvl * 10}% جایزه و ضربه ضد`,
  },
];

// جدول ساده و قابل فهم تقابل قهرمان‌ها و دشمن‌ها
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
    viceName: "دیو غفلت و دروغ",
    viceTitle: "خواب‌آلود و فریب‌کار",
    viceDesc: "دسته‌جمعی و یواش جلو میاد تا حواست رو پرت کنه.",
    virtueKey: "torch",
    virtueName: "برج نور",
    virtueTitle: "قهرمان راستی",
    counterRule: "تیرهای برج نور به دیو غفلت و دروغ خیلی بیشتر آسیب می‌زنن!",
  },
  {
    viceKey: "tardid",
    viceName: "شبح تردید",
    viceTitle: "سریع و مرموز",
    viceDesc: "خیلی تند می‌دوه و خطش رو عوض می‌کنه تا سریع به خیمه برسه.",
    virtueKey: "ilm",
    virtueName: "کتاب علم",
    virtueTitle: "قهرمان دانایی",
    counterRule: "امواج کتاب علم جلوی سرعت شبح تردید رو می‌گیرن و شکستش می‌دن!",
  },
  {
    viceKey: "naomidi",
    viceName: "غول ناامیدی",
    viceTitle: "سنگین و زره‌پوش",
    viceDesc: "زره سنگی محکمی داره و با گام‌های سنگین جلو میاد.",
    virtueKey: "lightning",
    virtueName: "برق امید",
    virtueTitle: "قهرمان امید",
    counterRule: "برق امید زره غول ناامیدی رو می‌شکنه و سرعتش رو کم می‌کنه!",
  },
  {
    viceKey: "boss",
    viceName: "رئیس تاریکی",
    viceTitle: "فرمانده دشمن‌ها",
    viceDesc: "آخر موج‌ها میاد و جون خیلی زیادی داره.",
    virtueKey: "isar",
    virtueName: "بمب ایثار",
    virtueTitle: "انفجار نجات‌بخش",
    counterRule: "با سپر صبر جلوش رو بگیر و با بمب ایثار غافلگیرش کن!",
  },
];

// کارت‌های تقویتی کوتاه و شیرین بین موج‌ها
export const WAVE_BOONS_POOL: WaveBoon[] = [
  {
    id: "truth_lens",
    title: "تیرهای قوی‌تر",
    desc: "ضربه همه قهرمان‌ها ۲۰٪ قوی‌تر می‌شه.",
    badge: "+۲۰٪ قدرت",
    apply: (m) => ({ ...m, damageMult: +(m.damageMult + 0.2).toFixed(2) }),
  },
  {
    id: "swift_wisdom",
    title: "شلیک تندتر",
    desc: "همه قهرمان‌ها ۱۸٪ تندتر شلیک می‌کنن.",
    badge: "+۱۸٪ سرعت",
    apply: (m) => ({ ...m, fireRateMult: +(m.fireRateMult + 0.18).toFixed(2) }),
  },
  {
    id: "sky_blessing",
    title: "باران نور",
    desc: "نورهایی که از آسمون میاد ۲۵٪ بیشتر می‌شه.",
    badge: "+۲۵٪ نور",
    apply: (m) => ({ ...m, sunGainMult: +(m.sunGainMult + 0.25).toFixed(2) }),
  },
  {
    id: "iron_patience",
    title: "سپر محکم‌تر",
    desc: "جون همه سپرها و برج‌ها ۳۰٪ بیشتر می‌شه.",
    badge: "+۳۰٪ جون",
    apply: (m) => ({ ...m, shieldHpMult: +(m.shieldHpMult + 0.3).toFixed(2) }),
  },
  {
    id: "hope_surge",
    title: "برق یخی",
    desc: "برق امید دشمن‌ها رو خیلی بیشتر کُند می‌کنه.",
    badge: "+۱۵٪ کندسازی",
    apply: (m) => ({ ...m, slowPowerBonus: +(m.slowPowerBonus + 0.15).toFixed(2) }),
  },
  {
    id: "moral_clarity",
    title: "ضربه طلایی",
    desc: "ضربه به دشمنِ ضدِ خودش ۳۰٪ قوی‌تر می‌شه.",
    badge: "+۳۰٪ ضربه ضد",
    apply: (m) => ({ ...m, counterBonusMult: +(m.counterBonusMult + 0.3).toFixed(2) }),
  },
];

export function getBuildingUpgradeCost(b: UtopiaBuilding, currentLevel: number): number {
  return Math.round(b.baseCost * Math.pow(1.42, currentLevel));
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
      title: "حمله دیوهای غفلت",
      subtitle: "دیوهای غفلت زیاد شدن! با برج نور جلوشون رو بگیر.",
      focusEnemy: "ghofl",
      recommendedDefender: "torch",
      rewardGems: 90,
      enemyHpMult: 1.15,
      enemySpeedMult: 1.12,
      startingSun: 225,
    },
    {
      title: "فرار اشباح تردید",
      subtitle: "اشباح تردید خیلی تند می‌دون! کتاب علم بکار.",
      focusEnemy: "tardid",
      recommendedDefender: "ilm",
      rewardGems: 105,
      enemyHpMult: 1.1,
      enemySpeedMult: 1.25,
      startingSun: 250,
    },
    {
      title: "قدم‌های غول ناامیدی",
      subtitle: "غول‌های سنگی اومدن! برق امید و سپر صبر رو بچین.",
      focusEnemy: "naomidi",
      recommendedDefender: "lightning",
      rewardGems: 120,
      enemyHpMult: 1.3,
      enemySpeedMult: 0.95,
      startingSun: 275,
    },
    {
      title: "نبرد با رئیس تاریکی",
      subtitle: "همه قهرمان‌ها رو آماده کن تا از خیمه دفاع کنیم!",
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
    { id: "r1", name: "امیرعلی", rankTitle: "قهرمان بزرگ شهر", bestWave: 28, utopiaLevel: 19, score: 28 * 140 + 19 * 85 },
    { id: "r2", name: "فاطمه زهرا", rankTitle: "فرمانده نور", bestWave: 22, utopiaLevel: 15, score: 22 * 140 + 15 * 85 },
    { id: "r3", name: "محمدطاها", rankTitle: "نگهبان راستی", bestWave: 17, utopiaLevel: 11, score: 17 * 140 + 11 * 85 },
    { id: "r4", name: "زینب", rankTitle: "یار امید", bestWave: 12, utopiaLevel: 8, score: 12 * 140 + 8 * 85 },
    { id: "r5", name: "رضا", rankTitle: "شاگرد تازه", bestWave: 7, utopiaLevel: 4, score: 7 * 140 + 4 * 85 },
  ];

  const me: LeaderboardEntry = {
    id: "player_me",
    name: playerName || "شما",
    rankTitle:
      playerBestWave >= 25
        ? "قهرمان بزرگ شهر"
        : playerBestWave >= 15
        ? "فرمانده نور"
        : playerBestWave >= 8
        ? "نگهبان راستی"
        : "سفیر تازه‌کار",
    bestWave: playerBestWave,
    utopiaLevel: playerUtopiaLevel,
    score: playerScore,
    isPlayer: true,
  };

  return [...rivals, me].sort((a, b) => b.score - a.score);
}