"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useBackHandler } from "@/lib/back-navigation";
import * as THREE from "three";
import type { MissionConfig } from "@/lib/safiran-missions";
import { DEFAULT_RUN_MODIFIERS, type DailyChallengeInfo, type RunModifiers } from "@/lib/safiran/utopiaEngine";
import { DefenderSvg } from "./SafiranArt";
import SageGuideOverlay, { type SageTargetPoint } from "./SageGuideOverlay";
import { safiranAudio } from "@/lib/safiran-audio";
import { safiranMusic } from "@/lib/safiran/safiranMusic";
import {
  buildDefender3DMesh,
  updateDefenderAnim3D,
  buildSeveredArm3DMesh,
  buildProjectile3DMesh,
  buildEnemy3DMesh,
  updateEnemyGait3D,
  buildTawbahArrow3DMesh,
  buildTentCitadel3DMesh,
  buildSacredSanctuaryEnvironment3D,
  updateTentCitadel3D,
  updateSanctuaryEnv3D,
  buildNoorSkyBeam3DMesh,
  buildMuzzleFlash3DMesh,
  createUnitHudSprite,
  updateUnitHudSprite,
  type Defender3DType,
  type Enemy3DType,
} from "./Safiran3DModels";
import { BATTLE_COACH_DIALOGUES, BATTLE_COACH_STEPS, BATTLE_HELP_DIALOGUES, BATTLE_HELP_TOPICS, BATTLE_COACH_DONE_KEY, DEFENDER_DIALOGUES, ENEMY_DIALOGUES, KID_DEFENDER_GUIDES, KID_ENEMY_GUIDES, TUTORIAL_STAGE_DONE_KEY } from "@/lib/safiran/babaDanaGuide";
import { SageAvatarSvg, MahdyarAvatarSvg } from "./SageGuideOverlay";
import TutorialSpotlight, { type TutorialStepId } from "./TutorialSpotlight";

export type DefenderType = Defender3DType;

type DefenderUnit = {
  id: string;
  lane: number;
  col: number;
  type: DefenderType;
  level: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  recoil: number;
  hitFlash?: number;
  fuseTimer?: number;
  mesh?: THREE.Group;
  hudSprite?: THREE.Sprite;
};

type EnemyKind = Enemy3DType;

type EnemyUnit = {
  id: number;
  lane: number;
  x: number; // 0..100
  kind: EnemyKind;
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  shockTimer?: number;
  shockResistTimer?: number;
  shockSparkTimer?: number;
  hitFlash: number;
  hitColor: number;
  knockback: number;
  burnTimer: number;
  laneShiftCooldown: number;
  walkPhase: number;
  armDetached: boolean;
  stoneShield?: number;
  bossRallyUsed?: boolean;
  mesh?: THREE.Group;
  hudSprite?: THREE.Sprite;
};

type TawbahArrowState = {
  lane: number;
  status: "ready" | "firing" | "spent";
  x: number;
  mesh?: THREE.Group;
};

type Projectile3D = {
  id: number;
  lane: number;
  x: number;
  damage: number;
  color: "amber" | "cyan" | "super" | "ilm";
  slows: boolean;
  shocks?: boolean;
  shockDur?: number;
  mesh: THREE.Group;
};

type Shockwave3D = {
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
};

type Particle3D = {
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
};

type SeveredArm3D = {
  vx: number;
  vy: number;
  vz: number;
  rotVelX: number;
  rotVelZ: number;
  bounced: boolean;
  grounded: boolean;
  life: number;
  maxLife: number;
  mesh: THREE.Group;
};

type NoorOrb3D = {
  id: number;
  lane: number;
  x: number;
  value: number;
  ttl: number;
  bobPhase: number;
  fallY: number;
  collected?: boolean;
  hitTimer?: number;
  mesh: THREE.Group;
  hoverY?: number;
  maxTtl?: number;
  baseScale?: number;
  fromSalawat?: boolean;
  collectStartY?: number;
};

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const roundToFive = (val: number) => Math.max(5, Math.round(val / 5) * 5);
const getDefenderUpgradeCost = (baseCost: number, currentLevel: number) =>
  roundToFive(baseCost * 0.55 * currentLevel);

const DEFENDER_CATALOG: Record<
  DefenderType,
  {
    name: string;
    cost: number;
    unlockMission: number;
    shortTip: string;
    detailedGuide: string;
    maxHp: number;
    accentColor: string;
  }
> = {
  torch: {
    name: "یاد خدا",
    cost: 40,
    unlockMission: 1,
    shortTip: "شلیک تیرهای نورانی در خط مستقیم",
    detailedGuide:
      "با یاد مداوم خدا غفلت را از دل دور می‌کند. اگر پشت «سپر صبر» قرار بگیرد، اثرش ۲ برابر قوی‌تر می‌شود.",
    maxHp: 135,
    accentColor: "#fbbf24",
  },
  salawat: {
    name: "گل صلوات",
    cost: 30,
    unlockMission: 2,
    shortTip: "تولید انرژی + افزایش سرعت برج‌های مجاور",
    detailedGuide:
      "ذخیره «توکل» تولید می‌کند و سرعت عمل باورهای چسبیده به خود را ۲۵٪ افزایش می‌دهد.",
    maxHp: 110,
    accentColor: "#34d399",
  },
  shield: {
    name: "سپر صبر",
    cost: 35,
    unlockMission: 3,
    shortTip: "سد مقاوم + تقویت مناره پشت سر",
    detailedGuide:
      "جان بسیار زیادی دارد و تیرهای مناره نور با عبور از آن تقویت می‌شوند.",
    maxHp: 540,
    accentColor: "#38bdf8",
  },
  lightning: {
    name: "برق امید",
    cost: 60,
    unlockMission: 4,
    shortTip: "برق‌گرفتگی محدوده‌ای (۲ تا ۳ ثانیه)",
    detailedGuide:
      "با شلیک آرام‌تر، یک محدوده را برق می‌گیرد؛ دشمنان نزدیک هم هم‌زمان متوقف و سپس کُند می‌شوند.",
    maxHp: 145,
    accentColor: "#c084fc",
  },
  ilm: {
    name: "کتاب معرفت",
    cost: 75,
    unlockMission: 9,
    shortTip: "شلیک هم‌زمان به ۳ لاین",
    detailedGuide:
      "هم‌زمان به لاین خود، لاین بالا و لاین پایین پرتو دانش شلیک می‌کند.",
    maxHp: 150,
    accentColor: "#38bdf8",
  },
  taqwa: {
    name: "نگین تقوا",
    cost: 50,
    unlockMission: 14,
    shortTip: "هاله سوزان پیوسته اطراف خود",
    detailedGuide:
      "به تمام دشمنان نزدیک خود آسیب پیوسته می‌زند.",
    maxHp: 280,
    accentColor: "#10b981",
  },
  isar: {
    name: "بمب ایثار",
    cost: 65,
    unlockMission: 15,
    shortTip: "انفجار فوری نوری ۳×۳",
    detailedGuide:
      "بلافاصله پس از کاشت منفجر شده و دشمنان اطراف را نابود می‌کند.",
    maxHp: 999,
    accentColor: "#f97316",
  },
};


const DEFENDER_UNLOCK_GUIDES: Record<DefenderType, string> = KID_DEFENDER_GUIDES;

const ENEMY_UNLOCK_GUIDES: Record<EnemyKind, string> = KID_ENEMY_GUIDES;

type SageAlertItem = {
  key: string;
  badge: string;
  message: string;
  targetKind?: "defender" | "enemy";
  targetId?: string;
};

type Props = {
  testMode?: boolean;
  mission: MissionConfig;
  initialScore: number;
  isFirstTime: boolean;
  playTone: (type: "place" | "upgrade" | "zap" | "boom" | "noorWave" | "win" | "lose") => void;
  onWin: (finalScore: number) => void;
  onCommitStoryWin?: (finalScore: number) => void;
  onVictoryNavigate?: (target: "next" | "dossier" | "hub", finalScore: number) => void;
  onDeckChange?: (deck: DefenderType[]) => void;
  tutorialDone?: boolean;
  onLose: (finalScore: number) => void;
  onExit: () => void;
  gameMode?: "story" | "endless" | "daily";
  cityModifiers?: RunModifiers;
  dailyChallenge?: DailyChallengeInfo | null;
  playerBestWave?: number;
  selectedDeck?: DefenderType[];
  heroLevels?: Partial<Record<DefenderType, number>>;
  onEndlessEnd?: (result: { waveReached: number; score: number; gemsEarned: number; dailyCompleted?: boolean }) => void;
};

export default function SafiranBattleField({
  mission,
  initialScore,
  isFirstTime,
  onWin,
  onLose,
  onExit,
  gameMode = "story",
  cityModifiers,
  dailyChallenge,
  playerBestWave = 1,
  selectedDeck,
  heroLevels,
  onEndlessEnd,
  testMode = false,
  onCommitStoryWin,
  onVictoryNavigate,
  onDeckChange,
  tutorialDone = false,
}: Props) {
  const heroLevelsRef = useRef<Partial<Record<DefenderType, number>>>(heroLevels || {});
  const onWinRef = useRef(onWin);
  const onLoseRef = useRef(onLose);
  const onCommitStoryWinRef = useRef(onCommitStoryWin);
  const onVictoryNavigateRef = useRef(onVictoryNavigate);
  const victoryCommittedRef = useRef(false);
  useEffect(() => {
    onWinRef.current = onWin;
    onLoseRef.current = onLose;
    onCommitStoryWinRef.current = onCommitStoryWin;
    onVictoryNavigateRef.current = onVictoryNavigate;
  }, [onWin, onLose, onCommitStoryWin, onVictoryNavigate]);
  useEffect(() => {
    heroLevelsRef.current = heroLevels || {};
  }, [heroLevels]);
  const isEndless = gameMode === "endless" || gameMode === "daily";

  const lanesCount = useMemo(() => {
    if (isEndless) return 4;
    if (mission.id <= 3) return 1;
    if (mission.id <= 6) return 2;
    if (mission.id <= 10) return 3;
    return 4;
  }, [mission.id, isEndless]);

  const colsCount = 10;

  const effectiveUnlockStage = testMode ? 99 : isEndless ? Math.max(1, playerBestWave) : mission.id;

  const newlyUnlockedType = useMemo(() => {
    if (isEndless) return null;
    return (
      (Object.keys(DEFENDER_CATALOG) as DefenderType[]).find(
        (k) => DEFENDER_CATALOG[k].unlockMission === mission.id
      ) || null
    );
  }, [mission.id, isEndless]);

  const isTutorialStage = !isEndless && mission.id === 0;
  const stageAllowedTypes = useMemo(() => {
    if (isTutorialStage) {
      return ["torch", "salawat", "shield"] as DefenderType[];
    }
    const allKeys = Object.keys(DEFENDER_CATALOG) as DefenderType[];
    const allowed = allKeys.filter(
      (k) => DEFENDER_CATALOG[k].unlockMission <= effectiveUnlockStage
    );
    return allowed.length > 0 ? allowed : (["torch"] as DefenderType[]);
  }, [isTutorialStage, effectiveUnlockStage]);

  const defaultDeck = useMemo(() => {
    if (isTutorialStage) {
      return ["torch", "salawat", "shield"] as DefenderType[];
    }
    if (selectedDeck && selectedDeck.length > 0) {
      const validFromDeck = selectedDeck.filter((k) => stageAllowedTypes.includes(k));
      if (!isEndless && newlyUnlockedType && !validFromDeck.includes(newlyUnlockedType)) {
        const merged = [...validFromDeck, newlyUnlockedType];
        return merged.slice(-4);
      }
      if (validFromDeck.length > 0) {
        return validFromDeck.slice(0, 4);
      }
    }
    return stageAllowedTypes.slice(-4);
  }, [isTutorialStage, stageAllowedTypes, isEndless, selectedDeck, newlyUnlockedType]);

  const [localDeck, setLocalDeck] = useState<DefenderType[] | null>(null);
  const unlockedTypes = useMemo(() => {
    if (isTutorialStage) {
      return ["torch", "salawat", "shield"] as DefenderType[];
    }
    if (localDeck && localDeck.length > 0) {
      return localDeck.slice(0, 4);
    }
    return defaultDeck;
  }, [isTutorialStage, localDeck, defaultDeck]);

  const [showPreBattleDeck, setShowPreBattleDeck] = useState<boolean>(!isTutorialStage);
  const [deckPreviewHero, setDeckPreviewHero] = useState<DefenderType | null>(newlyUnlockedType);
  const [showTutorialStage0, setShowTutorialStage0] = useState<boolean>(false);
  const [tutStep, setTutStep] = useState<TutorialStepId>(isTutorialStage ? "intro" : "finish_fight");
  const tutStepRef = useRef<TutorialStepId>(isTutorialStage ? "intro" : "finish_fight");
  const tawassulBtnRef = useRef<HTMLButtonElement | null>(null);
  const ultimateBtnRef = useRef<HTMLButtonElement | null>(null);
  const advanceTutStep = useCallback((next: TutorialStepId) => {
    tutStepRef.current = next;
    setTutStep(next);
  }, []);
  const [tutSlideIdx, setTutSlideIdx] = useState<number>(0);
  const [victoryReport, setVictoryReport] = useState<{
    tentHp: number;
    defeated: number;
    energyLeft: number;
    baseScore: number;
    bonusScore: number;
    totalScore: number;
    gemsBonus: number;
    stars: 1 | 2 | 3;
    nextMissionId: number | null;
    nextDefenderKey: DefenderType | null;
    isTutorialReplay: boolean;
  } | null>(null);


  const startingSun = isTutorialStage ? 15 : 0;

  const [showStoryIntro, setShowStoryIntro] = useState<boolean>(false);
  const [coachStep, setCoachStep] = useState<number>(!isTutorialStage && isFirstTime ? 1 : 0);
  const [sageMinimized, setSageMinimized] = useState<boolean>(false);
  const [sageAlert, setSageAlert] = useState<SageAlertItem | null>(null);
  const [battleHelpOpen, setBattleHelpOpen] = useState<boolean>(false);
  const [battleHelpTopicId, setBattleHelpTopicId] = useState<string | null>(null);
  const stage1CoachCompletedRef = useRef<boolean>(false);
  useEffect(() => {
    if (isEndless || mission.id !== 1) return;
    try {
      if (
        window.localStorage.getItem(BATTLE_COACH_DONE_KEY) !== "1" &&
        window.localStorage.getItem(TUTORIAL_STAGE_DONE_KEY) !== "1"
      ) {
        setCoachStep((prev) => (prev > 0 ? prev : 1));
      }
    } catch {}
  }, [isEndless, mission.id]);
  const sageQueueRef = useRef<SageAlertItem[]>([]);

  const enqueueOneTimeSageAlert = useCallback(
    (
      alertKey: string,
      badge: string,
      text: string,
      forceShow = false,
      target?: { kind: "defender" | "enemy"; id: string }
    ): boolean => {
      if (!forceShow) {
        try {
          const raw = window.localStorage.getItem("noora_safiran_seen_alerts_v2") || "[]";
          const seen: string[] = JSON.parse(raw);
          if (seen.includes(alertKey)) return false;
          window.localStorage.setItem(
            "noora_safiran_seen_alerts_v2",
            JSON.stringify([...seen, alertKey])
          );
        } catch {}
      }

      const item: SageAlertItem = {
        key: alertKey,
        badge,
        message: text,
        targetKind: target?.kind,
        targetId: target?.id,
      };
      setSageMinimized(false);
      setSageAlert((current) => {
        if (!current) {
          simRef.current.paused = true;
          return item;
        }
        if (current.key !== alertKey && !sageQueueRef.current.some((q) => q.key === alertKey)) {
          sageQueueRef.current.push(item);
        }
        return current;
      });
      return true;
    },
    []
  );

  const dismissCurrentSageAlert = useCallback(() => {
    safiranAudio.unlock();
    if (!safiranMusic.isPlaying()) safiranMusic.unlockAndStart();
    const nextItem = sageQueueRef.current.shift() || null;
    setSageAlert(nextItem);
    if (nextItem) {
      setSageMinimized(false);
      simRef.current.paused = true;
    } else {
      simRef.current.paused = false;
    }
  }, []);

  const [gameSpeed, setGameSpeed] = useState<1 | 2>(1);
  const gameSpeedRef = useRef<1 | 2>(1);
  const isSageBlocking = Boolean((coachStep > 0 || sageAlert || battleHelpOpen) && !sageMinimized);

  const seenEnemyKindsRef = useRef<Record<string, boolean>>({});
  const pendingEnemyKindsRef = useRef<EnemyKind[]>([]);
  const [energy, setEnergy] = useState(startingSun);
  const [currentWave, setCurrentWave] = useState(1);
  const [gemsEarned, setGemsEarned] = useState(0);
  const [pauseModalMode, setPauseModalMode] = useState<"pause" | "exit" | null>(null);
  const meleeTimersRef = useRef({} as Record<number, number | undefined>);
  const meleeLungeRef = useRef({} as Record<number, number | undefined>);
  const hasActiveModalRef = useRef<boolean>(false);
  useEffect(() => {
    hasActiveModalRef.current = Boolean(
      isSageBlocking ||
        showStoryIntro ||
        pauseModalMode !== null ||
        showPreBattleDeck ||
        showTutorialStage0 ||
        (isTutorialStage && tutStep === "intro") ||
        victoryReport !== null
    );
    simRef.current.paused = hasActiveModalRef.current;
  }, [
    isSageBlocking,
    showStoryIntro,
    pauseModalMode,
    showPreBattleDeck,
    showTutorialStage0,
    isTutorialStage,
    tutStep,
    victoryReport,
  ]);
  useBackHandler(
    pauseModalMode === null && !victoryReport,
    () => {
      hasActiveModalRef.current = true;
      simRef.current.paused = true;
      setPauseModalMode("exit");
    },
    40
  );
  useBackHandler(
    pauseModalMode !== null,
    () => {
      setPauseModalMode(null);
    },
    50
  );
  const modifiersRef = useRef<RunModifiers>({ ...(cityModifiers || DEFAULT_RUN_MODIFIERS) });
  const [tentHp, setTentHp] = useState(100);
  const [battleProgress, setBattleProgress] = useState({
    prepLeft: 4,
    spawned: 0,
    defeated: 0,
    total: isEndless ? 9 : mission.wavesCount,
    wave: 1,
  });
  const [score, setScore] = useState(initialScore);
  const [selectedCard, setSelectedCard] = useState<DefenderType>(
    newlyUnlockedType || unlockedTypes[0] || "torch"
  );

  useEffect(() => {
    if (newlyUnlockedType) {
      setSelectedCard(newlyUnlockedType);
    } else if (unlockedTypes.length > 0 && !unlockedTypes.includes(selectedCard)) {
      setSelectedCard(unlockedTypes[unlockedTypes.length - 1]);
    }
  }, [newlyUnlockedType, unlockedTypes, selectedCard]);

  // معرفی نیروی دفاعی جدید و اولین نیروی هجومی توسط بابا دانا (بدون تداخل با آموزش مرحله ۱)
  useEffect(() => {
    if (isTutorialStage || showPreBattleDeck || showTutorialStage0) return;
    if (!isEndless && newlyUnlockedType) {
      const skipStage1TorchBecauseCoach = newlyUnlockedType === "torch" && (coachStep > 0 || stage1CoachCompletedRef.current);
      if (!skipStage1TorchBecauseCoach) {
        enqueueOneTimeSageAlert(
          `def_${newlyUnlockedType}`,
          "بابا دانا • نیروی دفاعی جدید",
          DEFENDER_UNLOCK_GUIDES[newlyUnlockedType],
          false,
          { kind: "defender", id: newlyUnlockedType }
        );
      }
    }

    if (coachStep === 0 && !seenEnemyKindsRef.current["ghofl"]) {
      seenEnemyKindsRef.current["ghofl"] = true;
      enqueueOneTimeSageAlert(
        "enemy_ghofl",
        "بابا دانا • دشمن جدید!",
        ENEMY_UNLOCK_GUIDES.ghofl,
        false,
        { kind: "enemy", id: "ghofl" }
      );
    }
  }, [isEndless, isTutorialStage, showPreBattleDeck, showTutorialStage0, newlyUnlockedType, coachStep, enqueueOneTimeSageAlert]);
  const [draggingCard, setDraggingCard] = useState<DefenderType | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const draggingCardRef = useRef<DefenderType | null>(null);
  const [recycleMode, setRecycleMode] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 800, h: 400 });
  const isPortraitMobileRef = useRef(false);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [ultimateCharge, setUltimateCharge] = useState(20);
  const [dangerAlert, setDangerAlert] = useState(false);
  const [waveBanner, setWaveBanner] = useState<{
    title: string;
    subtitle: string;
    tone: "wave" | "boss";
  } | null>(null);
  const waveBannerTimerRef = useRef<number | null>(null);
  const [upgradeHint, setUpgradeHint] = useState<{
    text: string;
    tone: "lack" | "max" | "done";
  } | null>(null);
  const upgradeHintTimerRef = useRef<number | null>(null);
  const showUpgradeHint = useCallback((text: string, tone: "lack" | "max" | "done", durationMs = 1500) => {
    setUpgradeHint({ text, tone });
    if (upgradeHintTimerRef.current) {
      window.clearTimeout(upgradeHintTimerRef.current);
    }
    upgradeHintTimerRef.current = window.setTimeout(() => {
      setUpgradeHint(null);
    }, durationMs);
  }, []);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const defenderCardRefs = useRef<Partial<Record<DefenderType, HTMLDivElement | null>>>({});
  const [sageTargetPoint, setSageTargetPoint] = useState<SageTargetPoint | null>(null);

  const projectWorldToStage = useCallback(
    (wx: number, wy: number, wz: number): { x: number; y: number } | null => {
      const container = mountRef.current;
      const ctx3d = threeContextRef.current;
      if (!container || !ctx3d) return null;
      const stageW = container.clientWidth;
      const stageH = container.clientHeight;
      if (!stageW || !stageH) return null;

      const v = new THREE.Vector3(wx, wy, wz);
      v.project(ctx3d.camera);
      return {
        x: ((v.x + 1) * 0.5) * stageW,
        y: ((1 - v.y) * 0.5) * stageH,
      };
    },
    []
  );

  useEffect(() => {
    if (sageMinimized || (!sageAlert && coachStep <= 0)) {
      setSageTargetPoint(null);
      return;
    }

    const resolveTarget = () => {
      // ۱. اشاره به کارت نیروی دفاعی در نوار پایین
      const targetDefenderKey: DefenderType | null =
        sageAlert?.targetKind === "defender" && sageAlert.targetId
          ? (sageAlert.targetId as DefenderType)
          : !sageAlert && coachStep === 2
          ? "torch"
          : null;

      if (targetDefenderKey) {
        const cardEl = defenderCardRefs.current[targetDefenderKey];
        if (cardEl) {
          const rect = cardEl.getBoundingClientRect();
          const pt = mapClientToStage(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2
          );
          setSageTargetPoint({
            x: pt.x,
            y: pt.y,
            radius: 36,
            label: DEFENDER_CATALOG[targetDefenderKey]?.name,
          });
          return;
        }
      }

      // ۲. اشاره به نیروی هجومی مورد نظر در میدان نبرد
      if (sageAlert?.targetKind === "enemy" && sageAlert.targetId) {
        const targetKind = sageAlert.targetId as EnemyKind;
        const enemy =
          simRef.current.enemies.find((e) => e.kind === targetKind && e.hp > 0) ||
          simRef.current.enemies.find((e) => e.hp > 0);
        if (enemy) {
          const pt = projectWorldToStage(
            pctToWorldX(enemy.x),
            0.52,
            laneToWorldZ(enemy.lane)
          );
          if (pt) {
            setSageTargetPoint({
              x: pt.x,
              y: pt.y,
              radius: enemy.kind === "boss" || enemy.kind === "naomidi" ? 44 : 36,
              label: enemy.name,
            });
            return;
          }
        }
      }

      // ۳. راهنمای مرحله اول: اشاره به گوی نور یا برج کاشته‌شده
      if (!sageAlert && coachStep === 1 && simRef.current.orbs.length > 0) {
        const orb = simRef.current.orbs[0];
        const pt = projectWorldToStage(
          orb.mesh.position.x,
          orb.mesh.position.y,
          orb.mesh.position.z
        );
        if (pt) {
          setSageTargetPoint({ x: pt.x, y: pt.y, radius: 30, label: "نور انرژی ✨" });
          return;
        }
      }

      if (!sageAlert && coachStep === 3 && simRef.current.defenders.length > 0) {
        const def = simRef.current.defenders[0];
        const pt = projectWorldToStage(
          colToWorldX(def.col),
          0.45,
          laneToWorldZ(def.lane)
        );
        if (pt) {
          setSageTargetPoint({
            x: pt.x,
            y: pt.y,
            radius: 36,
            label: DEFENDER_CATALOG[def.type]?.name,
          });
          return;
        }
      }

      setSageTargetPoint(null);
    };

    const raf = window.requestAnimationFrame(resolveTarget);
    const timer = window.setTimeout(resolveTarget, 120);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [sageAlert, coachStep, sageMinimized, viewportSize, isPortraitMobile, projectWorldToStage]);

  const threeContextRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    raycaster: THREE.Raycaster;
    tileMeshes: THREE.Mesh[];
    hoverTile: { lane: number; col: number } | null;
  } | null>(null);
  const nextEntityId = useRef(2);
  const detachEnemyArmRef = useRef<((en: EnemyUnit) => void) | null>(null);

  // تبدیل مختصات دنیای سه‌بعدی: X از -5.0 تا +5.0 (۱۰ ستون)، Z از -(lanes-1)/2 تا +(lanes-1)/2
  const laneToWorldZ = (lane: number) => lane - (lanesCount - 1) * 0.5;
  const colToWorldX = (col: number) => col - colsCount * 0.5 + 0.5;
  const pctToWorldX = (pct: number) => (pct / 100) * colsCount - colsCount * 0.5;

  const getTutTargetRect = useCallback(
    (step: TutorialStepId): { left: number; top: number; width: number; height: number; label?: string; shape?: "circle" | "rect" } | null => {
      const mapEl = (el: HTMLElement | null | undefined, label: string) => {
        if (!el) return null;
        const rc = el.getBoundingClientRect();
        if (rc.width <= 0 || rc.height <= 0) return null;
        const p1 = mapClientToStage(rc.left, rc.top);
        const p2 = mapClientToStage(rc.right, rc.bottom);
        const left = Math.min(p1.x, p2.x);
        const top = Math.min(p1.y, p2.y);
        return {
          left,
          top,
          width: Math.abs(p2.x - p1.x),
          height: Math.abs(p2.y - p1.y),
          label,
          shape: "rect" as const,
        };
      };
      const mapTile = (lane: number, col: number, label: string) => {
        const cx = colToWorldX(col);
        const cz = laneToWorldZ(lane);
        const c1 = projectWorldToStage(cx - 0.48, 0.08, cz - 0.48);
        const c2 = projectWorldToStage(cx + 0.48, 0.08, cz - 0.48);
        const c3 = projectWorldToStage(cx - 0.48, 0.08, cz + 0.48);
        const c4 = projectWorldToStage(cx + 0.48, 0.08, cz + 0.48);
        const pts = [c1, c2, c3, c4].filter((p): p is { x: number; y: number } => Boolean(p));
        if (pts.length < 2) return null;
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        const left = Math.min(...xs);
        const top = Math.min(...ys);
        return {
          left,
          top,
          width: Math.max(56, Math.max(...xs) - left),
          height: Math.max(46, Math.max(...ys) - top),
          label,
          shape: "rect" as const,
        };
      };

      if (step === "collect_orb") {
        const orb = simRef.current.orbs.find((o) => !o.collected);
        if (!orb) return null;
        const pt = projectWorldToStage(orb.mesh.position.x, orb.mesh.position.y, orb.mesh.position.z);
        if (!pt) return null;
        const sz = 92;
        return { left: pt.x - sz / 2, top: pt.y - sz / 2, width: sz, height: sz, label: "بزن روی نور زرد ✨", shape: "circle" };
      }
      if (step === "pick_torch") return mapEl(defenderCardRefs.current.torch, "کارت یاد خدا");
      if (step === "place_torch") return mapTile(0, 4, "بکارش اینجا");
      if (step === "pick_salawat") return mapEl(defenderCardRefs.current.salawat, "کارت گل صلوات");
      if (step === "place_salawat") return mapTile(0, 5, "پشت یاد خدا");
      if (step === "pick_shield") return mapEl(defenderCardRefs.current.shield, "کارت سپر صبر");
      if (step === "place_shield") return mapTile(0, 3, "جلوی یاد خدا");
      if (step === "upgrade_torch") {
        const def = simRef.current.defenders.find((d) => d.type === "torch");
        if (!def) return null;
        const pt = projectWorldToStage(colToWorldX(def.col), 0.42, laneToWorldZ(def.lane));
        if (!pt) return null;
        return { left: pt.x - 42, top: pt.y - 50, width: 84, height: 96, label: "ارتقا به ★۲", shape: "circle" };
      }
      if (step === "tawassul") return mapEl(tawassulBtnRef.current, "🕌 توسل!");
      if (step === "earthquake") return mapEl(ultimateBtnRef.current, "☄️ لرزه و سنگ!");
      return null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // محاسبه نقطه ورود دشمن دقیقاً بیرون از لبه چپ دید دوربین (سازگار با دسکتاپ و موبایل عریض)
  const getLeftOffscreenSpawnPct = (
    cam: THREE.PerspectiveCamera,
    lane: number,
    offsetX: number
  ) => {
    const zPlane = laneToWorldZ(lane);
    const laneCenterNdc = new THREE.Vector3(0, 0.05, zPlane).project(cam);
    const ndcY = Math.max(-0.95, Math.min(0.95, laneCenterNdc.y));
    const camPos = cam.position;
    const leftDir = new THREE.Vector3(-1, ndcY, 0.5).unproject(cam).sub(camPos).normalize();
    let edgeWorldX = -6.2;
    if (Math.abs(leftDir.y) > 0.001) {
      const t = (0.05 - camPos.y) / leftDir.y;
      if (t > 0) {
        edgeWorldX = camPos.x + leftDir.x * t;
      }
    }
    // حداقل پشت ۲ کاشی ورودی (-6.45) و ۱.۱۵ واحد بیرون از لبه چپ صفحه
    const safeWorldX = Math.max(-12.5, Math.min(-7.55, edgeWorldX - 1.15));
    const safePct = ((safeWorldX + colsCount * 0.5) / colsCount) * 100;
    return safePct - offsetX;
  };

  const mapClientToStage = (clientX: number, clientY: number) => {
    if (!isPortraitMobileRef.current || typeof window === "undefined") {
      return { x: clientX, y: clientY };
    }
    return {
      x: clientY,
      y: window.innerWidth - clientX,
    };
  };

  const simRef = useRef({
    running: true,
    paused: false,
    time: 0,
    screenShake: 0,
    energy: startingSun,
    currentWave: 1,
    waveSpawned: 0,
    gemsEarned: 0,
    tentHp: 100,
    score: initialScore,
    defenders: [] as DefenderUnit[],
    tawbahArrows: Array.from({ length: lanesCount }, (_, idx) => ({
      lane: idx,
      status: "ready" as const,
      x: 105,
    })) as TawbahArrowState[],
    enemies: [] as EnemyUnit[],
    projectiles: [] as Projectile3D[],
    particles: [] as Particle3D[],
    severedArms: [] as SeveredArm3D[],
    shockwaves: [] as Shockwave3D[],
    orbs: [] as NoorOrb3D[],
    prepTimer: 9.0,
    spawnedCount: 0,
    defeatedCount: 0,
    spawnTimer: 0,
    orbTimer: 0.15,
    passiveEnergyTimer: 0,
    taqwaTickTimer: 0,
    ultimateCharge: 20,
    uiSyncTimer: 0,
  });

  useEffect(() => {
    const checkOrientation = () => {
      if (typeof window === "undefined") return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const portrait = vw < 820 && vh > vw;
      isPortraitMobileRef.current = portrait;
      setIsPortraitMobile(portrait);
      setViewportSize({ w: vw, h: vh });
    };
    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    return () => window.removeEventListener("resize", checkOrientation);
  }, []);
  const sharedShockwaveGeoRef = useRef<THREE.RingGeometry | null>(null);
  const sharedParticleGeoRef = useRef<THREE.SphereGeometry | null>(null);
  const shockwaveMatCacheRef = useRef<{ [color: number]: THREE.MeshBasicMaterial }>({});
  const particleMatCacheRef = useRef<{ [color: number]: THREE.MeshBasicMaterial }>({});
  const damageTexCacheRef = useRef<{ [key: string]: THREE.CanvasTexture }>({});
  const damageSpriteMatCacheRef = useRef<{ [key: string]: THREE.SpriteMaterial }>({});
  const damageTexKeysRef = useRef<string[]>([]);
  const damagePopupsRef = useRef<{ sprite: THREE.Sprite; vy: number; life: number; maxLife: number }[]>([]);
  const shockBoltTexRef = useRef<THREE.CanvasTexture | null>(null);
  const shockAuraTexRef = useRef<THREE.CanvasTexture | null>(null);
  const shockSpriteCyanMatRef = useRef<THREE.SpriteMaterial | null>(null);
  const shockAuraSoftMatRef = useRef<THREE.SpriteMaterial | null>(null);
  const skyMeteorsRef = useRef<
    Array<{
      mesh: THREE.Mesh;
      targetEnemyId: number | null;
      targetLane: number;
      targetX: number;
      y: number;
      vy: number;
      delay: number;
      rotSpeedX: number;
      rotSpeedZ: number;
    }>
  >([]);
  const skyMeteorGeoRef = useRef<THREE.DodecahedronGeometry | null>(null);
  const skyMeteorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const skyMeteorSoundAtRef = useRef<number>(0);

  const lightDisperseRef = useRef<
    Array<{
      sprite: THREE.Sprite;
      kind: "glow" | "rays" | "ring" | "mote";
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
      startScale: number;
      endScale: number;
      baseOpacity: number;
      rotSpeed: number;
      twinklePhase: number;
    }>
  >([]);
  const lightDisperseTexRef = useRef<{
    glow: THREE.CanvasTexture;
    rays: THREE.CanvasTexture;
    ring: THREE.CanvasTexture;
  } | null>(null);

  const getLightDisperseTextures = () => {
    if (lightDisperseTexRef.current) return lightDisperseTexRef.current;

    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gCtx = glowCanvas.getContext("2d");
    if (!gCtx) return null;
    const gGrad = gCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
    gGrad.addColorStop(0, "rgba(255, 255, 245, 1)");
    gGrad.addColorStop(0.22, "rgba(254, 240, 138, 0.85)");
    gGrad.addColorStop(0.55, "rgba(251, 191, 36, 0.28)");
    gGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 128, 128);

    const rayCanvas = document.createElement("canvas");
    rayCanvas.width = 256;
    rayCanvas.height = 256;
    const rCtx = rayCanvas.getContext("2d");
    if (!rCtx) return null;
    const cx = 128;
    const cy = 128;
    const rCenter = rCtx.createRadialGradient(cx, cy, 2, cx, cy, 56);
    rCenter.addColorStop(0, "rgba(255, 255, 245, 0.95)");
    rCenter.addColorStop(0.5, "rgba(254, 240, 138, 0.42)");
    rCenter.addColorStop(1, "rgba(251, 191, 36, 0)");
    rCtx.fillStyle = rCenter;
    rCtx.beginPath();
    rCtx.arc(cx, cy, 56, 0, Math.PI * 2);
    rCtx.fill();

    const rayCount = 8;
    for (let i = 0; i < rayCount; i++) {
      const angle = (Math.PI * 2 * i) / rayCount;
      const isLong = i % 2 === 0;
      const len = isLong ? 124 : 92;
      const halfW = isLong ? 13 : 9;
      rCtx.save();
      rCtx.translate(cx, cy);
      rCtx.rotate(angle);
      const rayGrad = rCtx.createLinearGradient(0, 0, len, 0);
      rayGrad.addColorStop(0, "rgba(255, 255, 240, 0.92)");
      rayGrad.addColorStop(0.32, "rgba(254, 240, 138, 0.55)");
      rayGrad.addColorStop(0.76, "rgba(251, 191, 36, 0.16)");
      rayGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
      rCtx.fillStyle = rayGrad;
      rCtx.beginPath();
      rCtx.moveTo(0, -halfW * 0.35);
      rCtx.lineTo(len, -halfW * 0.08);
      rCtx.lineTo(len, halfW * 0.08);
      rCtx.lineTo(0, halfW * 0.35);
      rCtx.closePath();
      rCtx.fill();
      rCtx.globalAlpha = 0.42;
      rCtx.beginPath();
      rCtx.moveTo(0, -halfW * 0.85);
      rCtx.lineTo(len * 0.9, 0);
      rCtx.lineTo(0, halfW * 0.85);
      rCtx.closePath();
      rCtx.fill();
      rCtx.restore();
    }

    const ringCanvas = document.createElement("canvas");
    ringCanvas.width = 256;
    ringCanvas.height = 256;
    const ringCtx = ringCanvas.getContext("2d");
    if (!ringCtx) return null;
    const ringGrad = ringCtx.createRadialGradient(128, 128, 0, 128, 128, 126);
    ringGrad.addColorStop(0, "rgba(255, 251, 235, 0)");
    ringGrad.addColorStop(0.54, "rgba(254, 240, 138, 0)");
    ringGrad.addColorStop(0.7, "rgba(255, 248, 215, 0.52)");
    ringGrad.addColorStop(0.8, "rgba(253, 224, 71, 0.88)");
    ringGrad.addColorStop(0.88, "rgba(251, 191, 36, 0.2)");
    ringGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
    ringCtx.fillStyle = ringGrad;
    ringCtx.fillRect(0, 0, 256, 256);

    const makeTex = (canvas: HTMLCanvasElement) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      return tex;
    };

    const pack = {
      glow: makeTex(glowCanvas),
      rays: makeTex(rayCanvas),
      ring: makeTex(ringCanvas),
    };
    lightDisperseTexRef.current = pack;
    return pack;
  };

  const prepareOrbFadeMaterials = (rootObj: THREE.Object3D) => {
    rootObj.traverse((child) => {
      const anyObj = child as THREE.Object3D & {
        isMesh?: boolean;
        isSprite?: boolean;
        material?: THREE.Material | THREE.Material[];
      };
      if ((anyObj.isMesh || anyObj.isSprite) && anyObj.material && !Array.isArray(anyObj.material)) {
        if (anyObj.material.userData?._orbFadeClone) return;
        const origOpacity = anyObj.material.opacity;
        const cloned = anyObj.material.clone();
        cloned.transparent = true;
        cloned.depthWrite = false;
        cloned.userData = {
          ...cloned.userData,
          _orbFadeClone: true,
          _baseOpacity: typeof origOpacity === "number" ? origOpacity : 1,
        };
        anyObj.material = cloned;
      }
    });
  };

  const spawnLightDisperseFX = (wx: number, wy: number, wz: number) => {
    const ctx3d = threeContextRef.current;
    if (!ctx3d || lightDisperseRef.current.length > 90) return;
    const tex = getLightDisperseTextures();
    if (!tex) return;

    const pushSprite = (
      kind: "glow" | "rays" | "ring" | "mote",
      map: THREE.CanvasTexture,
      color: number,
      startScale: number,
      endScale: number,
      maxLife: number,
      baseOpacity: number,
      vx = 0,
      vy = 0,
      vz = 0,
      rotSpeed = 0
    ) => {
      const mat = new THREE.SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity: baseOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      mat.rotation = Math.random() * Math.PI * 2;
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(wx, wy, wz);
      sprite.scale.set(startScale, startScale, 1);
      sprite.renderOrder = 18;
      ctx3d.scene.add(sprite);
      lightDisperseRef.current.push({
        sprite,
        kind,
        vx,
        vy,
        vz,
        life: 0,
        maxLife,
        startScale,
        endScale,
        baseOpacity,
        rotSpeed,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    };

    pushSprite("glow", tex.glow, 0xffffff, 0.32, 1.05, 0.32, 0.9);
    pushSprite("rays", tex.rays, 0xffffff, 0.28, 1.3, 0.44, 0.82, 0, 0, 0, 0.65);
    pushSprite("ring", tex.ring, 0xffffff, 0.26, 1.35, 0.46, 0.68);

    const moteColors = [0xfffbeb, 0xfef08a, 0xfde047, 0xfbbf24, 0xd9f99d];
    const moteCount = 12;
    for (let i = 0; i < moteCount; i++) {
      const theta = (Math.PI * 2 * i) / moteCount + (Math.random() - 0.5) * 0.35;
      const phi = (Math.random() - 0.35) * Math.PI * 0.72;
      const spd = 0.65 + Math.random() * 0.85;
      const vx = Math.cos(theta) * Math.cos(phi) * spd;
      const vy = Math.sin(phi) * spd + 0.24;
      const vz = Math.sin(theta) * Math.cos(phi) * spd * 0.45 + 0.16;
      const sStart = 0.1 + Math.random() * 0.07;
      const color = moteColors[Math.floor(Math.random() * moteColors.length)];
      pushSprite(
        "mote",
        tex.glow,
        color,
        sStart,
        sStart * 0.22,
        0.42 + Math.random() * 0.3,
        0.92,
        vx,
        vy,
        vz
      );
    }
  };

  const spawnSoftElectricSplashFX = (wx: number, wy: number, wz: number) => {
    const ctx3d = threeContextRef.current;
    if (!ctx3d || lightDisperseRef.current.length > 95) return;
    const tex = getLightDisperseTextures();
    if (!tex) return;

    const pushFx = (
      kind: "glow" | "ring" | "mote",
      map: THREE.CanvasTexture,
      color: number,
      startScale: number,
      endScale: number,
      maxLife: number,
      baseOpacity: number,
      vx = 0,
      vy = 0,
      vz = 0
    ) => {
      const mat = new THREE.SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity: baseOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(wx, wy, wz);
      sprite.scale.set(startScale, startScale, 1);
      sprite.renderOrder = 16;
      ctx3d.scene.add(sprite);
      lightDisperseRef.current.push({
        sprite,
        kind,
        vx,
        vy,
        vz,
        life: 0,
        maxLife,
        startScale,
        endScale,
        baseOpacity,
        rotSpeed: 0,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    };

    pushFx("glow", tex.glow, 0x7dd3fc, 0.38, 1.65, 0.32, 0.4);
    pushFx("ring", tex.ring, 0xbae6fd, 0.4, 2.05, 0.42, 0.42);

    for (let k = 0; k < 6; k++) {
      const ang = (Math.PI * 2 * k) / 6 + (Math.random() - 0.5) * 0.4;
      const spd = 0.55 + Math.random() * 0.45;
      pushFx(
        "mote",
        tex.glow,
        k % 2 === 0 ? 0xe0f2fe : 0x7dd3fc,
        0.13,
        0.04,
        0.34 + Math.random() * 0.22,
        0.58,
        Math.cos(ang) * spd,
        0.16 + Math.random() * 0.25,
        Math.sin(ang) * spd * 0.45
      );
    }
  };

  const spawnShockwaveRing = (wx: number, wy: number, wz: number, colorHex: number, maxScale = 2.4, faceCamera = false) => {
    const ctx3d = threeContextRef.current;
    if (!ctx3d || simRef.current.shockwaves.length > 18) return;
    if (!sharedShockwaveGeoRef.current) {
      sharedShockwaveGeoRef.current = new THREE.RingGeometry(0.12, 0.24, 18);
    }
    const swCache = shockwaveMatCacheRef.current;
    let swMat = swCache[colorHex];
    if (!swMat) {
      swMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      swCache[colorHex] = swMat;
    }
    const ring = new THREE.Mesh(sharedShockwaveGeoRef.current, swMat);
    ring.position.set(wx, wy, wz);
    if (faceCamera) {
      ring.lookAt(ctx3d.camera.position);
    } else {
      ring.rotation.y = Math.PI / 2;
    }
    ring.userData = { maxScale };
    ctx3d.scene.add(ring);
    simRef.current.shockwaves.push({
      life: 0,
      maxLife: 0.32,
      mesh: ring,
    });
  };

  const getDamagePopupTexture = (amount: number, isCrit: boolean): THREE.CanvasTexture | null => {
    const rounded = Math.round(amount);
    const key = `${rounded}:${isCrit ? 1 : 0}`;
    const cache = damageTexCacheRef.current;
    const cached = cache[key];
    if (cached) return cached;

    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 64;
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return null;

    const label = `-${PERSIAN_DIGITS(rounded)}${isCrit ? "!" : ""}`;
    ctx2d.font = isCrit ? "900 32px Tahoma, Arial, sans-serif" : "900 26px Tahoma, Arial, sans-serif";
    ctx2d.textAlign = "center";
    ctx2d.textBaseline = "middle";
    ctx2d.lineWidth = 5;
    ctx2d.strokeStyle = "rgba(15, 23, 42, 0.92)";
    ctx2d.strokeText(label, 80, 32);
    ctx2d.fillStyle = isCrit ? "#fde047" : "#ffffff";
    ctx2d.fillText(label, 80, 32);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;

    const keys = damageTexKeysRef.current;
    if (keys.length >= 120) {
      const oldestKey = keys.shift();
      if (oldestKey && cache[oldestKey]) {
        cache[oldestKey].dispose();
        delete cache[oldestKey];
      }
    }
    cache[key] = tex;
    keys.push(key);
    return tex;
  };

  const spawnDamagePopup = (wx: number, wy: number, wz: number, amount: number, isCrit = false) => {
    if (amount <= 0 || damagePopupsRef.current.length > 24) return;
    const activeScene = threeContextRef.current?.scene;
    if (!activeScene) return;

    const tex = getDamagePopupTexture(amount, isCrit);
    if (!tex) return;

    const matKey = `${Math.round(amount)}:${isCrit ? 1 : 0}`;
    const spCache = damageSpriteMatCacheRef.current;
    let mat = spCache[matKey];
    if (!mat) {
      mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      spCache[matKey] = mat;
    }
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(wx + (Math.random() - 0.5) * 0.2, wy, wz);
    const scale = isCrit ? 1.1 : 0.86;
    sprite.scale.set(scale, scale * 0.4, 1);
    activeScene.add(sprite);
    damagePopupsRef.current.push({ sprite, vy: isCrit ? 1.4 : 1.1, life: 0, maxLife: 0.6 });
  };


  const spawnEnergyGainPopup = (wx: number, wy: number, wz: number, amount: number) => {
    if (amount <= 0 || damagePopupsRef.current.length > 24) return;
    const activeScene = threeContextRef.current?.scene;
    if (!activeScene) return;

    const rounded = Math.round(amount);
    const key = `gain:${rounded}`;
    const cache = damageTexCacheRef.current;
    let tex = cache[key];
    if (!tex) {
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 64;
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;

      const label = `+${PERSIAN_DIGITS(rounded)}`;
      ctx2d.font = "900 30px Tahoma, Arial, sans-serif";
      ctx2d.textAlign = "center";
      ctx2d.textBaseline = "middle";
      ctx2d.lineWidth = 5;
      ctx2d.strokeStyle = "rgba(15, 23, 42, 0.92)";
      ctx2d.strokeText(label, 80, 32);
      ctx2d.fillStyle = "#fde047";
      ctx2d.fillText(label, 80, 32);

      tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      cache[key] = tex;
      damageTexKeysRef.current.push(key);
    }

    const spCache = damageSpriteMatCacheRef.current;
    let mat = spCache[key];
    if (!mat) {
      mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      spCache[key] = mat;
    }
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(wx, wy, wz);
    sprite.scale.set(0.95, 0.38, 1);
    activeScene.add(sprite);
    damagePopupsRef.current.push({ sprite, vy: 1.15, life: 0, maxLife: 0.55 });
  };

  const spawn3DBurst = (wx: number, wy: number, wz: number, colorHex: number, count = 8) => {
    const ctx3d = threeContextRef.current;
    if (!ctx3d || simRef.current.particles.length > 48) return;
    if (!sharedParticleGeoRef.current) {
      sharedParticleGeoRef.current = new THREE.SphereGeometry(0.065, 5, 5);
    }
    const matCache = particleMatCacheRef.current;
    let matP = matCache[colorHex];
    if (!matP) {
      matP = new THREE.MeshBasicMaterial({ color: colorHex });
      matCache[colorHex] = matP;
    }
    const safeCount = Math.min(8, count);
    for (let i = 0; i < safeCount; i++) {
      const m = new THREE.Mesh(sharedParticleGeoRef.current, matP);
      m.position.set(wx, wy, wz);
      ctx3d.scene.add(m);
      const ang = (Math.PI * 2 * i) / safeCount + Math.random() * 0.5;
      const spd = 1.2 + Math.random() * 2.0;
      simRef.current.particles.push({
        vx: Math.cos(ang) * spd,
        vy: 2.1 + Math.random() * 2.4,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.2,
        mesh: m,
      });
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc);
    scene.fog = new THREE.FogExp2(0xbae6fd, 0.008);

    const w0 = Math.max(300, container.clientWidth);
    const h0 = Math.max(180, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(43, w0 / h0, 0.1, 90);
    camera.position.set(0.15, 3.85, 6.45);
    camera.lookAt(0.15, 0.95, -0.65);

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      stencil: false,
    });
    renderer.setPixelRatio(Math.min(2.25, Math.max(1.5, dpr)));
    renderer.setSize(w0, h0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.querySelectorAll("canvas").forEach((c) => c.remove());
    container.appendChild(renderer.domElement);

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // نورپردازی طبیعی روز بدون زنندگی و سفیدی اضافی در سمت راست
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x4ade80, 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(-4, 11, 7);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 30;
    const d = 7.5;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    // آسمان شاد گرادیانی (فیروزه‌ای به ارغوانی و طلایی افق) هماهنگ با کل بازی
    const skyCanvas = document.createElement("canvas");
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sCtx = skyCanvas.getContext("2d")!;
    const sGrad = sCtx.createLinearGradient(0, 0, 0, 256);
    sGrad.addColorStop(0, "#38bdf8");
    sGrad.addColorStop(0.45, "#7dd3fc");
    sGrad.addColorStop(0.76, "#e0f2fe");
    sGrad.addColorStop(1, "#fef9c3");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 32, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(48, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false })
    );
    skyDome.name = "joyfulSkyDome";
    scene.add(skyDome);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const applyQualityToObject = (rootObj: THREE.Object3D) => {
      rootObj.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          let isStd = false;
          for (const mat of mats) {
            const stdMat = mat as THREE.MeshStandardMaterial;
            if (stdMat.isMeshStandardMaterial) {
              isStd = true;
              if (stdMat.map) {
                stdMat.map.anisotropy = maxAniso;
                stdMat.map.needsUpdate = true;
              }
            }
          }
          if (isStd && mesh.name !== "joyfulSkyDome") {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        }
      });
    };

    const rimLight = new THREE.DirectionalLight(0xf472b6, 0.45);
    rimLight.position.set(5, 4, -6);
    scene.add(rimLight);

    // دشت سرسبز وسیع درّه
    const meadow = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 32),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.y = -0.25;
    meadow.receiveShadow = true;
    scene.add(meadow);

    // جویبار آبی زلال در سمت چپ مسیر تمدیدشده
    const stream = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 24),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.3 })
    );
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(-7.25, -0.22, 0);
    scene.add(stream);

    // امتداد جاده ورودی از بیرون کادر تا پشت پل (برای موبایل‌های عریض)
    const entryTrail = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.32, lanesCount + 0.06),
      new THREE.MeshStandardMaterial({ color: 0x8b6f4e, roughness: 0.9 })
    );
    entryTrail.position.set(-10.9, -0.09, 0);
    entryTrail.receiveShadow = true;
    scene.add(entryTrail);

    // پل سنگی ورودی روی جویبار متصل به ۲ کاشی اضافی
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.24, lanesCount + 0.18),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 })
    );
    bridge.position.set(-7.0, -0.035, 0);
    bridge.receiveShadow = true;
    scene.add(bridge);

    // نرده‌های کناری پل
    const railMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
    const railGeo = new THREE.BoxGeometry(2.15, 0.14, 0.08);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(-7.0, 0.14, side * (lanesCount * 0.5 + 0.07));
      rail.castShadow = true;
      rail.receiveShadow = true;
      scene.add(rail);
    }

        const tileMeshes: THREE.Mesh[] = [];
    const tileGeo = new THREE.BoxGeometry(0.95, 0.14, 0.95);
    for (let lane = 0; lane < lanesCount; lane++) {
      for (let col = 0; col < colsCount; col++) {
        const isEven = (lane + col) % 2 === 0;
        const tileMat = new THREE.MeshStandardMaterial({
          color: isEven ? 0x22c55e : 0x4ade80,
          roughness: 0.42,
          metalness: 0.05,
        });
        const tile = new THREE.Mesh(tileGeo, tileMat);
        tile.position.set(colToWorldX(col), 0.02, laneToWorldZ(lane));
        tile.receiveShadow = true;
        tile.userData = { lane, col, baseColor: isEven ? 0x22c55e : 0x4ade80 };
        scene.add(tile);
        tileMeshes.push(tile);
      }
    }

    // ۲ کاشی ورودی اضافی در سمت چپ هر مسیر (غیرقابل کاشت تا مختصات ۸ ستون اصلی حفظ شود)
    for (let lane = 0; lane < lanesCount; lane++) {
      for (let col = -2; col < 0; col++) {
        const isEven = (lane + Math.abs(col)) % 2 === 0;
        const approachMat = new THREE.MeshStandardMaterial({
          color: isEven ? 0x1b8a4c : 0x2fa062,
          roughness: 0.62,
          metalness: 0.03,
        });
        const approachTile = new THREE.Mesh(tileGeo, approachMat);
        approachTile.position.set(colToWorldX(col), 0.02, laneToWorldZ(lane));
        approachTile.receiveShadow = true;
        scene.add(approachTile);
      }
    }

    // خط مرزی ظریف بین ۲ کاشی ورودی و ابتدای محدوده کاشت مدافعان
    const startBorder = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.03, lanesCount),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.5,
        roughness: 0.5,
      })
    );
    startBorder.position.set(-colsCount * 0.5, 0.088, 0);
    scene.add(startBorder);
    // ارگ و بارگاه سه‌بعدی خیمه عهد در سمت راست (+X)
    const citadel = buildTentCitadel3DMesh(lanesCount);
    citadel.position.set(colsCount * 0.5 + 1.48, -0.05, 0);
    scene.add(citadel);
    const sacredEnv = buildSacredSanctuaryEnvironment3D(lanesCount);
    // حذف اشکال ساده قدیمی صحنه (درختان و کوه‌های اسباب‌بازی) و جایگزینی با معماری کریستالی
    const keepTiles = new Set<THREE.Object3D>(tileMeshes);
    for (const child of [...scene.children]) {
      if (
        child instanceof THREE.Mesh &&
        child.name !== "joyfulSkyDome" &&
        !keepTiles.has(child)
      ) {
        scene.remove(child);
      }
    }
    scene.add(sacredEnv);
    applyQualityToObject(sacredEnv);
    applyQualityToObject(citadel);

    // قرار دادن تیرهای توبه سه‌بعدی در انتهای هر لاین
    const s = simRef.current;
    for (const arrow of s.tawbahArrows) {
      const aMesh = buildTawbahArrow3DMesh();
      aMesh.position.set(colsCount * 0.5 + 0.46, 0.26, laneToWorldZ(arrow.lane));
      scene.add(aMesh);
      arrow.mesh = aMesh;
    }

    // ساخت مش سه‌بعدی و تابلوی اسم و جان برای دشمن اولیه
    for (const en of s.enemies) {
      const eMesh = buildEnemy3DMesh(en.kind);
      const hud = createUnitHudSprite(en.name, en.hp, en.maxHp, true);
      eMesh.add(hud);
      en.hudSprite = hud;
      eMesh.position.set(pctToWorldX(en.x), 0.14, laneToWorldZ(en.lane));
      applyQualityToObject(eMesh);
      scene.add(eMesh);
      en.mesh = eMesh;
    }

    threeContextRef.current = {
      scene,
      camera,
      raycaster: new THREE.Raycaster(),
      tileMeshes,
      hoverTile: null,
    };

    let baseCameraX = 1.15;
    const syncViewportSize = () => {
      const cw = Math.max(300, container.clientWidth);
      const ch = Math.max(180, container.clientHeight);
      const aspect = cw / ch;
      camera.aspect = aspect;
      camera.fov = 43;
      if (aspect < 1.0) {
        const zoomFactor = Math.max(1.0, 0.65 / Math.max(0.45, aspect));
        const portraitScale = zoomFactor * 1.22;
        baseCameraX = 0.95;
        camera.position.set(baseCameraX, 6.25 * portraitScale, 7.15 * portraitScale);
        camera.lookAt(baseCameraX, 0.0, 0.35);
      } else {
        const distScale = aspect < 1.65 ? 1.65 / Math.max(1.1, aspect) : 1.0;
        const fitScale = Math.max(distScale, 2.08 / Math.max(1.15, aspect));
        baseCameraX = 1.15;
        camera.position.set(baseCameraX, 5.85 * fitScale, 6.95 * fitScale);
        camera.lookAt(baseCameraX, 0.05, 0.24);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    syncViewportSize();
    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => syncViewportSize())
      : null;
    resizeObserver?.observe(container);

    const detachEnemyArm = (en: EnemyUnit) => {
      if (en.armDetached || en.hp <= 0 || en.hp > en.maxHp * 0.5) return;
      en.armDetached = true;
      const armObj = en.mesh?.getObjectByName("frontArm");
      if (armObj) armObj.visible = false;

      const severed = buildSeveredArm3DMesh(en.kind);
      const wx = pctToWorldX(en.x) + 0.08;
      const wz = laneToWorldZ(en.lane) + 0.16;
      severed.position.set(wx, 0.56, wz);
      scene.add(severed);

      s.severedArms.push({
        vx: 0.45 + Math.random() * 0.45,
        vy: 2.35,
        vz: 0.82 + Math.random() * 0.35,
        rotVelX: 5.2,
        rotVelZ: 7.4,
        bounced: false,
        grounded: false,
        life: 0,
        maxLife: 4.5, // falls ~0.65s then lies on ground for ~3.85s
        mesh: severed,
      });

      safiranAudio.play("limb_detach");
      spawn3DBurst(wx, 0.52, wz, 0xfacc15, 12);
    };
    detachEnemyArmRef.current = detachEnemyArm;


    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt)) * gameSpeedRef.current;



      s.time += dt;
      if (s.screenShake > 0) s.screenShake = Math.max(0, s.screenShake - dt * 15);

      // اهتزاز پرچم خیمه عهد
      const flagObj = citadel.getObjectByName("flag");
      if (flagObj) {
        flagObj.rotation.y = Math.sin(s.time * 5) * 0.22;
      }

      // هایلایت زنده کاشی زیر نشانگر هنگام کشیدن کارت
      const hovered = threeContextRef.current?.hoverTile;
      for (const tm of tileMeshes) {
        const m = tm.material as THREE.MeshStandardMaterial;
        const isH = hovered && hovered.lane === tm.userData.lane && hovered.col === tm.userData.col;
        if (isH && draggingCardRef.current) {
          const occupied = s.defenders.some((d) => d.lane === hovered.lane && d.col === hovered.col);
          m.color.setHex(occupied ? 0xfb7185 : 0xfde047);
        } else if (isH) {
          m.color.setHex(0xbef264);
        } else {
          m.color.setHex(tm.userData.baseColor);
        }
      }

      // ================= به‌روزرسانی منطق نبرد سه‌بعدی =================
      if (s.paused && !hasActiveModalRef.current) {
        s.paused = false;
      }
      if (!hasActiveModalRef.current && s.paused) {
        s.paused = false;
      }
      if (!hasActiveModalRef.current && s.paused) {
        s.paused = false;
      }
      if (s.running && !s.paused) {
        if (s.prepTimer > 0) {
          s.prepTimer = Math.max(0, s.prepTimer - dt);
        }
        

        const colStepPct = 100 / colsCount;

        // انفجار نخل ایثار
        for (let i = s.defenders.length - 1; i >= 0; i--) {
          const def = s.defenders[i];
          if (def.type === "isar") {
            def.fuseTimer = (def.fuseTimer ?? 0.35) - dt;
            if (def.fuseTimer <= 0) {
              const cxPct = (def.col + 0.5) * colStepPct;
              if (def.mesh) scene.remove(def.mesh);
              s.defenders.splice(i, 1);
              s.screenShake = 0.25;
              spawn3DBurst(colToWorldX(def.col), 0.4, laneToWorldZ(def.lane), 0xf97316, 24);
              safiranAudio.play("boom");

              for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
                const en = s.enemies[ei];
                if (Math.abs(en.lane - def.lane) <= 1 && Math.abs(en.x - cxPct) <= 24) {
                  en.hp -= 460;
                  if (en.hp <= 0) {
                    if (en.mesh) scene.remove(en.mesh);
                    s.enemies.splice(ei, 1);
                    s.defeatedCount += 1;
                    s.score += en.kind === "boss" ? 400 : 50;
                    s.ultimateCharge = Math.min(100, s.ultimateCharge + 13);
                  }
                }
              }
            }
          }
        }

        // هاله سوزان حصار تقوا
        s.taqwaTickTimer += dt;
        if (s.taqwaTickTimer >= 0.45) {
          s.taqwaTickTimer = 0;
          for (const en of s.enemies) {
          if (en.kind === "boss" && !en.bossRallyUsed && en.hp > 0 && (en.x >= 32 || en.hp <= en.maxHp * 0.6)) {
            en.bossRallyUsed = true;
            s.screenShake = Math.max(s.screenShake, 0.35);
            spawnShockwaveRing(pctToWorldX(en.x), 0.15, laneToWorldZ(en.lane), 0xa855f7, 3.6);
            safiranAudio.play("noorWave");
            for (const ally of s.enemies) {
              if (ally.lane === en.lane && ally.hp > 0) {
                ally.speed *= 1.35;
                ally.slowTimer = 0;
                ally.hitFlash = 0.35;
                ally.hitColor = 0xc084fc;
              }
            }
          }
        }

        for (const def of s.defenders) {
            if (def.type !== "taqwa") continue;
            const defXPct = (def.col + 0.5) * colStepPct;
            const pulseDmg = Math.round(13 * def.level * (1 + ((heroLevelsRef.current[def.type] || 1) - 1) * 0.15));
            for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
              const en = s.enemies[ei];
              if (en.lane === def.lane && Math.abs(en.x - defXPct) <= 11) {
                en.hp -= pulseDmg;
                detachEnemyArm(en);
                spawnDamagePopup(pctToWorldX(en.x), 0.85, laneToWorldZ(en.lane), pulseDmg, false);
                spawn3DBurst(pctToWorldX(en.x), 0.35, laneToWorldZ(en.lane), 0x34d399, 4);
                if (en.hp <= 0) {
                  if (en.mesh) scene.remove(en.mesh);
                  s.enemies.splice(ei, 1);
                  s.defeatedCount += 1;
                  s.score += en.kind === "boss" ? 400 : 50;
                  s.ultimateCharge = Math.min(100, s.ultimateCharge + 11);
                  safiranAudio.play("boom");
                }
              }
            }
          }
        }

        // فرود آرام هاله نور توپی کوچک از بالای صفحه (شبیه خورشید PvZ)
        s.orbTimer -= dt;
        // کارگردانی زنده مرحله صفر: کنترل نور تمرینی، موج دشمن، جان خیمه و شارژ
        if (isTutorialStage && tutStepRef.current !== "finish_fight") {
          s.orbTimer = 99;
          if (s.tentHp < 60) s.tentHp = 60;
          if (tutStepRef.current === "collect_orb") {
            const hasActiveOrb = s.orbs.some((o) => !o.collected);
            if (!hasActiveOrb && s.energy < 40) {
              const tOrb = buildNoorSkyBeam3DMesh();
              tOrb.position.set(pctToWorldX(46), 2.15, laneToWorldZ(0));
              scene.add(tOrb);
              s.orbs.push({
                id: nextEntityId.current++,
                lane: 0,
                x: 46,
                value: 25,
                ttl: 99,
                bobPhase: 0,
                fallY: 2.15,
                mesh: tOrb,
              });
            }
            for (const o of s.orbs) {
              if (!o.collected && o.ttl < 10) o.ttl = 99;
            }
          }
          if (tutStepRef.current === "tawassul") {
            s.prepTimer = 0;
            if (s.spawnedCount >= 1) s.spawnTimer = 99;
            else if (s.spawnTimer > 0.25) s.spawnTimer = 0.2;
            if (s.ultimateCharge < 55) s.ultimateCharge = 55;
            for (const en of s.enemies) {
              const minHp = Math.round(en.maxHp * 0.35);
              if (en.hp < minHp) en.hp = minHp;
            }
          } else if (tutStepRef.current === "earthquake") {
            s.prepTimer = 0;
            if (s.spawnedCount < mission.wavesCount && s.spawnTimer > 0.5) s.spawnTimer = 0.4;
            s.ultimateCharge = 100;
            for (const en of s.enemies) {
              const minHp = Math.round(en.maxHp * 0.45);
              if (en.hp < minHp) en.hp = minHp;
            }
          } else {
            s.prepTimer = 99;
            s.spawnTimer = 99;
          }
        }

        if (s.orbTimer <= 0) {
          s.orbTimer = s.prepTimer > 0 ? 2.5 : mission.id === 0 ? 4.5 : 8.0;
          if (s.orbs.length < 2) {
            const lane = Math.floor(Math.random() * lanesCount);
            const x = 16 + Math.floor(Math.random() * 68);
            const orbGroup = buildNoorSkyBeam3DMesh();
            orbGroup.position.set(pctToWorldX(x), 3.6, laneToWorldZ(lane));
            scene.add(orbGroup);
            s.orbs.push({
              id: nextEntityId.current++,
              lane,
              x,
              value: 25,
              ttl: 9.0,
              bobPhase: 0,
              fallY: 3.6,
              mesh: orbGroup,
            });
          }
        }

        for (let i = s.orbs.length - 1; i >= 0; i--) {
          const orb = s.orbs[i];

          if (orb.collected) {
            orb.mesh.visible = true;
            const totalDur = 0.32;
            if (orb.collectStartY === undefined) {
              orb.collectStartY = orb.mesh.position.y;
            }
            orb.hitTimer = (orb.hitTimer ?? totalDur) - dt;
            const progress = Math.min(1, Math.max(0, 1 - Math.max(0, orb.hitTimer) / totalDur));
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const fade = Math.pow(Math.max(0, 1 - progress), 1.65);
            const baseS = orb.baseScale ?? 1;
            orb.mesh.scale.setScalar(baseS * (1 + easeOut * 0.42));
            orb.mesh.position.y = orb.collectStartY + easeOut * 0.18;
            orb.mesh.traverse((child) => {
              const anyObj = child as THREE.Object3D & {
                isMesh?: boolean;
                isSprite?: boolean;
                isPointLight?: boolean;
                material?: THREE.Material | THREE.Material[];
                intensity?: number;
              };
              if ((anyObj.isMesh || anyObj.isSprite) && anyObj.material && !Array.isArray(anyObj.material)) {
                if (anyObj.material.userData?._orbFadeClone) {
                  const baseOp =
                    typeof anyObj.material.userData._baseOpacity === "number"
                      ? anyObj.material.userData._baseOpacity
                      : 1;
                  anyObj.material.opacity = baseOp * fade;
                }
              } else if (anyObj.isPointLight && typeof anyObj.intensity === "number") {
                if (typeof anyObj.userData._baseIntensity !== "number") {
                  anyObj.userData._baseIntensity = anyObj.intensity;
                }
                anyObj.intensity = (anyObj.userData._baseIntensity as number) * fade;
              }
            });
            if (orb.hitTimer <= 0) {
              orb.mesh.traverse((child) => {
                const anyObj = child as THREE.Object3D & {
                  isMesh?: boolean;
                  isSprite?: boolean;
                  material?: THREE.Material | THREE.Material[];
                };
                if ((anyObj.isMesh || anyObj.isSprite) && anyObj.material && !Array.isArray(anyObj.material)) {
                  if (anyObj.material.userData?._orbFadeClone) {
                    anyObj.material.dispose();
                  }
                }
              });
              scene.remove(orb.mesh);
              s.orbs.splice(i, 1);
            }
            continue;
          }

          orb.ttl -= dt;
          orb.bobPhase += dt * 3.5;

          // پایین آمدن آرام و معلق از بالا تا ارتفاع 1.85-2.15 (با فاصله مناسب از زمین و دشمن‌ها)
          const baseS = orb.baseScale ?? 1;
          if (orb.fromSalawat && orb.hoverY !== undefined) {
            // Smoothly rise above the Salawat flower and hover in place
            if (orb.fallY < orb.hoverY) {
              orb.fallY = Math.min(orb.hoverY, orb.fallY + dt * 1.9);
            }
            orb.mesh.position.y = orb.fallY + Math.sin(orb.bobPhase) * 0.06;

            // Pop-in, warning pulse/blink in last ~1.9s, and shrink before disappearing
            const maxLife = orb.maxTtl ?? 5.5;
            const age = maxLife - orb.ttl;
            let animScale = baseS;
            if (age < 0.28) {
              animScale = baseS * (0.45 + 0.55 * (age / 0.28));
            } else if (orb.ttl < 0.5) {
              animScale = baseS * Math.max(0.15, orb.ttl / 0.5);
            } else if (orb.ttl < 1.9) {
              animScale = baseS * (0.9 + Math.sin(orb.ttl * 20) * 0.12);
            }
            orb.mesh.scale.setScalar(animScale);

            if (orb.ttl < 1.2 && orb.ttl > 0) {
              orb.mesh.visible = Math.sin(orb.ttl * (orb.ttl < 0.6 ? 32 : 20)) > -0.35;
            } else {
              orb.mesh.visible = true;
            }
          } else {
            const skyStopY = Math.max(1.85, Math.min(2.15, 2.0 + laneToWorldZ(orb.lane) * 0.1));
            if (orb.fallY > skyStopY) {
              const distLeft = orb.fallY - skyStopY;
              const fallSpeed = Math.min(0.95, Math.max(0.28, distLeft * 1.1));
              orb.fallY = Math.max(skyStopY, orb.fallY - dt * fallSpeed);
            }
            orb.mesh.position.y = orb.fallY + Math.sin(orb.bobPhase) * 0.06;
          }

          const orbCore = orb.mesh.getObjectByName("orbCore");
          if (orbCore) {
            orbCore.rotation.y += dt * 2.2;
          }

          const outerHalo = orb.mesh.getObjectByName("outerHalo");
          if (outerHalo) {
            const sPulse = 0.92 + Math.sin(orb.bobPhase) * 0.14;
            outerHalo.scale.set(sPulse, sPulse, 1);
          }

          if (orb.ttl <= 0) {
            if (orb.fromSalawat) {
              spawn3DBurst(orb.mesh.position.x, orb.mesh.position.y, orb.mesh.position.z, 0xfde68a, 6);
            }
            scene.remove(orb.mesh);
            s.orbs.splice(i, 1);
          }
        }

        // تولید موج دشمنان سه‌بعدی (داستانی یا رکوردی بی‌پایان)
        // شارژ تدریجی آرام نوار توسل و سنگ‌باران حین نبرد فعال (۰٫۳۵٪ در هر ثانیه)
        if (s.running && !s.paused && s.prepTimer <= 0 && s.ultimateCharge < 100) {
          s.ultimateCharge = Math.min(100, s.ultimateCharge + dt * 0.35);
        }

        const waveQuota = isEndless ? 9 : mission.wavesCount;
        const spawnedInCurrent = isEndless ? s.waveSpawned : s.spawnedCount;
        if (s.prepTimer <= 0 && spawnedInCurrent < waveQuota) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            const maxStageForEnemies = isEndless ? Math.max(1, playerBestWave) : mission.id;
            const allowTardid = maxStageForEnemies >= 5;
            const allowNaomidi = maxStageForEnemies >= 11;
            const allowBoss = maxStageForEnemies >= 13;

            const isFinalWave = isEndless
              ? s.currentWave >= 2 && s.waveSpawned === waveQuota - 1
              : s.spawnedCount === mission.wavesCount - 1;
            const isBoss = isFinalWave && allowBoss;
            const waveProgress = waveQuota > 1 ? spawnedInCurrent / (waveQuota - 1) : 1;
            const isFinalPush = waveProgress >= 0.72;
            const remainingBeforeSpawn = waveQuota - spawnedInCurrent;
            const maxBatchAllowed =
              allowBoss && !isFinalWave
                ? Math.max(1, remainingBeforeSpawn - 1)
                : remainingBeforeSpawn;
            const batchSize = isFinalPush
              ? Math.min(maxBatchAllowed, isEndless && s.currentWave >= 3 ? 3 : 2)
              : 1;
            for (let b = 0; b < batchSize && (isEndless ? s.waveSpawned : s.spawnedCount) < waveQuota; b++) {
              const lane = Math.floor(Math.random() * lanesCount);
              const offsetX = b * 7;
              const roll = Math.random();

              // آزاد شدن تک‌به‌تک نیروهای هجومی بر اساس شماره مرحله:
              // مرحله ۱+: دیو غفلت | مرحله ۵+: شبح تردید | مرحله ۱۱+: غول ناامیدی | مرحله ۱۳+: فرمانده هوای نفس
              let kind: EnemyKind = "ghofl";
              if (isBoss) {
                kind = "boss";
              } else if (isFinalWave) {
                kind = allowNaomidi ? "naomidi" : allowTardid ? "tardid" : "ghofl";
              } else if (!isEndless && mission.id === 5 && s.spawnedCount === 1) {
                kind = "tardid";
              } else if (!isEndless && mission.id === 11 && s.spawnedCount === 1) {
                kind = "naomidi";
              } else if (allowNaomidi) {
                kind = roll < 0.42 ? "ghofl" : roll < 0.76 ? "tardid" : "naomidi";
              } else if (allowTardid) {
                kind = roll < 0.55 ? "ghofl" : "tardid";
              } else {
                kind = "ghofl";
              }

              if (!isBoss && gameMode === "daily" && dailyChallenge && dailyChallenge.focusEnemy !== "boss" && roll < 0.58) {
                if (
                  dailyChallenge.focusEnemy === "ghofl" ||
                  (dailyChallenge.focusEnemy === "tardid" && allowTardid) ||
                  (dailyChallenge.focusEnemy === "naomidi" && allowNaomidi)
                ) {
                  kind = dailyChallenge.focusEnemy;
                }
              }

              const baseHp = kind === "boss" ? 6500 : kind === "naomidi" ? 2400 : kind === "tardid" ? 950 : 1150;
              const baseSpd = kind === "boss" ? 0.95 : kind === "tardid" ? 1.85 : kind === "naomidi" ? 1.1 : 1.4;
              const hpScale = isEndless
                ? (1.85 + (s.currentWave - 1) * 0.65) * (gameMode === "daily" && dailyChallenge ? dailyChallenge.enemyHpMult : 1)
                : mission.enemyHpMultiplier;
              const spdScale = isEndless
                ? (1.18 + Math.min(0.65, (s.currentWave - 1) * 0.055)) * (gameMode === "daily" && dailyChallenge ? dailyChallenge.enemySpeedMult : 1)
                : Math.min(1.18, mission.enemySpeedMultiplier);

              const enemyPersianName =
                kind === "boss"
                  ? "هوای نفس"
                  : kind === "naomidi"
                  ? "غول ناامیدی"
                  : kind === "tardid"
                  ? "شبح تردید"
                  : "دیو غفلت";
              const finalHp = Math.round(baseHp * hpScale);
              const eMesh = buildEnemy3DMesh(kind);
              const eHud = createUnitHudSprite(enemyPersianName, finalHp, finalHp, true);
              eMesh.add(eHud);
              const spawnX = getLeftOffscreenSpawnPct(camera, lane, offsetX);
              eMesh.position.set(pctToWorldX(spawnX), 0.05, laneToWorldZ(lane));
              eMesh.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
              scene.add(eMesh);

              if (!seenEnemyKindsRef.current[kind]) {
                seenEnemyKindsRef.current[kind] = true;
                if (!pendingEnemyKindsRef.current.includes(kind)) {
                  pendingEnemyKindsRef.current.push(kind);
                }
              }
              s.enemies.push({
                id: nextEntityId.current++,
                lane,
                x: spawnX,
                kind,
                name: enemyPersianName,
                hudSprite: eHud,
                hp: Math.round(baseHp * hpScale),
                maxHp: Math.round(baseHp * hpScale),
                speed: baseSpd * spdScale,
                slowTimer: 0,
                hitFlash: 0, hitColor: 0xfacc15,
                knockback: 0,
                burnTimer: 0,
                laneShiftCooldown: 4.5,
                walkPhase: Math.random() * 6,
                armDetached: false,
                mesh: eMesh,
              });
              const isFirstOfMission = s.spawnedCount === 0;
              const isFirstOfEndlessWave = isEndless && s.waveSpawned === 0;
              if (isBoss || isFirstOfMission || isFirstOfEndlessWave) {
                const nextBanner = isBoss
                  ? {
                      title: `👑 فرمانده ${enemyPersianName} وارد شد!`,
                      subtitle: "با همه نیروها و توسل از خیمه عهد دفاع کن!",
                      tone: "boss" as const,
                    }
                  : isFirstOfMission
                  ? {
                      title: "⚔️ شروع موج اول حمله!",
                      subtitle: `هشدار! اولین نیروی هجومی (${enemyPersianName}) وارد شد!`,
                      tone: "wave" as const,
                    }
                  : {
                      title: `⚔️ شروع موج ${PERSIAN_DIGITS(s.currentWave)} حمله!`,
                      subtitle: `نیروی هجومی (${enemyPersianName}) وارد میدان شد!`,
                      tone: "wave" as const,
                    };
                setWaveBanner(nextBanner);
                if (waveBannerTimerRef.current !== null) {
                  window.clearTimeout(waveBannerTimerRef.current);
                }
                waveBannerTimerRef.current = window.setTimeout(() => {
                  setWaveBanner(null);
                  waveBannerTimerRef.current = null;
                }, 3600);
                safiranAudio.play(isBoss ? "boom" : "upgrade");
              }
              s.spawnedCount += 1;
              if (isEndless) s.waveSpawned += 1;
            }
            const spawnedAfter = isEndless ? s.waveSpawned : s.spawnedCount;
            const afterRatio = waveQuota > 2 ? Math.min(1, Math.max(0, spawnedAfter - 1) / (waveQuota - 2)) : 1;
            const waveSpeedup = isEndless ? Math.min(2.5, (s.currentWave - 1) * 0.5) : 0;
            const startGap = isEndless ? Math.max(9.0, 14.0 - waveSpeedup) : 15.0;
            const endGap = isEndless ? Math.max(4.0, 5.8 - waveSpeedup * 0.6) : 5.5;
            s.spawnTimer = startGap - (startGap - endGap) * afterRatio;
          }
        }

        // شلیک و انیمیشن مفصل‌دار برج‌های سه‌بعدی
        for (const en of s.enemies) {
          if (en.kind === "boss" && !en.bossRallyUsed && en.hp > 0 && (en.x >= 32 || en.hp <= en.maxHp * 0.6)) {
            en.bossRallyUsed = true;
            s.screenShake = Math.max(s.screenShake, 0.35);
            spawnShockwaveRing(pctToWorldX(en.x), 0.15, laneToWorldZ(en.lane), 0xa855f7, 3.6);
            safiranAudio.play("noorWave");
            for (const ally of s.enemies) {
              if (ally.lane === en.lane && ally.hp > 0) {
                ally.speed *= 1.35;
                ally.slowTimer = 0;
                ally.hitFlash = 0.35;
                ally.hitColor = 0xc084fc;
              }
            }
          }
        }

        for (const def of s.defenders) {
          if (def.recoil > 0) def.recoil = Math.max(0, def.recoil - dt * 4.2);
          if ((def.hitFlash || 0) > 0) def.hitFlash = Math.max(0, (def.hitFlash || 0) - dt);
          if (def.hudSprite) updateUnitHudSprite(def.hudSprite, `${DEFENDER_CATALOG[def.type].name}${def.level > 1 ? " \u2605" + PERSIAN_DIGITS(def.level) : ""}`, def.hp, def.maxHp, (def.hitFlash || 0) > 0);
          if (def.mesh) {
            updateDefenderAnim3D(def.mesh, def.type, def.recoil, s.time, def.col + def.lane * 1.7, dt);
            const auraObj = def.mesh.getObjectByName("groundAura");
            if (auraObj) {
              const pAura = 0.92 + Math.sin(s.time * 4 + def.col + def.lane) * 0.12;
              auraObj.scale.setScalar(Math.min(1.04, pAura));
            }
          }

          if (def.type === "salawat") {
            def.cooldown -= dt;
            if (def.cooldown <= 0) {
              const nextInterval =
                def.level >= 3 ? 5.0 : def.level === 2 ? 6.0 : 7.0;
              def.cooldown = nextInterval / Math.max(0.5, modifiersRef.current.fireRateMult);
              if (s.orbs.length < 6) {
                const orbLane = def.lane;
                const orbX = Math.max(
                  8,
                  Math.min(92, (def.col + 0.5) * colStepPct)
                );
                const rawOrbVal =
                  (def.level >= 3 ? 50 : def.level === 2 ? 35 : 25) *
                  (1 + ((heroLevelsRef.current.salawat || 1) - 1) * 0.1) *
                  modifiersRef.current.sunGainMult;
                const orbVal = roundToFive(rawOrbVal);
                const flowerWX = colToWorldX(def.col);
                const flowerWZ = laneToWorldZ(def.lane);
                const orbGroup = buildNoorSkyBeam3DMesh();
                
                const targetHoverY = 1.78 + (def.level - 1) * 0.08;
                const orbBaseScale = orbGroup.scale.x || 1;
                orbGroup.position.set(flowerWX, 0.85, flowerWZ);
                scene.add(orbGroup);
                s.orbs.push({

              id: nextEntityId.current++,
              lane: orbLane,
              x: orbX,
              value: orbVal,
              bobPhase: 0,
              mesh: orbGroup,
                  fallY: 0.85,
                  ttl: 5.5,
                  hoverY: targetHoverY,
                  maxTtl: 5.5,
                  baseScale: orbBaseScale,
                  fromSalawat: true,
                });
                def.recoil = 1;
                spawn3DBurst(flowerWX, 0.55, flowerWZ, 0xfef08a, 8);
                spawnShockwaveRing(flowerWX, 0.14, flowerWZ, 0x34d399, 1.15);
              }
            }
            continue;
          }

          if (def.type !== "torch" && def.type !== "lightning" && def.type !== "ilm") continue;
          def.cooldown -= dt;

          const defX = (def.col + 0.5) * colStepPct;
          const targetLanes =
            def.type === "ilm"
              ? [def.lane - 1, def.lane, def.lane + 1].filter((l) => l >= 0 && l < lanesCount)
              : [def.lane];

          const hasEnemyInTargetLanes = s.enemies.some(
            (e) => targetLanes.includes(e.lane) && e.x <= defX + 5
          );

          if (def.cooldown <= 0 && hasEnemyInTargetLanes) {
            const hasSalawatNeighbor = s.defenders.some(
              (other) =>
                other.type === "salawat" &&
                Math.abs(other.lane - def.lane) + Math.abs(other.col - def.col) === 1
            );
            const baseCd =
              def.type === "torch"
                ? Math.max(0.85, 1.4 - def.level * 0.15)
                : def.type === "ilm"
                ? Math.max(0.95, 1.45 - def.level * 0.14)
                : 3.2;
            def.cooldown = (hasSalawatNeighbor ? baseCd * 0.75 : baseCd) / modifiersRef.current.fireRateMult;
            def.recoil = 1;

            const hasShieldFront =
              def.type === "torch" &&
              s.defenders.some(
                (other) => other.type === "shield" && other.lane === def.lane && other.col === def.col - 1
              );

            const projColor =
              def.type === "ilm"
                ? "ilm"
                : hasShieldFront
                ? "super"
                : def.type === "torch"
                ? "amber"
                : "cyan";

            if (projColor === "super") safiranAudio.play("shoot_super");
            else if (projColor === "ilm") safiranAudio.play("shoot_ilm");
            else if (projColor === "cyan") safiranAudio.play("shoot_lightning");
            else safiranAudio.play("shoot_torch");

            const baseDmg =
              (def.type === "torch" ? 25 : def.type === "ilm" ? 23 : 34) *
              (1 + (def.level - 1) * 0.42) * (1 + ((heroLevelsRef.current[def.type] || 1) - 1) * 0.15);

            const hexColor =
              projColor === "super" || projColor === "ilm"
                ? 0x38bdf8
                : projColor === "cyan"
                ? 0xe879f9
                : 0xfacc15;

            // جرقه درخشان شلیک در نوک لوله مناره نور
            const muzzleFlash = buildMuzzleFlash3DMesh(hexColor);
            muzzleFlash.position.set(colToWorldX(def.col) - 0.46, 0.44, laneToWorldZ(def.lane));
            scene.add(muzzleFlash);
            s.particles.push({
              vx: -0.6,
              vy: 0.2,
              vz: 0,
              life: 0,
              maxLife: 0.16,
              mesh: muzzleFlash as unknown as THREE.Mesh,
            });

            for (const tLane of targetLanes) {
              const pMesh = buildProjectile3DMesh(projColor);
              pMesh.position.set(colToWorldX(def.col) - 0.42, 0.46, laneToWorldZ(tLane));
              scene.add(pMesh);

              s.projectiles.push({
                id: nextEntityId.current++,
                lane: tLane,
                x: defX - 2,
                damage: hasShieldFront ? baseDmg * 1.9 : baseDmg,
                color: projColor,
                slows: def.type === "lightning",
                shocks: def.type === "lightning",
                shockDur: def.type === "lightning" ? (def.level >= 3 ? 3.0 : def.level === 2 ? 2.6 : 2.2) : 0,
                mesh: pMesh,
              });
            }
          }
        }

        // حرکت پرتابه‌ها و برخورد سه‌بعدی
        for (let i = s.projectiles.length - 1; i >= 0; i--) {
          const proj = s.projectiles[i];
          proj.x -= 76 * dt;
          proj.mesh.position.x = pctToWorldX(proj.x);
          proj.mesh.position.y = 0.46 + Math.sin(s.time * 18 + proj.id) * 0.025;
          const ringObj = proj.mesh.getObjectByName("energyRing");
          if (ringObj) ringObj.rotation.x += dt * 12;

          const target = s.enemies.find((e) => e.lane === proj.lane && Math.abs(e.x - proj.x) < 5);
          if (target) {
            const isShockProj = Boolean(proj.shocks);
            const shockProjDur = proj.shockDur ?? 2.2;
            const shockProjDmg = proj.damage;
            const impactX = target.x;
            const impactLane = target.lane;
            const primaryId = target.id;
            const isMoralCounter =
              ((proj.color === "amber" || proj.color === "super") && target.kind === "ghofl") ||
              (proj.color === "ilm" && target.kind === "tardid") ||
              (proj.color === "cyan" && target.kind === "naomidi");
            const counterMult = isMoralCounter ? modifiersRef.current.counterBonusMult : 1;
            let dmg = Math.round(proj.damage * counterMult);
            if (target.kind === "naomidi") {
              if (target.stoneShield === undefined) target.stoneShield = 3;
              if (target.stoneShield > 0) {
                target.stoneShield -= 1;
                dmg = Math.max(4, Math.round(dmg * 0.25));
                spawn3DBurst(pctToWorldX(target.x), 0.55, laneToWorldZ(target.lane), 0x94a3b8, 10);
                safiranAudio.play("place");
              }
            }
            target.hp -= dmg;
            spawnDamagePopup(
              pctToWorldX(target.x),
              target.kind === "boss" ? 1.35 : 0.95,
              laneToWorldZ(target.lane),
              dmg,
              isMoralCounter
            );
            target.hitFlash = isMoralCounter ? 0.3 : 0.22;
            target.hitColor =
              proj.color === "super" || proj.color === "ilm"
                ? 0x38bdf8
                : proj.color === "cyan"
                ? 0x7dd3fc
                : 0xfacc15;
            target.knockback = 0;
            if (proj.slows) target.slowTimer = Math.max(target.slowTimer, 3.4);
            if (
              proj.shocks &&
              (target.shockTimer || 0) <= 0 &&
              (target.shockResistTimer || 0) <= 0 &&
              target.x > -4
            ) {
              const rawDur = proj.shockDur ?? 2.2;
              const sDur =
                target.kind === "boss" ? Math.max(0.95, +(rawDur * 0.45).toFixed(2)) : rawDur;
              target.shockTimer = sDur;
              target.shockSparkTimer = 0.36;
              target.hitFlash = 0.16;
              target.hitColor = 0x7dd3fc;
              safiranAudio.play("zap");
            }

            if (proj.color === "super") safiranAudio.play("hit_super");
            else if (proj.color === "ilm") safiranAudio.play("hit_ilm");
            else if (proj.color === "cyan") safiranAudio.play("hit_lightning");
            else safiranAudio.play("hit_torch");

            // قطع دست/سلاح دشمن در ۵۰٪ جان و افتادن آن روی زمین برای چند ثانیه
            detachEnemyArm(target);

            const burstColor =
              proj.color === "super" || proj.color === "ilm"
                ? 0x38bdf8
                : proj.color === "cyan"
                ? 0xe879f9
                : 0xfacc15;
            if (isShockProj) {
              spawnSoftElectricSplashFX(
                pctToWorldX(impactX),
                0.45,
                laneToWorldZ(impactLane)
              );
            } else {
              spawn3DBurst(pctToWorldX(target.x), 0.48, laneToWorldZ(target.lane), burstColor, proj.color === "super" ? 16 : 10);
              spawnShockwaveRing(pctToWorldX(target.x), 0.52, laneToWorldZ(target.lane), burstColor, proj.color === "super" ? 3.2 : 2.1);
            }

            scene.remove(proj.mesh);
            s.projectiles.splice(i, 1);

            if (isShockProj) {
              let splashBoomed = false;
              for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
                const splashEn = s.enemies[ei];
                if (splashEn.id === primaryId || splashEn.hp <= 0) continue;
                const sameLaneHit =
                  splashEn.lane === impactLane && Math.abs(splashEn.x - impactX) <= 12;
                const adjLaneHit =
                  Math.abs(splashEn.lane - impactLane) === 1 &&
                  Math.abs(splashEn.x - impactX) <= 8;
                if (!sameLaneHit && !adjLaneHit) continue;

                const isSplashCounter = splashEn.kind === "naomidi";
                const splashMult = isSplashCounter ? modifiersRef.current.counterBonusMult : 1;
                let splashDmg = Math.round(shockProjDmg * 0.85 * splashMult);
                if (splashEn.kind === "naomidi") {
                  if (splashEn.stoneShield === undefined) splashEn.stoneShield = 3;
                  if (splashEn.stoneShield > 0) {
                    splashEn.stoneShield -= 1;
                    splashDmg = Math.max(4, Math.round(splashDmg * 0.25));
                    spawn3DBurst(pctToWorldX(splashEn.x), 0.55, laneToWorldZ(splashEn.lane), 0x94a3b8, 6);
                  }
                }
                splashEn.hp -= splashDmg;
                splashEn.hitFlash = 0.14;
                splashEn.hitColor = 0x7dd3fc;
                splashEn.slowTimer = Math.max(splashEn.slowTimer, 3.4);
                if (
                  (splashEn.shockTimer || 0) <= 0 &&
                  (splashEn.shockResistTimer || 0) <= 0 &&
                  splashEn.x > -4
                ) {
                  splashEn.shockTimer =
                    splashEn.kind === "boss"
                      ? Math.max(0.95, +(shockProjDur * 0.45).toFixed(2))
                      : shockProjDur;
                  splashEn.shockSparkTimer = 0.36;
                }
                spawnDamagePopup(
                  pctToWorldX(splashEn.x),
                  splashEn.kind === "boss" ? 1.35 : 0.95,
                  laneToWorldZ(splashEn.lane),
                  splashDmg,
                  isSplashCounter
                );
                detachEnemyArm(splashEn);
                if (splashEn.hp <= 0) {
                  if (splashEn.mesh) scene.remove(splashEn.mesh);
                  s.enemies.splice(ei, 1);
                  s.defeatedCount += 1;
                  s.score += splashEn.kind === "boss" ? 400 : 50;
                  s.energy = Math.min(
                    650,
                    s.energy +
                      roundToFive(
                        (splashEn.kind === "boss" ? 60 : 12) * modifiersRef.current.sunGainMult
                      )
                  );
                  s.ultimateCharge = Math.min(
                    100,
                    s.ultimateCharge + (splashEn.kind === "boss" ? 32 : 11)
                  );
                  spawn3DBurst(pctToWorldX(splashEn.x), 0.5, laneToWorldZ(splashEn.lane), 0xfb7185, 10);
                  if (!splashBoomed) {
                    splashBoomed = true;
                    safiranAudio.play("boom");
                  }
                }
              }
            }

            if (target.hp <= 0) {
              if (target.mesh) scene.remove(target.mesh);
              const idx = s.enemies.indexOf(target);
              if (idx !== -1) s.enemies.splice(idx, 1);
              s.defeatedCount += 1;
              const pts = target.kind === "boss" ? 400 : 50;
              s.score += pts;
              s.energy = Math.min(650, s.energy + roundToFive((target.kind === "boss" ? 60 : 12) * modifiersRef.current.sunGainMult));
              s.ultimateCharge = Math.min(100, s.ultimateCharge + (target.kind === "boss" ? 32 : 11));
              spawn3DBurst(pctToWorldX(target.x), 0.5, laneToWorldZ(target.lane), 0xfb7185, 16);
              safiranAudio.play("boom");
            }
            continue;
          }

          if (proj.x < -2) {
            scene.remove(proj.mesh);
            s.projectiles.splice(i, 1);
          }
        }

                // حرکت تیر توبه سه‌بعدی در لاین (کاهش ۵۰٪ از حداکثر جان دشمنان مسیر)
        for (const arrow of s.tawbahArrows) {
          if (arrow.mesh) {
            arrow.mesh.position.y = 0.28 + Math.sin(s.time * 4 + arrow.lane) * 0.04;
          }
          if (arrow.status !== "firing") continue;
          const arrowState = arrow as TawbahArrowState & { hitIds?: Set<number> };
          if (!arrowState.hitIds) arrowState.hitIds = new Set<number>();

          arrow.x -= 82 * dt;
          if (arrow.mesh) arrow.mesh.position.x = pctToWorldX(arrow.x);
          spawn3DBurst(pctToWorldX(arrow.x), 0.3, laneToWorldZ(arrow.lane), 0xfde047, 2);

          for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
            const en = s.enemies[ei];
            if (
              en.lane === arrow.lane &&
              Math.abs(en.x - arrow.x) <= 6.5 &&
              !arrowState.hitIds.has(en.id)
            ) {
              arrowState.hitIds.add(en.id);
              const halfMaxHpDamage = Math.max(1, Math.ceil(en.maxHp * 0.5));
              en.hp -= halfMaxHpDamage;
              detachEnemyArm(en);
              en.hitFlash = 0.3;
              en.hitColor = 0xfde047;
              en.knockback = 0;
              spawn3DBurst(pctToWorldX(en.x), 0.55, laneToWorldZ(en.lane), 0x38bdf8, 12);
              safiranAudio.play("zap");

              if (en.hp <= 0) {
                if (en.mesh) scene.remove(en.mesh);
                s.enemies.splice(ei, 1);
                s.defeatedCount += 1;
                s.score += en.kind === "boss" ? 400 : 50;
                safiranAudio.play("boom");
              }
            }
          }

          if (arrow.x <= -4) {
            arrow.status = "spent";
            if (arrow.mesh) arrow.mesh.visible = false;
          }
        }

        // حرکت دشمنان سه‌بعدی و انیمیشن راه رفتن
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const en = s.enemies[i];
          const prevX = en.x;
          if (en.slowTimer > 0) en.slowTimer = Math.max(0, en.slowTimer - dt);
          if ((en.shockResistTimer || 0) > 0) {
            en.shockResistTimer = Math.max(0, (en.shockResistTimer || 0) - dt);
          }
          if ((en.shockTimer || 0) > 0) {
            en.shockTimer = Math.max(0, (en.shockTimer || 0) - dt);
            en.shockSparkTimer = (en.shockSparkTimer || 0) - dt;
            const softPulse = 0.5 + 0.5 * Math.sin(s.time * 16 + en.id * 1.7);
            en.hitFlash = Math.max(en.hitFlash, 0.02 + softPulse * 0.06);
            en.hitColor = 0x7dd3fc;
            if ((en.shockSparkTimer || 0) <= 0 && s.particles.length < 36) {
              en.shockSparkTimer = 0.42;
              spawn3DBurst(
                pctToWorldX(en.x),
                0.52 + Math.random() * 0.2,
                laneToWorldZ(en.lane),
                Math.random() < 0.5 ? 0xe0f2fe : 0x7dd3fc,
                2
              );
            }
            if ((en.shockTimer || 0) <= 0) {
              en.shockResistTimer = en.kind === "boss" ? 5.5 : 4.5;
              spawn3DBurst(pctToWorldX(en.x), 0.52, laneToWorldZ(en.lane), 0xbae6fd, 4);
            }
          }
          if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
          en.knockback = 0;

          const isShockedNow = (en.shockTimer || 0) > 0;
          if (!isShockedNow && en.kind === "tardid" && lanesCount > 1 && en.x > 16 && en.x < 78) {
            en.laneShiftCooldown -= dt;
            if (en.laneShiftCooldown <= 0) {
              en.laneShiftCooldown = 4.8;
              const nextLane = en.lane + (Math.random() < 0.5 ? -1 : 1);
              if (nextLane >= 0 && nextLane < lanesCount) en.lane = nextLane;
            }
          }

          const slowFactor = Math.max(0.22, 0.48 - modifiersRef.current.slowPowerBonus);
          const effSpeed = isShockedNow ? 0 : en.slowTimer > 0 ? en.speed * slowFactor : en.speed;
          const standOffset = Math.max(5.4, colStepPct * 0.56);
          const blockingDef = s.defenders
            .filter(
              (d) =>
                d.type !== "isar" &&
                d.hp > 0 &&
                d.lane === en.lane &&
                en.x >= (d.col + 0.5) * colStepPct - (standOffset + 1.8) &&
                en.x <= (d.col + 0.5) * colStepPct + Math.max(2.6, colStepPct * 0.25)
            )
            .sort((a, b) => a.col - b.col)[0];

          let meleeLunge = 0;
          if (blockingDef) {
            const defCenterX = (blockingDef.col + 0.5) * colStepPct;
            const meleeStandX = defCenterX - standOffset;
            if (!isShockedNow && en.x > meleeStandX) {
              en.x = THREE.MathUtils.lerp(en.x, meleeStandX, Math.min(1, dt * 14));
            }

            if (!isShockedNow) {
              const baseInterval =
                en.kind === "boss" ? 0.95 : en.kind === "naomidi" ? 0.95 : en.kind === "tardid" ? 0.78 : 0.85;
              const strikeInterval = en.slowTimer > 0 ? baseInterval * 1.45 : baseInterval;
              const strikeDamage =
                en.kind === "boss" ? 40 : en.kind === "naomidi" ? 30 : en.kind === "tardid" ? 20 : 22;

              let nextStrikeIn = meleeTimersRef.current[en.id];
              if (nextStrikeIn === undefined) {
                nextStrikeIn = 0.2;
              }
              nextStrikeIn -= dt;

              const prevLunge = meleeLungeRef.current[en.id] || 0;
              meleeLunge = Math.max(0, prevLunge - dt * 5.2);

              if (nextStrikeIn <= 0) {
                nextStrikeIn = strikeInterval;
                meleeLunge = 1;
                blockingDef.hp = Math.max(0, blockingDef.hp - strikeDamage);
                blockingDef.hitFlash = 0.3;

                const defWX = colToWorldX(blockingDef.col);
                const defWZ = laneToWorldZ(blockingDef.lane);
                spawnDamagePopup(
                  defWX,
                  0.88,
                  defWZ,
                  strikeDamage,
                  en.kind === "boss" || en.kind === "naomidi"
                );
                spawn3DBurst(defWX - 0.14, 0.45, defWZ, 0xfb7185, 8);
                spawnShockwaveRing(defWX, 0.16, defWZ, 0xf43f5e, 1.0);

                if (blockingDef.hudSprite) {
                  updateUnitHudSprite(
                    blockingDef.hudSprite,
                    `${DEFENDER_CATALOG[blockingDef.type].name}${
                      blockingDef.level > 1 ? " \u2605" + PERSIAN_DIGITS(blockingDef.level) : ""
                    }`,
                    blockingDef.hp,
                    blockingDef.maxHp,
                    true
                  );
                }
              }

              meleeTimersRef.current[en.id] = nextStrikeIn;
              meleeLungeRef.current[en.id] = meleeLunge;

              if (blockingDef.hp <= 0) {
                if (blockingDef.hudSprite && blockingDef.hudSprite.parent) {
                  blockingDef.hudSprite.parent.remove(blockingDef.hudSprite);
                }
                if (blockingDef.mesh) scene.remove(blockingDef.mesh);
                const dIdx = s.defenders.indexOf(blockingDef);
                if (dIdx !== -1) s.defenders.splice(dIdx, 1);
                delete meleeTimersRef.current[en.id];
                delete meleeLungeRef.current[en.id];
                spawn3DBurst(colToWorldX(blockingDef.col), 0.45, laneToWorldZ(blockingDef.lane), 0xf43f5e, 18);
                spawnShockwaveRing(colToWorldX(blockingDef.col), 0.18, laneToWorldZ(blockingDef.lane), 0xf43f5e, 1.8);
                safiranAudio.play("boom");
              }
            } else {
              meleeLunge = 0;
              meleeLungeRef.current[en.id] = 0;
            }
          } else {
            delete meleeTimersRef.current[en.id];
            delete meleeLungeRef.current[en.id];
            if (!isShockedNow) {
              const moveSpeed =
                en.x < -12
                  ? Math.max(effSpeed * 4.5, 11.5)
                  : en.x < 0
                  ? Math.max(effSpeed * 2.6, 6.2)
                  : effSpeed;
              en.x += moveSpeed * dt;
            }
          }

          if (en.x >= -14 && pendingEnemyKindsRef.current.includes(en.kind)) {
            pendingEnemyKindsRef.current = pendingEnemyKindsRef.current.filter((k) => k !== en.kind);
            if (en.kind === "boss") {
              s.screenShake = 0.55;
              safiranAudio.play("boom");
            }
            enqueueOneTimeSageAlert(
              `enemy_${en.kind}`,
              "بابا دانا • نیروی هجومی جدید",
              ENEMY_UNLOCK_GUIDES[en.kind],
              false,
              { kind: "enemy", id: en.kind }
            );
          }

          const forwardDxPct = Math.max(0, en.x - prevX);
          if (!blockingDef && forwardDxPct > 0) {
            const dxWorld = forwardDxPct * (colsCount / 100);
            const fullStrideCycle = en.kind === "ghofl" ? 0.52 : en.kind === "naomidi" ? 0.56 : 0.6;
            en.walkPhase += (dxWorld / fullStrideCycle) * Math.PI * 2;
          }

          if (en.hudSprite) updateUnitHudSprite(en.hudSprite, isShockedNow ? `⚡ ${en.name}` : en.name, en.hp, en.maxHp);
          if (en.mesh) {
            const shockJitterX = isShockedNow ? Math.sin(s.time * 42 + en.id * 1.9) * 0.018 : 0;
            en.mesh.position.x = pctToWorldX(en.x) + meleeLunge * 0.28 + shockJitterX;
            let crowdZOffset = 0;
            for (const other of s.enemies) {
              if (
                other.id !== en.id &&
                other.hp > 0 &&
                other.lane === en.lane &&
                Math.abs(other.x - en.x) < colStepPct * 0.72
              ) {
                crowdZOffset = (Math.abs(en.id) % 2 === 0 ? 1 : -1) * 0.21;
                break;
              }
            }
            const targetZ = laneToWorldZ(en.lane) + crowdZOffset;
            en.mesh.position.z = THREE.MathUtils.lerp(en.mesh.position.z, targetZ, Math.min(1, dt * 8));
            if (!isShockedNow) {
              updateEnemyGait3D(
                en.mesh,
                en.kind,
                en.walkPhase,
                Boolean(blockingDef),
                s.time,
                en.hitFlash
              );
            }
            if (en.mesh && en.mesh.position.y < 0.135) en.mesh.position.y = 0.135;

            const shockArcObj = en.mesh.getObjectByName("shockArcBlock");
            if (isShockedNow) {
              if (!shockArcObj) {
                if (!shockAuraTexRef.current) {
                  const auraCanvas = document.createElement("canvas");
                  auraCanvas.width = 128;
                  auraCanvas.height = 128;
                  const aCtx = auraCanvas.getContext("2d");
                  if (aCtx) {
                    const aGrad = aCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
                    aGrad.addColorStop(0, "rgba(224, 242, 254, 0.42)");
                    aGrad.addColorStop(0.42, "rgba(125, 211, 252, 0.24)");
                    aGrad.addColorStop(0.76, "rgba(56, 189, 248, 0.08)");
                    aGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
                    aCtx.fillStyle = aGrad;
                    aCtx.fillRect(0, 0, 128, 128);
                    const aTex = new THREE.CanvasTexture(auraCanvas);
                    aTex.colorSpace = THREE.SRGBColorSpace;
                    aTex.minFilter = THREE.LinearFilter;
                    shockAuraTexRef.current = aTex;
                  }
                }
                if (!shockBoltTexRef.current) {
                  const boltCanvas = document.createElement("canvas");
                  boltCanvas.width = 160;
                  boltCanvas.height = 192;
                  const bCtx = boltCanvas.getContext("2d");
                  if (bCtx) {
                    const haze = bCtx.createRadialGradient(80, 96, 6, 80, 96, 70);
                    haze.addColorStop(0, "rgba(186, 230, 253, 0.18)");
                    haze.addColorStop(0.6, "rgba(56, 189, 248, 0.07)");
                    haze.addColorStop(1, "rgba(56, 189, 248, 0)");
                    bCtx.fillStyle = haze;
                    bCtx.fillRect(0, 0, 160, 192);

                    const drawWisp = (pts: Array<[number, number]>, mainW: number, coreW: number) => {
                      bCtx.beginPath();
                      bCtx.moveTo(pts[0][0], pts[0][1]);
                      for (let pi = 1; pi < pts.length; pi++) {
                        const prev = pts[pi - 1];
                        const cur = pts[pi];
                        const midX = (prev[0] + cur[0]) * 0.5;
                        const midY = (prev[1] + cur[1]) * 0.5;
                        bCtx.quadraticCurveTo(prev[0], prev[1], midX, midY);
                      }
                      const last = pts[pts.length - 1];
                      bCtx.lineTo(last[0], last[1]);
                      bCtx.lineCap = "round";
                      bCtx.lineJoin = "round";
                      bCtx.shadowColor = "rgba(56, 189, 248, 0.72)";
                      bCtx.shadowBlur = 12;
                      bCtx.lineWidth = mainW;
                      bCtx.strokeStyle = "rgba(125, 211, 252, 0.46)";
                      bCtx.stroke();
                      bCtx.shadowBlur = 4;
                      bCtx.lineWidth = coreW;
                      bCtx.strokeStyle = "rgba(240, 249, 255, 0.74)";
                      bCtx.stroke();
                    };

                    drawWisp([[82, 24], [66, 58], [94, 92], [68, 128], [84, 166]], 2.2, 1.0);
                    drawWisp([[94, 92], [116, 108], [112, 130]], 1.4, 0.75);
                    drawWisp([[68, 128], [46, 142], [44, 160]], 1.2, 0.7);

                    const tex = new THREE.CanvasTexture(boltCanvas);
                    tex.colorSpace = THREE.SRGBColorSpace;
                    tex.minFilter = THREE.LinearFilter;
                    shockBoltTexRef.current = tex;
                  }
                }

                const arcGroup = new THREE.Group();
                arcGroup.name = "shockArcBlock";
                arcGroup.userData.isShockArc = true;
                const sxz = en.kind === "boss" ? 1.42 : en.kind === "naomidi" ? 1.2 : 0.98;
                const midY = en.kind === "boss" ? 0.68 : en.kind === "naomidi" ? 0.54 : 0.43;

                if (shockAuraTexRef.current) {
                  if (!shockAuraSoftMatRef.current) {
                    shockAuraSoftMatRef.current = new THREE.SpriteMaterial({
                      map: shockAuraTexRef.current,
                      color: 0xbae6fd,
                      transparent: true,
                      opacity: 0.28,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false,
                    });
                  }
                  const auraSp = new THREE.Sprite(shockAuraSoftMatRef.current);
                  auraSp.position.set(0, midY, 0.14 * sxz);
                  auraSp.scale.set(0.92 * sxz, 0.96 * sxz, 1);
                  auraSp.renderOrder = 10;
                  auraSp.userData = {
                    isShockArc: true,
                    isSoftAura: true,
                    baseX: 0,
                    baseY: midY,
                    baseZ: 0.14 * sxz,
                    baseScale: 0.92 * sxz,
                    phase: 0,
                  };
                  arcGroup.add(auraSp);
                }

                if (shockBoltTexRef.current) {
                  if (!shockSpriteCyanMatRef.current) {
                    shockSpriteCyanMatRef.current = new THREE.SpriteMaterial({
                      map: shockBoltTexRef.current,
                      color: 0xe0f2fe,
                      transparent: true,
                      opacity: 0.48,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false,
                    });
                  }
                  const wispSpecs = [
                    { x: -0.18 * sxz, y: midY + 0.04, z: 0.2 * sxz, sc: 0.62 * sxz, phase: 1 },
                    { x: 0.2 * sxz, y: midY + 0.02, z: 0.18 * sxz, sc: 0.56 * sxz, phase: 2.7 },
                  ];
                  for (const sp of wispSpecs) {
                    const sprite = new THREE.Sprite(shockSpriteCyanMatRef.current);
                    sprite.position.set(sp.x, sp.y, sp.z);
                    sprite.scale.set(sp.sc * 0.82, sp.sc, 1);
                    sprite.renderOrder = 12;
                    sprite.userData = {
                      isShockArc: true,
                      isBoltSprite: true,
                      baseX: sp.x,
                      baseY: sp.y,
                      baseZ: sp.z,
                      baseScale: sp.sc,
                      phase: sp.phase,
                    };
                    arcGroup.add(sprite);
                  }
                }

                en.mesh.add(arcGroup);
              } else {
                shockArcObj.visible = true;
                if (shockAuraSoftMatRef.current) {
                  shockAuraSoftMatRef.current.opacity = 0.22 + 0.1 * (0.5 + 0.5 * Math.sin(s.time * 9));
                }
                if (shockSpriteCyanMatRef.current) {
                  shockSpriteCyanMatRef.current.opacity = 0.34 + 0.24 * (0.5 + 0.5 * Math.sin(s.time * 16));
                }
                for (let cIdx = 0; cIdx < shockArcObj.children.length; cIdx++) {
                  const ch = shockArcObj.children[cIdx];
                  const ph = (ch.userData.phase as number) || cIdx;
                  ch.visible = true;
                  const bx = (ch.userData.baseX as number) || 0;
                  const by = (ch.userData.baseY as number) || 0.43;
                  const bz = (ch.userData.baseZ as number) || 0;
                  if (ch.userData.isSoftAura) {
                    const bs = (ch.userData.baseScale as number) || 0.9;
                    const breathe = 0.95 + 0.08 * Math.sin(s.time * 8 + en.id);
                    ch.scale.set(bs * breathe, bs * 1.04 * breathe, 1);
                  } else {
                    const driftX = Math.sin(s.time * 18 + ph * 2.1 + en.id) * 0.04;
                    const driftY = Math.cos(s.time * 14 + ph * 1.7 + en.id) * 0.03;
                    ch.position.set(bx + driftX, by + driftY, bz);
                    const bs = (ch.userData.baseScale as number) || 0.58;
                    const pulse = 0.92 + 0.14 * Math.sin(s.time * 22 + ph * 3.1);
                    ch.scale.set(bs * 0.82 * pulse, bs * pulse, 1);
                  }
                }
              }
            } else if (shockArcObj) {
              shockArcObj.visible = false;
            }

            // به‌روزرسانی رنگ برخورد یا کندشدگی فقط هنگام تغییر وضعیت (جلوگیری از پیمایش تکراری در هر فریم)
            const visualKey = en.hitFlash > 0
              ? `hit:${en.hitColor}:${Math.round(en.hitFlash * 20)}`
              : en.slowTimer > 0
              ? "slow"
              : "normal";
            if (en.mesh.userData.lastVisualKey !== visualKey) {
              en.mesh.userData.lastVisualKey = visualKey;
              en.mesh.traverse((child) => {
                if ((child as THREE.Mesh).isMesh) {
                  const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
                  if (m && m.emissive) {
                    if (en.hitFlash > 0) {
                      m.emissive.setHex(en.hitColor);
                      m.emissiveIntensity = Math.min(2.35, en.hitFlash * 10.5);
                    } else if (en.slowTimer > 0) {
                      m.emissive.setHex(0x0284c7);
                      m.emissiveIntensity = 0.45;
                    } else {
                      m.emissiveIntensity = 0;
                    }
                  }
                }
              });
            }
          }

          if (en.x >= 100) {
            const laneArrow = s.tawbahArrows.find((a) => a.lane === en.lane);
            if (laneArrow && laneArrow.status === "ready") {
              laneArrow.status = "firing";
              laneArrow.x = 104;
              s.screenShake = 0.22;
              safiranAudio.play("noorWave");
              continue;
            }
            if (laneArrow && laneArrow.status === "firing") continue;

            if (en.x >= 105) {
              if (en.mesh) scene.remove(en.mesh);
              s.enemies.splice(i, 1);
              s.defeatedCount += 1;
              const damageToTent = en.kind === "boss" ? 65 : 28;
              s.tentHp = Math.max(0, s.tentHp - damageToTent);
              s.screenShake = 0.25;
              safiranAudio.play("lose");

              if (s.tentHp <= 0) {
                s.running = false;
                if (isEndless && onEndlessEnd) {
                  const dailyDone = gameMode === "daily" && s.currentWave >= 5;
                  const bonusGems = dailyDone && dailyChallenge ? dailyChallenge.rewardGems : 0;
                  onEndlessEnd({
                    waveReached: s.currentWave,
                    score: Math.floor(s.score),
                    gemsEarned: s.gemsEarned + bonusGems,
                    dailyCompleted: dailyDone,
                  });
                } else {
                  onLoseRef.current(Math.floor(s.score));
                }
                break;
              }
            }
          }
        }

        const anyArrowFiring = s.tawbahArrows.some((a) => a.status === "firing");
        if (isEndless) {
          const currentQuota = 9;
          if (s.running && !s.paused && !anyArrowFiring && s.waveSpawned >= currentQuota && s.enemies.length === 0) {
            const waveGems = Math.round((14 + s.currentWave * 5) * (modifiersRef.current.counterBonusMult / 1.65));
            s.gemsEarned += waveGems;
            setGemsEarned(s.gemsEarned);
            if (gameMode === "daily" && s.currentWave >= 5 && onEndlessEnd) {
              s.running = false;
              const bonusGems = dailyChallenge ? dailyChallenge.rewardGems : 25;
              safiranAudio.play("win");
              onEndlessEnd({
                waveReached: s.currentWave,
                score: Math.floor(s.score),
                gemsEarned: s.gemsEarned + bonusGems,
                dailyCompleted: true,
              });
            } else {
              const nextW = s.currentWave + 1;
              s.currentWave = nextW;
              s.waveSpawned = 0;
              s.spawnTimer = 5.5;
              setCurrentWave(nextW);
              showUpgradeHint(`⚔️ موج ${PERSIAN_DIGITS(nextW)} آغاز شد!`, "done", 1500);
              safiranAudio.play("upgrade");
            }
          }
        } else if (s.running && !anyArrowFiring && s.spawnedCount >= mission.wavesCount && s.enemies.length === 0) {
          s.running = false;
          s.paused = true;
          hasActiveModalRef.current = true;
          const tentPct = Math.ceil(Math.max(0, Math.min(100, s.tentHp)));
          const energyLeft = Math.floor(Math.max(0, s.energy));
          const baseScore = Math.floor(s.score);
          const bonusScore = Math.round(tentPct * 3 + energyLeft);
          const totalScore = baseScore + bonusScore;
          const stars: 1 | 2 | 3 = tentPct >= 80 ? 3 : tentPct >= 45 ? 2 : 1;
          const nextMissionId = mission.id === 0 ? 1 : mission.id < 16 ? mission.id + 1 : null;
          const nextDefenderKey =
            nextMissionId !== null
              ? (Object.keys(DEFENDER_CATALOG) as DefenderType[]).find(
                  (k) => DEFENDER_CATALOG[k].unlockMission === nextMissionId
                ) || null
              : null;
          const isTut = mission.id === 0;
          const isTutorialReplay = isTut && tutorialDone;
          const gemsBonus = isTut ? (isTutorialReplay ? 0 : 20) : 35;
          safiranAudio.play("win");
          spawn3DBurst(pctToWorldX(50), 0.9, laneToWorldZ(0), 0xfde047, 16);
          spawn3DBurst(pctToWorldX(72), 1.05, laneToWorldZ(Math.max(0, lanesCount - 1)), 0x34d399, 14);
          spawnShockwaveRing(pctToWorldX(55), 0.25, laneToWorldZ(0), 0xfde047, 4.5);
          if (!victoryCommittedRef.current) {
            victoryCommittedRef.current = true;
            if (onCommitStoryWinRef.current) {
              onCommitStoryWinRef.current(totalScore);
            } else {
              onWinRef.current(totalScore);
            }
          }
          setVictoryReport({
            tentHp: tentPct,
            defeated: s.defeatedCount,
            energyLeft,
            baseScore,
            bonusScore,
            totalScore,
            gemsBonus,
            stars,
            nextMissionId,
            nextDefenderKey,
            isTutorialReplay,
          });
        }
      }

      // حلقه‌های موج ضربه رنگی هنگام برخورد
      for (let i = s.shockwaves.length - 1; i >= 0; i--) {
        const sw = s.shockwaves[i];
        sw.life += dt;
        const progress = sw.life / sw.maxLife;
        const maxSc = (sw.mesh.userData.maxScale as number) || 2.2;
        sw.mesh.scale.setScalar(1 + progress * maxSc);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - progress);
        if (sw.life >= sw.maxLife) {
          scene.remove(sw.mesh);
          s.shockwaves.splice(i, 1);
        }
      }


      // دست‌های قطع‌شده دشمنان که روی زمین می‌افتند و چند ثانیه روی چمن باقی می‌مانند
      for (let i = s.severedArms.length - 1; i >= 0; i--) {
        const arm = s.severedArms[i];
        arm.life += dt;

        if (!arm.grounded) {
          arm.mesh.position.x += arm.vx * dt;
          arm.mesh.position.y += arm.vy * dt;
          arm.mesh.position.z += arm.vz * dt;
          arm.vy -= 11.5 * dt;
          arm.mesh.rotation.z += arm.rotVelZ * dt;
          arm.mesh.rotation.x += arm.rotVelX * dt;

          if (arm.mesh.position.y <= 0.11) {
            arm.mesh.position.y = 0.11;
            if (!arm.bounced) {
              arm.bounced = true;
              arm.vy = 0.92;
              arm.vx *= 0.35;
              arm.vz *= 0.35;
              arm.rotVelZ *= 0.35;
              arm.rotVelX *= 0.35;
            } else {
              arm.grounded = true;
              arm.vx = 0;
              arm.vy = 0;
              arm.vz = 0;
              arm.mesh.position.y = 0.10;
              arm.mesh.rotation.x = Math.PI / 2;
            }
          }
        }

        // در ۰.۶ ثانیه پایانی به‌نرمی محو می‌شود
        const remaining = arm.maxLife - arm.life;
        if (remaining <= 0.6) {
          arm.mesh.scale.setScalar(Math.max(0.01, remaining / 0.6));
        }

        if (arm.life >= arm.maxLife) {
          scene.remove(arm.mesh);
          s.severedArms.splice(i, 1);
        }
      }

      // ذرات انفجار سه‌بعدی
      // انیمیشن پخش طبیعی نور هنگام جمع کردن گوی‌های انرژی
      const activeDisperse = lightDisperseRef.current;
      for (let dIdx = activeDisperse.length - 1; dIdx >= 0; dIdx--) {
        const fx = activeDisperse[dIdx];
        fx.life += dt;
        if (fx.life >= fx.maxLife) {
          scene.remove(fx.sprite);
          fx.sprite.material.dispose();
          activeDisperse.splice(dIdx, 1);
          continue;
        }
        const t = fx.life / fx.maxLife;
        const easeOut = 1 - Math.pow(1 - t, 3);
        if (fx.kind === "glow") {
          const sc = fx.startScale + (fx.endScale - fx.startScale) * easeOut;
          fx.sprite.scale.set(sc, sc, 1);
          const fade =
            t < 0.14
              ? 0.72 + (t / 0.14) * 0.28
              : Math.pow(Math.max(0, 1 - (t - 0.14) / 0.86), 1.85);
          fx.sprite.material.opacity = fx.baseOpacity * fade;
        } else if (fx.kind === "rays") {
          const sc = fx.startScale + (fx.endScale - fx.startScale) * easeOut;
          fx.sprite.scale.set(sc, sc, 1);
          fx.sprite.material.rotation += fx.rotSpeed * dt;
          fx.sprite.material.opacity = fx.baseOpacity * Math.pow(Math.max(0, 1 - t), 1.7);
        } else if (fx.kind === "ring") {
          const sc = fx.startScale + (fx.endScale - fx.startScale) * easeOut;
          fx.sprite.scale.set(sc, sc, 1);
          fx.sprite.material.opacity = fx.baseOpacity * Math.pow(Math.max(0, 1 - t), 1.9);
        } else {
          const damp = Math.exp(-3.2 * dt);
          fx.vx *= damp;
          fx.vy = fx.vy * damp + 0.42 * dt;
          fx.vz *= damp;
          fx.sprite.position.x += fx.vx * dt;
          fx.sprite.position.y += fx.vy * dt;
          fx.sprite.position.z += fx.vz * dt;
          const twinkle = 0.8 + 0.25 * Math.sin(t * 20 + fx.twinklePhase);
          const sc = Math.max(
            0.01,
            (fx.startScale + (fx.endScale - fx.startScale) * easeOut) * twinkle
          );
          fx.sprite.scale.set(sc, sc, 1);
          fx.sprite.material.opacity =
            fx.baseOpacity * Math.pow(Math.max(0, 1 - t), 1.55) * (0.78 + 0.22 * twinkle);
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        p.vy -= 9.5 * dt; p.mesh.rotation.z += dt * 9;
        const sc = Math.max(0.01, 1 - p.life / p.maxLife);
        p.mesh.scale.setScalar(sc);
        if (p.life >= p.maxLife) {
          scene.remove(p.mesh);
          s.particles.splice(i, 1);
        }
      }

      s.uiSyncTimer += dt;
      if (s.uiSyncTimer >= 0.16) {
        s.uiSyncTimer = 0;
        const nextEnergy = Math.floor(s.energy);
        const nextTent = Math.ceil(s.tentHp);
        const nextScore = Math.floor(s.score);
        const nextUlt = Math.floor(s.ultimateCharge);
        const nextDanger = s.enemies.some((e) => e.hp > 0 && e.x >= 76);

        setEnergy((prev) => (prev === nextEnergy ? prev : nextEnergy));
        setTentHp((prev) => (prev === nextTent ? prev : nextTent));
        setScore((prev) => (prev === nextScore ? prev : nextScore));
        setDefeatedCount((prev) => (prev === s.defeatedCount ? prev : s.defeatedCount));
        if (isTutorialStage) {
          const ts = tutStepRef.current;
          if (ts === "collect_orb" && s.energy >= 40) {
            advanceTutStep("pick_torch");
          } else if (ts === "place_torch" && s.defenders.some((d) => d.type === "torch")) {
            s.energy = Math.max(s.energy, 30);
            setEnergy(Math.floor(s.energy));
            advanceTutStep("pick_salawat");
          } else if (ts === "place_salawat" && s.defenders.some((d) => d.type === "salawat")) {
            s.energy = Math.max(s.energy, 35);
            setEnergy(Math.floor(s.energy));
            advanceTutStep("pick_shield");
          } else if (ts === "place_shield" && s.defenders.some((d) => d.type === "shield")) {
            const upCost = getDefenderUpgradeCost(DEFENDER_CATALOG.torch.cost, 1);
            s.energy = Math.max(s.energy, upCost);
            setEnergy(Math.floor(s.energy));
            setRecycleMode(false);
            setSelectedCard("torch");
            advanceTutStep("upgrade_torch");
          } else if (ts === "upgrade_torch" && s.defenders.some((d) => d.type === "torch" && d.level >= 2)) {
            s.prepTimer = 0;
            s.spawnTimer = 0;
            s.ultimateCharge = Math.max(s.ultimateCharge, 55);
            setUltimateCharge(Math.floor(s.ultimateCharge));
            advanceTutStep("tawassul");
          }
        }
        setCoachStep((prev) => {
          if (prev === 1 && s.energy > startingSun) return 2;
          if (prev === 2 && s.defenders.length >= 1) return 3;
          if (prev === 3 && (s.defenders.some((d) => d.level >= 2) || s.defeatedCount >= 1)) return 4;
          return prev;
        });
        setUltimateCharge((prev) => (prev === nextUlt ? prev : nextUlt));
        setDangerAlert((prev) => (prev === nextDanger ? prev : nextDanger));
        const progTotal = isEndless ? 9 : mission.wavesCount;
        const progSpawned = isEndless ? s.waveSpawned : s.spawnedCount;
        const progDefeated = Math.min(progTotal, Math.max(0, progSpawned - s.enemies.length));
        const progPrep = Math.ceil(Math.max(0, s.prepTimer));
        setBattleProgress((prev) =>
          prev.prepLeft === progPrep &&
          prev.spawned === progSpawned &&
          prev.defeated === progDefeated &&
          prev.total === progTotal &&
          prev.wave === s.currentWave
            ? prev
            : {
                prepLeft: progPrep,
                spawned: progSpawned,
                defeated: progDefeated,
                total: progTotal,
                wave: s.currentWave,
              }
        );
      }

      const activePopups = damagePopupsRef.current;
      for (let pIdx = activePopups.length - 1; pIdx >= 0; pIdx--) {
        const dp = activePopups[pIdx];
        dp.life += dt;
        if (dp.life >= dp.maxLife) {
          scene.remove(dp.sprite);
          activePopups.splice(pIdx, 1);
        } else {
          dp.sprite.position.y += dp.vy * dt;
          dp.sprite.material.opacity = Math.max(0, 1 - dp.life / dp.maxLife);
        }
      }

      // انیمیشن فرود سنگ‌های آسمانی و ضربه سنگین به دشمنان
      const activeMeteors = skyMeteorsRef.current;
      if (!s.paused && activeMeteors.length > 0) {
        for (let mIdx = activeMeteors.length - 1; mIdx >= 0; mIdx--) {
          const met = activeMeteors[mIdx];
          if (met.delay > 0) {
            met.delay -= dt;
            met.mesh.visible = met.delay <= 0;
            continue;
          }
          met.mesh.visible = true;
          const trackedEnemy =
            met.targetEnemyId !== null
              ? s.enemies.find((e) => e.id === met.targetEnemyId && e.hp > 0) || null
              : null;
          if (trackedEnemy) {
            met.targetLane = trackedEnemy.lane;
            met.targetX = trackedEnemy.x;
            met.mesh.position.x = pctToWorldX(met.targetX);
            met.mesh.position.z = laneToWorldZ(met.targetLane);
          }

          met.vy -= 26 * dt;
          met.y += met.vy * dt;
          met.mesh.position.y = Math.max(0.16, met.y);
          met.mesh.rotation.x += met.rotSpeedX * dt;
          met.mesh.rotation.z += met.rotSpeedZ * dt;

          if (met.y <= 0.18) {
            const wx = met.mesh.position.x;
            const wz = met.mesh.position.z;
            spawn3DBurst(wx, 0.35, wz, 0xf97316, 14);
            spawn3DBurst(wx, 0.55, wz, 0xfde047, 8);
            spawnShockwaveRing(wx, 0.16, wz, 0xf97316, 2.8);
            s.screenShake = Math.max(s.screenShake, 0.42);

            const nowMs = performance.now();
            if (nowMs - skyMeteorSoundAtRef.current > 180) {
              skyMeteorSoundAtRef.current = nowMs;
              safiranAudio.play("boom");
            }

            for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
              const en = s.enemies[ei];
              if (en.hp <= 0) continue;
              const sameTarget = met.targetEnemyId !== null && en.id === met.targetEnemyId;
              const nearImpact = en.lane === met.targetLane && Math.abs(en.x - met.targetX) < 12;
              if (!sameTarget && !nearImpact) continue;

              const rockDmg =
                en.kind === "boss"
                  ? Math.max(900, Math.round(en.maxHp * 0.18))
                  : Math.max(450, Math.round(en.maxHp * 0.45));
              const actualDmg = sameTarget ? rockDmg : Math.round(rockDmg * 0.4);
              en.hp -= actualDmg;
              en.hitFlash = 0.35;
              en.hitColor = 0xf97316;
              en.slowTimer = Math.max(en.slowTimer, 4.0);
              spawnDamagePopup(
                pctToWorldX(en.x),
                en.kind === "boss" ? 1.45 : 1.05,
                laneToWorldZ(en.lane),
                actualDmg,
                true
              );
              detachEnemyArm(en);

              if (en.hp <= 0) {
                if (en.mesh) scene.remove(en.mesh);
                s.enemies.splice(ei, 1);
                s.defeatedCount += 1;
                s.score += en.kind === "boss" ? 400 : 50;
              }
            }

            scene.remove(met.mesh);
            activeMeteors.splice(mIdx, 1);
          }
        }
      }

      camera.position.x = baseCameraX + (s.screenShake > 0 ? (Math.random() - 0.5) * s.screenShake : 0);
      updateTentCitadel3D(citadel, s.time, dt);
      updateSanctuaryEnv3D(sacredEnv, s.time, dt);

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => {
      resizeObserver?.disconnect();
      if (waveBannerTimerRef.current !== null) {
        window.clearTimeout(waveBannerTimerRef.current);
        waveBannerTimerRef.current = null;
      }
      for (const met of skyMeteorsRef.current) {
        scene.remove(met.mesh);
      }
      skyMeteorsRef.current = [];
      for (const fx of lightDisperseRef.current) {
        scene.remove(fx.sprite);
        fx.sprite.material.dispose();
      }
      lightDisperseRef.current = [];
      if (lightDisperseTexRef.current) {
        lightDisperseTexRef.current.glow.dispose();
        lightDisperseTexRef.current.rays.dispose();
        lightDisperseTexRef.current.ring.dispose();
        lightDisperseTexRef.current = null;
      }
      if (shockBoltTexRef.current) {
        shockBoltTexRef.current.dispose();
        shockBoltTexRef.current = null;
      }
      if (shockAuraTexRef.current) {
        shockAuraTexRef.current.dispose();
        shockAuraTexRef.current = null;
      }
      if (shockSpriteCyanMatRef.current) {
        shockSpriteCyanMatRef.current.dispose();
        shockSpriteCyanMatRef.current = null;
      }
      if (shockAuraSoftMatRef.current) {
        shockAuraSoftMatRef.current.dispose();
        shockAuraSoftMatRef.current = null;
      }
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
  }, [mission.id, lanesCount, colsCount]);
  // تبدیل دقیق لمس صفحه به مختصات نرمال‌شده سه‌بعدی (NDC) حتی وقتی صفحه روی گوشی ۹۰ درجه چرخیده است
  const raycastTileAtClient = (clientX: number, clientY: number) => {
    const container = mountRef.current;
    const ctx3d = threeContextRef.current;
    if (!container || !ctx3d) return null;

    const rect = container.getBoundingClientRect();
    const stageW = container.clientWidth;
    const stageH = container.clientHeight;
    const px = isPortraitMobileRef.current
      ? ((clientY - rect.top) / Math.max(1, rect.height)) * stageW
      : clientX - rect.left;
    const py = isPortraitMobileRef.current
      ? ((rect.right - clientX) / Math.max(1, rect.width)) * stageH
      : clientY - rect.top;

    if (px < 0 || px > stageW || py < 0 || py > stageH) return null;

    const ndc = new THREE.Vector2((px / stageW) * 2 - 1, -(py / stageH) * 2 + 1);
    ctx3d.raycaster.setFromCamera(ndc, ctx3d.camera);
    const hits = ctx3d.raycaster.intersectObjects(ctx3d.tileMeshes, false);
    if (hits.length > 0) {
      const { lane, col } = hits[0].object.userData as { lane: number; col: number };
      return { lane, col };
    }
    return null;
  };

  const placeOrUpgradeAtTile = (lane: number, col: number, cardType: DefenderType) => {
    const s = simRef.current;
    const ctx3d = threeContextRef.current;
    if (!s.running || s.paused || !ctx3d) return;

    const existing = s.defenders.find((d) => d.lane === lane && d.col === col);
    if (existing) {
      if (existing.type === cardType && existing.level < 3 && cardType !== "isar") {
        const upgradeCost = getDefenderUpgradeCost(DEFENDER_CATALOG[existing.type].cost, existing.level);
        if (s.energy >= upgradeCost) {
          s.energy -= upgradeCost;
          existing.level += 1;
          existing.maxHp = Math.round(existing.maxHp * 1.45);
          existing.hp = existing.maxHp;
          if (existing.mesh) {
            ctx3d.scene.remove(existing.mesh);
            const upgradedMesh = buildDefender3DMesh(existing.type, existing.level);
            upgradedMesh.position.set(colToWorldX(col), 0.05, laneToWorldZ(lane));
            const xzScale = 1 + (existing.level - 1) * 0.025;
            const yScale = 1 + (existing.level - 1) * 0.08;
            upgradedMesh.scale.set(xzScale, yScale, xzScale);
            const upHud = createUnitHudSprite(
              `${DEFENDER_CATALOG[existing.type].name} ★${PERSIAN_DIGITS(existing.level)}`,
              existing.hp,
              existing.maxHp,
              false
            );
            upHud.position.y = 0.96;
            upgradedMesh.add(upHud);
            existing.hudSprite = upHud;
            ctx3d.scene.add(upgradedMesh);
            existing.mesh = upgradedMesh;
          }
          spawn3DBurst(colToWorldX(col), 0.5, laneToWorldZ(lane), 0xfacc15, 14);
          setEnergy(Math.floor(s.energy));
          safiranAudio.play("upgrade");
        }
      }
      return;
    }

    const spec = DEFENDER_CATALOG[cardType];
    if (s.energy < spec.cost) return;

    const permLvl = Math.max(1, heroLevelsRef.current[cardType] || 1);
    const scaledBaseMaxHp = Math.round(spec.maxHp * (1 + (permLvl - 1) * 0.15));

    s.energy -= spec.cost;
    const dMesh = buildDefender3DMesh(cardType, 1);
    dMesh.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    dMesh.position.set(colToWorldX(col), 0.05, laneToWorldZ(lane));
    const dHud = createUnitHudSprite(spec.name, scaledBaseMaxHp, scaledBaseMaxHp, false);
    dHud.position.y = 0.96;
    dMesh.add(dHud);
    ctx3d.scene.add(dMesh);

    s.defenders.push({
      id: `${lane}-${col}-${Date.now()}`,
      lane,
      col,
      type: cardType,
      level: 1,
      hp: scaledBaseMaxHp,
      maxHp: scaledBaseMaxHp,
      cooldown: cardType === "salawat" ? 3.2 : 0.25,
      recoil: 0,
      hitFlash: 0,
      fuseTimer: cardType === "isar" ? 0.35 : undefined,
      mesh: dMesh,
      hudSprite: dHud,
    });

    spawn3DBurst(colToWorldX(col), 0.45, laneToWorldZ(lane), 0xfde047, 12);
    setEnergy(Math.floor(s.energy));
    safiranAudio.play("place");
  };

  useEffect(() => {
    if (!draggingCard) return;

    const handleWindowPointerMove = (e: PointerEvent) => {
      setDragPos(mapClientToStage(e.clientX, e.clientY));
      if (threeContextRef.current) {
        threeContextRef.current.hoverTile = raycastTileAtClient(e.clientX, e.clientY);
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const cardType = draggingCardRef.current;
      draggingCardRef.current = null;
      setDraggingCard(null);
      setDragPos(null);

      if (cardType) {
        const tile = raycastTileAtClient(e.clientX, e.clientY);
        if (tile) {
          placeOrUpgradeAtTile(tile.lane, tile.col, cardType);
        }
      }
      if (threeContextRef.current) {
        threeContextRef.current.hoverTile = null;
      }
    };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
    window.addEventListener("pointercancel", handleWindowPointerUp);
    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerUp);
      window.removeEventListener("pointercancel", handleWindowPointerUp);
    };
  }, [draggingCard, lanesCount, colsCount]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    safiranAudio.unlock();
    if (!safiranMusic.isPlaying()) safiranMusic.unlockAndStart();
    const container = mountRef.current;
    const ctx3d = threeContextRef.current;
    const s = simRef.current;
    if (!container || !ctx3d || !s.running || s.paused) return;

    const rect = container.getBoundingClientRect();
    const stageW = container.clientWidth;
    const stageH = container.clientHeight;
    const px = isPortraitMobileRef.current
      ? ((e.clientY - rect.top) / Math.max(1, rect.height)) * stageW
      : e.clientX - rect.left;
    const py = isPortraitMobileRef.current
      ? ((rect.right - e.clientX) / Math.max(1, rect.width)) * stageH
      : e.clientY - rect.top;

    const ndc = new THREE.Vector2((px / stageW) * 2 - 1, -(py / stageH) * 2 + 1);
    ctx3d.raycaster.setFromCamera(ndc, ctx3d.camera);

    // ۱. ضربه و دریافت آنی گوی نور در همان نقطه لمس
    const activeOrbs = s.orbs.filter((o) => !o.collected);
    if (activeOrbs.length > 0) {
      const orbGroups = activeOrbs.map((o) => o.mesh);
      const orbHits = ctx3d.raycaster.intersectObjects(orbGroups, true);
      if (orbHits.length > 0) {
        let hitObj: THREE.Object3D | null = orbHits[0].object;
        while (hitObj && !orbGroups.includes(hitObj as THREE.Group)) {
          hitObj = hitObj.parent;
        }
        const orb = activeOrbs.find((o) => o.mesh === hitObj);
        if (orb) {
          orb.collected = true;
          orb.hitTimer = 0.32;
          orb.collectStartY = orb.mesh.position.y;
          prepareOrbFadeMaterials(orb.mesh);
          const pos = orb.mesh.position;
          s.energy = Math.min(650, s.energy + orb.value);
          spawnLightDisperseFX(pos.x, pos.y, pos.z);
          spawnEnergyGainPopup(pos.x, pos.y + 0.24, pos.z, orb.value);
          safiranAudio.play("place");
          if (isTutorialStage && tutStepRef.current === "collect_orb") {
            s.energy = Math.max(s.energy, 40);
            advanceTutStep("pick_torch");
          }
          setEnergy(Math.floor(s.energy));
          return;
        }
      }
    }

    // ۳. کاشت یا ارتقا/بازیافت روی کاشی سه‌بعدی
    const tile = raycastTileAtClient(e.clientX, e.clientY);
    if (!tile) return;

    if (recycleMode) {
      const idx = s.defenders.findIndex((d) => d.lane === tile.lane && d.col === tile.col);
      if (idx !== -1) {
        const existing = s.defenders[idx];
        const refund = Math.max(5, Math.round((DEFENDER_CATALOG[existing.type].cost * 0.7 * existing.level) / 5) * 5);
        if (existing.mesh) ctx3d.scene.remove(existing.mesh);
        s.defenders.splice(idx, 1);
        s.energy = Math.min(450, s.energy + refund);
        setEnergy(Math.floor(s.energy));
        safiranAudio.play("place");
      }
      setRecycleMode(false);
      return;
    }

    const existingAtTile = s.defenders.find((d) => d.lane === tile.lane && d.col === tile.col && d.hp > 0);
    if (existingAtTile) {
      const spec = DEFENDER_CATALOG[existingAtTile.type];
      if (existingAtTile.type === "isar" || existingAtTile.level >= 3) {
        showUpgradeHint(`🌟 ${spec.name} در حداکثر سطح (${PERSIAN_DIGITS(existingAtTile.level)}) است`, "max", 1300);
        safiranAudio.play("place");
        return;
      }

      const upgradeCost = getDefenderUpgradeCost(spec.cost, existingAtTile.level);
      if (s.energy < upgradeCost) {
        showUpgradeHint(
          `✨ برای ارتقای ${spec.name} به سطح ${PERSIAN_DIGITS(existingAtTile.level + 1)} به ${PERSIAN_DIGITS(upgradeCost)} انرژی نیاز داری`,
          "lack",
          1600
        );
        return;
      }

      s.energy -= upgradeCost;
      existingAtTile.level += 1;
      existingAtTile.maxHp = Math.round(existingAtTile.maxHp * 1.45);
      existingAtTile.hp = existingAtTile.maxHp;

      if (existingAtTile.mesh) {
        ctx3d.scene.remove(existingAtTile.mesh);
        const upgradedMesh = buildDefender3DMesh(existingAtTile.type, existingAtTile.level);
        upgradedMesh.position.set(colToWorldX(existingAtTile.col), 0.05, laneToWorldZ(existingAtTile.lane));
        const xzScale = 1 + (existingAtTile.level - 1) * 0.025;
        const yScale = 1 + (existingAtTile.level - 1) * 0.08;
        upgradedMesh.scale.set(xzScale, yScale, xzScale);
        const upHud = createUnitHudSprite(
          `${spec.name} ★${PERSIAN_DIGITS(existingAtTile.level)}`,
          existingAtTile.hp,
          existingAtTile.maxHp,
          false
        );
        upHud.position.y = 0.96;
        upgradedMesh.add(upHud);
        existingAtTile.hudSprite = upHud;
        ctx3d.scene.add(upgradedMesh);
        existingAtTile.mesh = upgradedMesh;
      }

      spawn3DBurst(colToWorldX(existingAtTile.col), 0.55, laneToWorldZ(existingAtTile.lane), 0xfacc15, 14);
      spawnShockwaveRing(colToWorldX(existingAtTile.col), 0.12, laneToWorldZ(existingAtTile.lane), 0x38bdf8, 2.6);
      setEnergy(Math.floor(s.energy));
      safiranAudio.play("upgrade");
      showUpgradeHint(
        `⬆️ ${spec.name} به سطح ${PERSIAN_DIGITS(existingAtTile.level)} ارتقا یافت!`,
        "done",
        1500
      );
      return;
    }

    placeOrUpgradeAtTile(tile.lane, tile.col, selectedCard);
  };

    const triggerShieldRepair = () => {
    const s = simRef.current;
    if (!s.running || s.paused || s.ultimateCharge < 50) return;

    s.ultimateCharge = Math.max(0, s.ultimateCharge - 50);
    s.screenShake = 0.16;
    s.tentHp = Math.min(100, s.tentHp + 20);
    if (isTutorialStage && tutStepRef.current === "tawassul") {
      s.ultimateCharge = 100;
      s.prepTimer = 0;
      s.spawnTimer = 0;
      advanceTutStep("earthquake");
    }
    setUltimateCharge(Math.floor(s.ultimateCharge));
    safiranAudio.play("upgrade");

    for (const def of s.defenders) {
      def.hp = Math.min(def.maxHp, def.hp + Math.round(def.maxHp * 0.45));
      def.hitFlash = 0.35;
    }
    for (const en of s.enemies) {
      en.slowTimer = Math.max(en.slowTimer, 2.0);
    }
  };

  const triggerNoorUltimate = () => {
    const s = simRef.current;
    const ctx3d = threeContextRef.current;
    if (!s.running || s.paused || !ctx3d || s.ultimateCharge < 100) return;

    if (s.enemies.length === 0) {
      showUpgradeHint("الان دشمنی توی زمین نیست!", "lack", 1300);
      return;
    }

    s.ultimateCharge = 0;
    s.screenShake = 0.72;
    setUltimateCharge(0);
    safiranAudio.play("boom");
    if (isTutorialStage && tutStepRef.current === "earthquake") {
      advanceTutStep("finish_fight");
    }

    setWaveBanner({
      title: "☄️ زمین‌لرزه و بارش سنگ!",
      subtitle: "همه‌ی دشمنان ضربه سنگین خوردند و عقب پرت شدند!",
      tone: "wave",
    });
    if (waveBannerTimerRef.current !== null) {
      window.clearTimeout(waveBannerTimerRef.current);
    }
    waveBannerTimerRef.current = window.setTimeout(() => {
      setWaveBanner(null);
      waveBannerTimerRef.current = null;
    }, 2600);

    // موج لرزه در کف همه‌ی ردیف‌ها
    for (let l = 0; l < lanesCount; l++) {
      spawnShockwaveRing(pctToWorldX(50), 0.14, laneToWorldZ(l), 0xfde047, 5.2);
      spawnShockwaveRing(pctToWorldX(25), 0.14, laneToWorldZ(l), 0xf97316, 4.2);
    }

    const targetSnapshots: Array<{ id: number; lane: number; x: number }> = [];
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const en = s.enemies[i];
      if (en.kind === "naomidi" && (en.stoneShield || 0) > 0) {
        en.stoneShield = 0;
      }
      const quakeDmg =
        en.kind === "boss"
          ? Math.max(600, Math.round(en.maxHp * 0.15))
          : Math.max(300, Math.round(en.maxHp * 0.30));
      en.hp -= quakeDmg;
      en.slowTimer = Math.max(en.slowTimer, 5.0);
      en.hitFlash = 0.4;
      en.hitColor = 0xf97316;
      if (en.x > 4) {
        en.x = Math.max(4, en.x - (en.kind === "boss" ? 9 : 18));
      }
      spawnDamagePopup(
        pctToWorldX(en.x),
        en.kind === "boss" ? 1.4 : 0.95,
        laneToWorldZ(en.lane),
        quakeDmg,
        true
      );
      spawn3DBurst(pctToWorldX(en.x), 0.45, laneToWorldZ(en.lane), 0xfde047, 10);
      if (en.hp <= 0) {
        if (en.mesh) ctx3d.scene.remove(en.mesh);
        s.enemies.splice(i, 1);
        s.defeatedCount += 1;
        s.score += en.kind === "boss" ? 400 : 50;
      } else {
        targetSnapshots.push({ id: en.id, lane: en.lane, x: en.x });
      }
    }

    if (!skyMeteorGeoRef.current) {
      skyMeteorGeoRef.current = new THREE.DodecahedronGeometry(0.28, 0);
    }
    if (!skyMeteorMatRef.current) {
      skyMeteorMatRef.current = new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0xf97316,
        emissiveIntensity: 0.75,
        roughness: 0.55,
        metalness: 0.25,
      });
    }

    const spawnStone = (targetEnemyId: number | null, lane: number, xPct: number, delay: number) => {
      const mesh = new THREE.Mesh(skyMeteorGeoRef.current!, skyMeteorMatRef.current!);
      mesh.scale.setScalar(0.85 + Math.random() * 0.55);
      const startY = 6.2 + Math.random() * 2.2;
      mesh.position.set(pctToWorldX(xPct), startY, laneToWorldZ(lane));
      mesh.visible = delay <= 0;
      ctx3d.scene.add(mesh);
      skyMeteorsRef.current.push({
        mesh,
        targetEnemyId,
        targetLane: lane,
        targetX: xPct,
        y: startY,
        vy: -(2.5 + Math.random() * 1.5),
        delay,
        rotSpeedX: 3 + Math.random() * 4,
        rotSpeedZ: 2.5 + Math.random() * 3.5,
      });
    };

    targetSnapshots.forEach((snap, idx) => {
      spawnStone(snap.id, snap.lane, snap.x, Math.min(0.75, idx * 0.1));
    });
    const totalExtras = Math.max(4, Math.min(10, 12 - targetSnapshots.length));
    for (let k = 0; k < totalExtras; k++) {
      const rLane = Math.floor(Math.random() * lanesCount);
      const rX = 14 + Math.random() * 68;
      spawnStone(null, rLane, rX, 0.08 + k * 0.11);
    }

    setDefeatedCount(s.defeatedCount);
    setCoachStep((prev) => {
      if (prev === 1 && s.energy > startingSun) return 2;
      if (prev === 2 && s.defenders.length >= 1) return 3;
      if (prev === 3 && (s.defenders.some((d) => d.level >= 2) || s.defeatedCount >= 1)) return 4;
      return prev;
    });
    setScore(Math.floor(s.score));
  };

  const handleStartBattleFromStory = () => {
    setShowStoryIntro(false);
    simRef.current.paused = false;
    safiranAudio.play("place");
  };

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040a] text-slate-100 select-none overflow-hidden">
      <div
        style={
          isPortraitMobile
            ? {
                position: "fixed",
                top: 0,
                left: `${viewportSize.w}px`,
                width: `${viewportSize.h}px`,
                height: `${viewportSize.w}px`,
                transform: "rotate(90deg)",
                transformOrigin: "top left",
              }
            : undefined
        }
        className="relative h-full w-full overflow-hidden bg-[#050814]"
      >
        {showStoryIntro && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md">
            <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-[#13224a] to-[#080d22] p-4 text-right shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                  {mission.season} {" • مرحله "} {PERSIAN_DIGITS(mission.id)}
                </span>
                <span className="text-[10px] font-bold text-cyan-300">
                  {"فرمانده: "} {mission.bossName}
                </span>
              </div>

              <div className="space-y-1 border-b border-white/10 pb-2.5">
                <h2 className="text-sm sm:text-base font-black text-white">{mission.title}</h2>
                <p className="text-[11px] leading-5 text-slate-300">{mission.dossierStory}</p>
              </div>

              {newlyUnlockedType && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/40 bg-emerald-950/35 p-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-black/40">
                    <DefenderSvg type={newlyUnlockedType} level={2} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-emerald-300">
                      {"✨ نیروی جدید آزاد شد:"}
                    </span>
                    <h3 className="text-xs font-black text-white">
                      {DEFENDER_CATALOG[newlyUnlockedType].name}
                    </h3>
                    <p className="text-[10px] text-slate-300">
                      {DEFENDER_CATALOG[newlyUnlockedType].shortTip}
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3 text-right space-y-1.5 text-slate-800">
                <div className="text-xs font-black text-sky-800">
                  {"👴 بابا دانا • چطوری بازی کنیم؟"}
                </div>
                <p className="text-[11px] leading-5 text-slate-700">
                  {"دشمن‌ها از سمت چپ میان تا به خیمه عهد (سمت راست) برسن! تو باید با نیروهات توی مسیرشون جلوشون رو بگیری:"}
                </p>
                <ul className="space-y-1 text-[11px] font-bold text-slate-700 pr-3 list-disc">
                  <li>{"گوی‌های نور طلایی (✨) را که از آسمان می‌بارند لمس کن تا انرژی بگیری."}</li>
                  <li>{"از نوار پایین صفحه، کارت «یاد خدا» یا «گل صلوات» را بردار و در خانه‌های سبز بکار."}</li>
                  <li>{"با زدن دوباره روی هر برج، سطح و قدرت شلیکش را ارتقا بده!"}</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={handleStartBattleFromStory}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-110"
              >
                {"شروع دفاع از آرمان‌شهر ◄"}
              </button>
            </div>
          </div>
        )}

        {!showStoryIntro && (coachStep > 0 || sageAlert || battleHelpOpen) && (() => {
          const activeHelpTopic = battleHelpTopicId
            ? BATTLE_HELP_DIALOGUES.find((t) => t.id === battleHelpTopicId) || null
            : null;
          const activeCoach =
            coachStep > 0
              ? BATTLE_COACH_DIALOGUES[Math.min(BATTLE_COACH_DIALOGUES.length - 1, Math.max(0, coachStep - 1))]
              : null;

          const finishCoach = () => {
            stage1CoachCompletedRef.current = true;
            setCoachStep(0);
            try {
              window.localStorage.setItem(BATTLE_COACH_DONE_KEY, "1");
              window.localStorage.setItem("noora_safiran_sage_guided_v4", "1");
            } catch {}
            if (!seenEnemyKindsRef.current["ghofl"]) {
              seenEnemyKindsRef.current["ghofl"] = true;
              enqueueOneTimeSageAlert(
                "enemy_ghofl",
                "بابا دانا و مهدیار • دشمن جدید!",
                ENEMY_UNLOCK_GUIDES.ghofl,
                false,
                { kind: "enemy", id: "ghofl" }
              );
            }
          };

          const closeHelp = () => {
            setBattleHelpOpen(false);
            setBattleHelpTopicId(null);
            if (!sageAlert && coachStep === 0) {
              simRef.current.paused = false;
            }
          };

          if (battleHelpOpen && !sageAlert) {
            return (
              <SageGuideOverlay
                compact
                backdrop
                centered
                minimized={false}
                onDismiss={closeHelp}
                sceneKey={activeHelpTopic ? `help_${activeHelpTopic.id}` : "help_menu"}
                dialogueLines={activeHelpTopic ? activeHelpTopic.lines : undefined}
                badge={activeHelpTopic ? `${activeHelpTopic.icon} کمک سریع` : "کمک سریع وسط نبرد"}
                title={activeHelpTopic ? activeHelpTopic.title : "کجاش یادت رفت؟ روی همون بزن!"}
                message={
                  activeHelpTopic
                    ? activeHelpTopic.text
                    : "بازی رو برات نگه داشتیم! هر سؤالی داری بزن تا مهدیار و من جواب بدیم."
                }
                tip={activeHelpTopic ? activeHelpTopic.tip : undefined}
                actionLabel={activeHelpTopic ? "فهمیدم! ادامه بازی ◄" : "ادامه بازی ◄"}
                onAction={closeHelp}
                secondaryLabel={activeHelpTopic ? "► بقیه سؤال‌ها" : undefined}
                onSecondary={activeHelpTopic ? () => setBattleHelpTopicId(null) : undefined}
                extraContent={
                  !activeHelpTopic ? (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-1 gap-1">
                        {BATTLE_HELP_DIALOGUES.map((tp) => (
                          <button
                            key={tp.id}
                            type="button"
                            onClick={() => setBattleHelpTopicId(tp.id)}
                            className="rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-right text-[10.5px] font-black text-slate-800 transition hover:bg-amber-100 active:scale-[0.99]"
                          >
                            {tp.icon} {tp.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBattleHelpOpen(false);
                          setBattleHelpTopicId(null);
                          setSageMinimized(false);
                          setCoachStep(1);
                        }}
                        className="w-full rounded-xl bg-amber-400 py-1.5 text-[10.5px] font-black text-slate-950 shadow-2xs active:scale-95"
                      >
                        {"🎭 آموزش ۶ قدمی مهدیار و بابا دانا از اول"}
                      </button>
                    </div>
                  ) : null
                }
              />
            );
          }

          const alertLines =
            sageAlert?.targetKind === "defender" &&
            sageAlert.targetId &&
            sageAlert.targetId in DEFENDER_DIALOGUES
              ? DEFENDER_DIALOGUES[sageAlert.targetId as DefenderType]
              : sageAlert?.targetKind === "enemy" &&
                sageAlert.targetId &&
                sageAlert.targetId in ENEMY_DIALOGUES
              ? ENEMY_DIALOGUES[sageAlert.targetId as EnemyKind]
              : undefined;

          return (
            <SageGuideOverlay
              compact
              backdrop
              centered
              targetPoint={sageAlert ? sageTargetPoint : coachStep <= 3 ? sageTargetPoint : null}
              minimized={sageMinimized}
              minimizedLabel="بابا دانا"
              minimizedClassName="fixed bottom-[68px] sm:bottom-[80px] left-2 z-[65] flex items-center gap-1.5 rounded-2xl border-2 border-amber-400 bg-[#fffdf8]/98 px-2 py-1 shadow-xl ring-2 ring-amber-300/60 transition hover:scale-105 active:scale-95"
              onRestore={() => setSageMinimized(false)}
              onDismiss={() => {
                if (sageAlert) {
                  dismissCurrentSageAlert();
                } else {
                  setSageMinimized(true);
                  simRef.current.paused = false;
                }
              }}
              sceneKey={sageAlert ? `alert_${sageAlert.key}` : `coach_${coachStep}`}
              dialogueLines={sageAlert ? alertLines : activeCoach?.lines}
              badge={sageAlert ? sageAlert.badge : activeCoach ? activeCoach.badge : "بابا دانا و مهدیار"}
              stepLabel={!sageAlert && activeCoach ? `${PERSIAN_DIGITS(coachStep)} از ${PERSIAN_DIGITS(BATTLE_COACH_DIALOGUES.length)}` : undefined}
              title={!sageAlert && activeCoach ? `${activeCoach.icon} ${activeCoach.title}` : undefined}
              message={sageAlert ? sageAlert.message : activeCoach ? activeCoach.text : ""}
              tip={!sageAlert && activeCoach ? activeCoach.tip : undefined}
              actionLabel={
                sageAlert
                  ? "فهمیدم! ◄"
                  : coachStep < BATTLE_COACH_DIALOGUES.length
                  ? "قدم بعدی ◄"
                  : "بزن بریم بازی! ◄"
              }
              onAction={() => {
                if (sageAlert) {
                  dismissCurrentSageAlert();
                } else if (coachStep >= BATTLE_COACH_DIALOGUES.length) {
                  finishCoach();
                } else {
                  setCoachStep((c) => c + 1);
                }
              }}
              secondaryLabel={
                !sageAlert && coachStep > 1
                  ? "► قدم قبل"
                  : !sageAlert && coachStep === 1
                  ? "الان بازی کنم"
                  : undefined
              }
              onSecondary={
                !sageAlert && coachStep > 1
                  ? () => setCoachStep((c) => Math.max(1, c - 1))
                  : !sageAlert && coachStep === 1
                  ? () => {
                      setSageMinimized(true);
                      simRef.current.paused = false;
                    }
                  : undefined
              }
            />
          );
        })()}

        {/* بوم سه‌بعدی تمام‌صفحه WebGL / Three.js */}
        <div
          ref={mountRef}
          onPointerDown={handleStagePointerDown}
          className="absolute inset-0 z-0 h-full w-full overflow-hidden cursor-pointer touch-none"
        />

        {/* نوار وضعیت شناور و خوانا در بالای صفحه (انرژی، خیمه، موج، امتیاز و کنترل‌ها) */}
        <div className="pointer-events-none absolute top-1.5 sm:top-2.5 inset-x-2 sm:inset-x-3 z-20 flex items-center justify-between gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 min-w-0">
            <span className="rounded-xl border-2 border-amber-300/80 bg-slate-950/70 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-sm font-black text-amber-200 shadow-md tabular-nums shrink-0">
              {"✨"}{PERSIAN_DIGITS(energy)}
            </span>
            <span
              className={`rounded-xl border-2 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-sm font-black shadow-md tabular-nums shrink-0 ${
                tentHp <= 35
                  ? "border-rose-300 bg-rose-600/90 text-white animate-pulse"
                  : "border-emerald-300/80 bg-slate-950/70 text-emerald-200"
              }`}
            >
              {"⛺"}{PERSIAN_DIGITS(tentHp)}{"٪"}
            </span>
            <span className="rounded-xl border border-sky-300/70 bg-slate-950/65 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-black text-sky-100 shadow-md tabular-nums shrink-0">
              {isEndless ? `موج ${PERSIAN_DIGITS(currentWave)}` : `${PERSIAN_DIGITS(defeatedCount)}/${PERSIAN_DIGITS(mission.wavesCount)}`}
            </span>
            <span className="rounded-xl border-2 border-amber-300/95 bg-gradient-to-l from-amber-500/35 via-amber-900/55 to-slate-950/80 px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[11.5px] sm:text-sm font-black text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.35)] tabular-nums whitespace-nowrap">
              <span className="hidden sm:inline">{"⭐ امتیاز "}</span>
              <span className="sm:hidden">{"⭐"}</span>
              {PERSIAN_DIGITS(score)}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = gameSpeed === 1 ? 2 : 1;
                setGameSpeed(next);
                gameSpeedRef.current = next;
              }}
              className={`rounded-xl border px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-black shadow-md transition ${
                gameSpeed === 2
                  ? "border-amber-200 bg-amber-400 text-slate-950"
                  : "border-white/30 bg-slate-950/65 text-white"
              }`}
            >
              {gameSpeed === 2 ? "⏩ ۲×" : "▶ ۱×"}
            </button>

            <button
              type="button"
              onClick={() => {
                hasActiveModalRef.current = true;
                simRef.current.paused = true;
                setSageMinimized(false);
                setBattleHelpTopicId(null);
                setBattleHelpOpen(true);
              }}
              className="rounded-xl border border-amber-200 bg-amber-400/95 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-black text-slate-950 shadow-md whitespace-nowrap active:scale-95"
            >
              {"👴 راهنما"}
            </button>

            <button
              type="button"
              aria-label="توقف بازی"
              onClick={() => {
                hasActiveModalRef.current = true;
                simRef.current.paused = true;
                setPauseModalMode("pause");
              }}
              className="rounded-xl border border-amber-300/60 bg-slate-950/65 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-black text-amber-200 shadow-md transition active:scale-95"
            >
              {"⏸"}
            </button>

            <button
              type="button"
              aria-label="خروج از بازی"
              onClick={() => {
                hasActiveModalRef.current = true;
                simRef.current.paused = true;
                setPauseModalMode("exit");
              }}
              className="rounded-xl border border-white/30 bg-slate-950/65 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-black text-white shadow-md transition active:scale-95"
            >
              {"✕"}
            </button>
          </div>
        </div>

        {waveBanner && (
          <div
            dir="rtl"
            className="pointer-events-none absolute top-11 sm:top-14 left-1/2 z-30 w-[92%] max-w-[360px] sm:max-w-[440px] -translate-x-1/2"
          >
            <div
              className={`flex flex-col items-center justify-center rounded-2xl border-2 px-4 py-2 text-center shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-xs animate-pulse ${
                waveBanner.tone === "boss"
                  ? "border-amber-300 bg-gradient-to-l from-purple-900/95 via-rose-800/95 to-purple-900/95 text-amber-100"
                  : "border-amber-300/95 bg-gradient-to-l from-rose-700/92 via-orange-600/92 to-rose-700/92 text-white"
              }`}
            >
              <span className="text-xs sm:text-base font-black tracking-tight drop-shadow">
                {waveBanner.title}
              </span>
              <span className="mt-0.5 text-[10.5px] sm:text-xs font-bold text-amber-100">
                {waveBanner.subtitle}
              </span>
            </div>
          </div>
        )}

        {dangerAlert && !waveBanner && (
          <div className="pointer-events-none absolute top-11 sm:top-14 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-rose-300/80 bg-rose-600/90 px-3 py-0.5 text-[10px] sm:text-xs font-black text-white shadow-lg animate-pulse">
            {"⚠️ خطر نزدیک شدن دشمن به خیمه عهد!"}
          </div>
        )}

        {/* Compact battle progress bar tucked in bottom-right corner */}
        <div
          dir="rtl"
          className="pointer-events-none absolute bottom-[78px] sm:bottom-[94px] right-2 sm:right-3 z-20 flex w-[156px] sm:w-[205px] flex-col items-end"
        >
          {(() => {
            const isPrep = battleProgress.prepLeft > 0;
            const totalCount = Math.max(1, battleProgress.total);
            const pct = isPrep
              ? 0
              : Math.max(
                  0,
                  Math.min(100, Math.round((battleProgress.defeated / totalCount) * 100))
                );
            const reachedVictory = !isPrep && pct >= 100;
            const runnerRightPct = reachedVictory ? 98 : Math.min(94, pct);

            return (
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="relative h-6 w-full rounded-full border border-amber-200/25 bg-slate-950/45 shadow-md backdrop-blur-xs select-none"
              >
                <div className="absolute left-3.5 right-2.5 top-1/2 h-2 -translate-y-1/2 rounded-full border border-amber-200/40 bg-slate-950/75 p-[1px]">
                  <div className="relative h-full w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-emerald-500 via-emerald-300 to-amber-300 transition-all duration-500 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                    {battleProgress.total > 1 && battleProgress.total <= 12 && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-evenly">
                        {Array.from({ length: battleProgress.total - 1 }, (_, idx) => (
                          <span key={idx} className="h-full w-px bg-slate-950/45" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <span className="absolute right-1.5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border border-amber-200/70 bg-emerald-500/90 shadow-[0_0_5px_rgba(52,211,153,0.7)]" />

                <div
                  className={`absolute left-0.5 top-1/2 -translate-y-[66%] transition-transform duration-300 ${
                    reachedVictory ? "scale-110" : "scale-100"
                  }`}
                >
                  <svg
                    width="16"
                    height="19"
                    viewBox="0 0 24 28"
                    fill="none"
                    className={
                      reachedVictory
                        ? "drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]"
                        : "drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]"
                    }
                    aria-hidden="true"
                  >
                    <ellipse cx="6" cy="24.5" rx="4.2" ry="1.8" fill="#0f172a" fillOpacity="0.65" />
                    <rect
                      x="5"
                      y="4"
                      width="2.2"
                      height="20.5"
                      rx="1.1"
                      fill="#fde68a"
                      stroke="#78350f"
                      strokeWidth="0.6"
                    />
                    <circle cx="6.1" cy="3.5" r="1.8" fill="#f59e0b" stroke="#fef3c7" strokeWidth="0.6" />
                    <g>
                      <animateTransform
                        attributeName="transform"
                        type="rotate"
                        values={
                          reachedVictory
                            ? "-5 6 7;8 6 7;-5 6 7"
                            : "-2 6 7;4 6 7;-2 6 7"
                        }
                        dur={reachedVictory ? "1.1s" : "2.4s"}
                        repeatCount="indefinite"
                      />
                      <path
                        d="M7.2 5.2 C11.5 4.2, 15.2 6.8, 21.5 5.4 L19.2 9.4 L21.8 13.4 C15.2 14.2, 11.4 11.8, 7.2 13.2 Z"
                        fill={reachedVictory ? "#fbbf24" : "#10b981"}
                        stroke={reachedVictory ? "#fef3c7" : "#a7f3d0"}
                        strokeWidth="0.9"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M13.5 7.4 L14.2 8.9 L15.8 9.1 L14.6 10.2 L14.9 11.8 L13.5 11 L12.1 11.8 L12.4 10.2 L11.2 9.1 L12.8 8.9 Z"
                        fill={reachedVictory ? "#78350f" : "#fef08a"}
                      />
                    </g>
                  </svg>
                </div>

                <div className="pointer-events-none absolute left-3.5 right-2.5 top-1/2 h-0">
                  <div
                    className="absolute top-0 transition-all duration-500 ease-out"
                    style={{
                      right: `${runnerRightPct}%`,
                      transform: "translate(50%, -50%)",
                    }}
                  >
                    {(isPrep || reachedVictory) && (
                      <span
                        className={`absolute -inset-1 rounded-full animate-ping ${
                          reachedVictory
                            ? "border border-amber-300"
                            : "border border-amber-300/70"
                        }`}
                      />
                    )}
                    <div
                      className={`relative flex h-4 w-4 items-center justify-center rounded-full border shadow ${
                        reachedVictory
                          ? "border-amber-200 bg-amber-500"
                          : isPrep
                          ? "border-amber-300 bg-slate-900/95"
                          : "border-emerald-300 bg-slate-900/95"
                      }`}
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="10.5" cy="5.8" r="2.9" fill="#fef08a" />
                        <path d="M12.4 9.2 Q16.8 8.4 19.6 10.6 Q16.6 12 12.6 11.4 Z" fill="#34d399" />
                        <path d="M11 9 L9.5 14.4" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
                        <path d="M9.6 14.3 L6.8 17.6 L7.8 20.2" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
                        <path d="M9.9 14.3 L13.8 16.8 L16.4 18.7" stroke="#fde68a" strokeWidth="2.4" strokeLinecap="round" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
        {/* پنل بزرگ و خوانای شارژ نور، توسل و یا صاحب‌الزمان (پایین-راست) */}
        <div
          dir="rtl"
          className="pointer-events-auto absolute bottom-1.5 sm:bottom-2.5 right-1.5 sm:right-3 z-20 flex flex-col gap-1 rounded-2xl border-2 border-amber-300/75 bg-slate-950/82 p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-xs"
        >
          <div className="flex items-center gap-1.5 px-0.5">
            <span className="text-[9.5px] sm:text-[11px] font-black text-amber-200 whitespace-nowrap">
              {"شارژ نور"}
            </span>
            <div className="relative h-2.5 sm:h-3 flex-1 min-w-[62px] sm:min-w-[90px] overflow-hidden rounded-full border border-white/25 bg-slate-800/90">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  ultimateCharge >= 100
                    ? "bg-gradient-to-l from-amber-300 via-yellow-200 to-emerald-400 animate-pulse"
                    : ultimateCharge >= 50
                    ? "bg-gradient-to-l from-sky-400 to-emerald-400"
                    : "bg-gradient-to-l from-amber-500 to-amber-300"
                }`}
                style={{ width: `${Math.min(100, Math.max(0, ultimateCharge))}%` }}
              />
              <span className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-white/80" />
            </div>
            <span className="text-[10.5px] sm:text-xs font-black text-white tabular-nums">
              {PERSIAN_DIGITS(ultimateCharge)}{"٪"}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              ref={tawassulBtnRef}
              disabled={ultimateCharge < 50}
              onClick={triggerShieldRepair}
              title="احیای جان مدافعان و خیمه (۵۰٪ شارژ)"
              className={`flex min-w-[68px] sm:min-w-[90px] flex-col items-center justify-center rounded-xl border-2 px-2 sm:px-3 py-1 sm:py-1.5 text-center shadow-md transition ${
                ultimateCharge >= 50
                  ? "border-sky-200 bg-gradient-to-b from-sky-400 to-teal-600 text-white shadow-[0_0_16px_rgba(56,189,248,0.65)] active:scale-95"
                  : "border-white/20 bg-slate-900/75 text-slate-300 opacity-75"
              }`}
            >
              <span className="text-[11px] sm:text-sm font-black leading-tight whitespace-nowrap">
                {"🕌 توسل"}
              </span>
              <span className="text-[9px] sm:text-[10px] font-bold opacity-90 tabular-nums">
                {ultimateCharge >= 50 ? "آماده!" : "۵۰٪"}
              </span>
            </button>

            <button
              type="button"
              ref={ultimateBtnRef}
              disabled={ultimateCharge < 100}
              onClick={triggerNoorUltimate}
              title="زمین‌لرزه و بارش سنگ روی همه‌ی دشمنان (۱۰۰٪ شارژ)"
              className={`flex min-w-[82px] sm:min-w-[112px] flex-col items-center justify-center rounded-xl border-2 px-2 sm:px-3 py-1 sm:py-1.5 text-center shadow-md transition ${
                ultimateCharge >= 100
                  ? "border-amber-200 bg-gradient-to-b from-amber-300 via-amber-400 to-emerald-600 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.85)] animate-pulse active:scale-95"
                  : "border-white/20 bg-slate-900/75 text-slate-200 opacity-80"
              }`}
            >
              <span className="text-[11px] sm:text-sm font-black leading-tight whitespace-nowrap">
                {ultimateCharge >= 100 ? "☄️ لرزه و سنگ!" : "☄️ سنگ‌باران"}
              </span>
              <span className="text-[9px] sm:text-[10px] font-bold opacity-90 tabular-nums">
                {ultimateCharge >= 100 ? "بزن روش!" : "۱۰۰٪"}
              </span>
            </button>
          </div>
        </div>

        {upgradeHint && (
          <div
            dir="rtl"
            className={`pointer-events-none absolute bottom-16 sm:bottom-20 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border px-3.5 py-1 text-[10.5px] sm:text-xs font-black shadow-lg transition-all ${
              upgradeHint.tone === "done"
                ? "border-amber-300 bg-emerald-600/95 text-white"
                : upgradeHint.tone === "max"
                ? "border-amber-300/80 bg-slate-900/90 text-amber-300"
                : "border-rose-300/80 bg-slate-900/90 text-amber-200"
            }`}
          >
            {upgradeHint.text}
          </div>
        )}

        {/* نوار شناور و بدون پس‌زمینه نیروهای دفاعی روی لبه پایین میدان نبرد */}
        <div className="pointer-events-none absolute bottom-1.5 sm:bottom-2.5 inset-x-0 z-20 flex items-center justify-center gap-1.5 sm:gap-2 px-2">
          {unlockedTypes.map((key) => {
            const card = DEFENDER_CATALOG[key];
            const isSelected = selectedCard === key && !recycleMode;
            const canAfford = energy >= card.cost;

            return (
              <div
                key={key}
                ref={(el) => {
                  defenderCardRefs.current[key] = el;
                }}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (!canAfford || pauseModalMode !== null) return;
                  e.preventDefault();
                  setRecycleMode(false);
                  setSelectedCard(key);
                  if (isTutorialStage) {
                    if (tutStepRef.current === "pick_torch" && key === "torch") advanceTutStep("place_torch");
                    else if (tutStepRef.current === "pick_salawat" && key === "salawat") advanceTutStep("place_salawat");
                    else if (tutStepRef.current === "pick_shield" && key === "shield") advanceTutStep("place_shield");
                  }
                  draggingCardRef.current = key;
                  setDraggingCard(key);
                  setDragPos(mapClientToStage(e.clientX, e.clientY));
                }}
                className={`pointer-events-auto flex w-14 sm:w-16 flex-col items-center justify-center rounded-2xl border px-1 py-1 text-center transition touch-none select-none ${
                  isSelected
                    ? "border-amber-300 bg-amber-500/25 shadow-[0_0_16px_rgba(251,191,36,0.55)] scale-105"
                    : canAfford
                    ? "border-white/45 bg-transparent active:scale-95"
                    : "border-white/20 bg-transparent opacity-45"
                }`}
              >
                <div className="h-6 w-6 sm:h-8 sm:w-8 flex items-center justify-center overflow-hidden">
                  <div className="scale-[0.68] sm:scale-90 origin-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]">
                    <DefenderSvg type={key} level={1} />
                  </div>
                </div>
                <span className="text-[8.5px] sm:text-[10px] font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] leading-tight truncate max-w-full">
                  {card.name}
                </span>
                <span className="mt-0.5 rounded-md bg-amber-400 px-1.5 text-[8px] sm:text-[9.5px] font-black text-slate-950 leading-tight tabular-nums shadow-xs">
                  {"✨"}{PERSIAN_DIGITS(card.cost)}
                </span>
              </div>
            );
          })}

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setRecycleMode((r) => !r)}
            className={`pointer-events-auto flex h-12 w-11 sm:h-14 sm:w-13 flex-col items-center justify-center rounded-2xl border px-1 py-1 text-[8.5px] sm:text-[10px] font-black leading-tight transition ${
              recycleMode
                ? "border-rose-300 bg-rose-600/90 text-white animate-pulse"
                : "border-white/45 bg-transparent text-white active:scale-95"
            }`}
          >
            <span className="text-xs sm:text-sm drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">{"♻"}</span>
            <span className="mt-0.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
              {recycleMode ? "لمس" : "حذف"}
            </span>
          </button>
        </div>

        {draggingCard && dragPos && (
          <div
            style={{
              left: `${dragPos.x}px`,
              top: `${dragPos.y - 26}px`,
              transform: "translate(-50%, -50%)",
            }}
            className="pointer-events-none fixed z-[60] flex flex-col items-center rounded-2xl border-2 border-amber-300 bg-[#0b132b]/90 px-2 py-1 shadow-2xl"
          >
            <DefenderSvg type={draggingCard} level={1} />
            <span className="text-[9.5px] font-black text-amber-200">
              {DEFENDER_CATALOG[draggingCard].name}
            </span>
          </div>
        )}

        {pauseModalMode && (
          <div
            dir="rtl"
            onClick={() => setPauseModalMode(null)}
            className="absolute inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-3xl border-2 border-amber-400/50 bg-gradient-to-b from-[#0B1D2E] to-[#06131E] p-5 text-center shadow-2xl space-y-4"
            >
              <div className="space-y-1.5">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-lg">
                  {pauseModalMode === "exit" ? "\uD83D\uDEAA" : "\u23F8"}
                </div>
                <h2 className="text-base font-black text-amber-400">
                  {pauseModalMode === "exit"
                    ? "\u062E\u0631\u0648\u062C \u0627\u0632 \u0646\u0628\u0631\u062F\u061F"
                    : "\u0628\u0627\u0632\u06CC \u0645\u062A\u0648\u0642\u0641 \u0634\u062F"}
                </h2>
                <p className="text-[11px] font-bold leading-5 text-slate-300">
                  {pauseModalMode === "exit"
                    ? "\u062F\u0631 \u0635\u0648\u0631\u062A \u062E\u0631\u0648\u062C\u060C \u067E\u06CC\u0634\u0631\u0641\u062A \u0647\u0645\u06CC\u0646 \u0645\u0631\u062D\u0644\u0647 \u0630\u062E\u06CC\u0631\u0647 \u0646\u0645\u06CC\u200C\u0634\u0648\u062F."
                    : "\u0646\u0628\u0631\u062F \u0645\u062A\u0648\u0642\u0641 \u0627\u0633\u062A\u061B \u0647\u0631 \u0632\u0645\u0627\u0646 \u0622\u0645\u0627\u062F\u0647 \u0628\u0648\u062F\u06CC \u0627\u062F\u0627\u0645\u0647 \u0628\u062F\u0647."}
                </p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setPauseModalMode(null)}
                  className="w-full rounded-2xl bg-gradient-to-l from-emerald-500 to-emerald-600 py-2.5 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  {"\u0627\u062F\u0627\u0645\u0647 \u0646\u0628\u0631\u062F \u25B6"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPauseModalMode(null);
                    simRef.current.running = false;
                    onExit();
                  }}
                  className="w-full rounded-2xl border border-rose-400/40 bg-rose-500/15 py-2.5 text-xs font-black text-rose-200 transition hover:bg-rose-500/25 active:scale-95"
                >
                  {"\u062E\u0631\u0648\u062C \u0628\u0647 \u0642\u0631\u0627\u0631\u06AF\u0627\u0647"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ۱. صفحه چیدن ترکیب نیروها داخل خود میدان نبرد قبل از شروع موج */}
        {showPreBattleDeck && !victoryReport && (
          <div
            dir="rtl"
            className="fixed inset-0 z-[72] flex items-center justify-center bg-slate-950/72 p-2 sm:p-4 backdrop-blur-xs"
          >
            {(() => {
              const allKeys = Object.keys(DEFENDER_CATALOG) as DefenderType[];
              const currentLineup = localDeck && localDeck.length > 0 ? localDeck : defaultDeck;
              const previewKey = deckPreviewHero || currentLineup[0] || "torch";
              const previewDef = DEFENDER_CATALOG[previewKey];
              const previewUnlocked = stageAllowedTypes.includes(previewKey);

              const handleTogglePick = (key: DefenderType) => {
                setDeckPreviewHero(key);
                if (!stageAllowedTypes.includes(key)) return;
                safiranAudio.play("place");
                setLocalDeck((prev) => {
                  const base = prev && prev.length > 0 ? [...prev] : [...defaultDeck];
                  if (base.includes(key)) {
                    if (base.length <= 1) return base;
                    return base.filter((k) => k !== key);
                  }
                  if (base.length < 4) return [...base, key];
                  return [...base.slice(1), key];
                });
              };

              const handleStartBattle = () => {
                const chosen = currentLineup.slice(0, 4);
                onDeckChange?.(chosen);
                setLocalDeck(chosen);
                setShowPreBattleDeck(false);
                safiranAudio.play("upgrade");
              };

              return (
                <div className="w-full max-w-[660px] max-h-[94dvh] overflow-y-auto rounded-3xl border-2 border-amber-300/85 bg-[#0b1326]/96 p-3 sm:p-4 text-white shadow-[0_24px_64px_rgba(0,0,0,0.75)] space-y-2.5 sm:space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-amber-400/20 border border-amber-300/60 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                        {isEndless
                          ? gameMode === "daily"
                            ? "⚡ چالش امروز"
                            : "♾️ نبرد بی‌پایان"
                          : `⚔️ مرحله ${PERSIAN_DIGITS(mission.id)} • چیدمان نیروها`}
                      </span>
                      <h2 className="mt-1 text-sm sm:text-base font-black text-white truncate">
                        {isEndless ? "ترکیب خودت را قبل از شروع موج بچین" : mission.title}
                      </h2>
                    </div>
                    {!isEndless && newlyUnlockedType && (
                      <span className="rounded-xl border border-emerald-300/70 bg-emerald-500/20 px-2.5 py-1 text-[10px] font-black text-emerald-200">
                        {`✨ نیروی جدید: ${DEFENDER_CATALOG[newlyUnlockedType].name}`}
                      </span>
                    )}
                  </div>

                  {/* نوار ترکیب فعلی (تا ۴ کارت) */}
                  <div className="rounded-2xl border border-white/12 bg-white/5 p-2 space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10.5px] font-black text-amber-200">
                        {`ترکیب انتخاب‌شده (${PERSIAN_DIGITS(currentLineup.length)} از ${PERSIAN_DIGITS(Math.min(4, stageAllowedTypes.length))})`}
                      </span>
                      <span className="text-[9.5px] font-bold text-slate-300">
                        {"روی هر کارت بزن تا اضافه یا برداشته شود"}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((slotIdx) => {
                        const slotKey = currentLineup[slotIdx];
                        if (!slotKey) {
                          return (
                            <div
                              key={slotIdx}
                              className="flex h-[64px] sm:h-[72px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-slate-900/50 text-[9.5px] font-bold text-slate-500"
                            >
                              {"جای خالی"}
                            </div>
                          );
                        }
                        const info = DEFENDER_CATALOG[slotKey];
                        return (
                          <button
                            key={slotKey}
                            type="button"
                            onClick={() => handleTogglePick(slotKey)}
                            className="relative flex flex-col items-center justify-center rounded-xl border-2 border-emerald-400 bg-emerald-500/15 px-1 py-1 text-center transition hover:bg-emerald-500/25 active:scale-95"
                          >
                            {currentLineup.length > 1 && (
                              <span className="absolute top-0.5 left-1 text-[10px] font-black text-rose-300">{"×"}</span>
                            )}
                            <div className="scale-[0.76] -my-1.5">
                              <DefenderSvg type={slotKey} level={Math.min(3, heroLevelsRef.current[slotKey] || 1)} />
                            </div>
                            <span className="text-[9.5px] sm:text-[10.5px] font-black text-white truncate max-w-full">
                              {info.name}
                            </span>
                            <span className="text-[8.5px] sm:text-[9.5px] font-bold text-amber-200 tabular-nums">
                              {`✨${PERSIAN_DIGITS(info.cost)}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* فهرست کل ۷ نیروی بازی */}
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                    {allKeys.map((key) => {
                      const def = DEFENDER_CATALOG[key];
                      const isAllowed = stageAllowedTypes.includes(key);
                      const isPicked = currentLineup.includes(key);
                      const isNewHere = !isEndless && newlyUnlockedType === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleTogglePick(key)}
                          className={`relative flex flex-col items-center justify-center rounded-xl border-2 px-1 py-1.5 text-center transition ${
                            !isAllowed
                              ? "border-white/10 bg-slate-900/70 opacity-50"
                              : isPicked
                              ? "border-amber-300 bg-amber-400/20 shadow-[0_0_12px_rgba(251,191,36,0.3)]"
                              : "border-white/20 bg-white/5 hover:bg-white/10"
                          }`}
                        >
                          {isNewHere && (
                            <span className="absolute -top-1.5 -right-1 rounded-full bg-emerald-500 px-1.5 text-[7.5px] font-black text-white shadow">
                              {"جدید!"}
                            </span>
                          )}
                          {!isAllowed && (
                            <span className="absolute top-0.5 right-1 text-[9px]">{"🔒"}</span>
                          )}
                          <div className="scale-[0.72] -my-2">
                            <DefenderSvg type={key} level={Math.min(3, heroLevelsRef.current[key] || 1)} />
                          </div>
                          <span className="mt-0.5 text-[9px] sm:text-[9.5px] font-black text-white truncate max-w-full">
                            {def.name}
                          </span>
                          <span className="text-[8px] sm:text-[8.5px] font-bold text-amber-200 tabular-nums">
                            {isAllowed ? `✨${PERSIAN_DIGITS(def.cost)}` : `مرحله ${PERSIAN_DIGITS(def.unlockMission)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* توضیح کوتاه کارت انتخاب‌شده */}
                  <div className="flex items-center gap-2 rounded-xl border border-sky-300/30 bg-sky-500/10 px-3 py-1.5 text-[10px] sm:text-[11px] font-bold text-sky-100">
                    <div className="shrink-0 scale-[0.68] -my-2">
                      <DefenderSvg type={previewKey} level={1} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-black text-amber-200">{previewDef.name}</span>
                      <span className="mx-1 opacity-60">{"•"}</span>
                      <span>{previewUnlocked ? previewDef.shortTip : `در مرحله ${PERSIAN_DIGITS(previewDef.unlockMission)} باز می‌شود — ${previewDef.shortTip}`}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        simRef.current.running = false;
                        onExit();
                      }}
                      className="rounded-2xl border border-white/20 bg-white/10 py-2.5 text-xs font-black text-slate-200 transition active:scale-95"
                    >
                      {"↩ برگشت"}
                    </button>
                    <button
                      type="button"
                      disabled={currentLineup.length === 0}
                      onClick={handleStartBattle}
                      className="col-span-2 rounded-2xl bg-gradient-to-l from-emerald-500 via-emerald-400 to-amber-400 py-2.5 text-sm font-black text-slate-950 shadow-[0_6px_22px_rgba(16,185,129,0.45)] transition hover:brightness-105 active:scale-95 disabled:opacity-50"
                    >
                      {"⚔️ شروع نبرد!"}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ۲. آموزش تعاملی واقعی مرحله صفر (دیالوگ تایپ+صوت بابا دانا و مهدیار + قفل کلیک روی هدف) */}
        {isTutorialStage && !victoryReport && !pauseModalMode && (
          <TutorialSpotlight
            step={tutStep}
            getTargetRect={getTutTargetRect}
            stageRef={mountRef}
            onStartFromIntro={() => {
              simRef.current.paused = false;
              hasActiveModalRef.current = false;
              advanceTutStep("collect_orb");
            }}
            onSkipAll={() => {
              try {
                window.localStorage.setItem(TUTORIAL_STAGE_DONE_KEY, "1");
              } catch {}
              if (!victoryCommittedRef.current) {
                victoryCommittedRef.current = true;
                onCommitStoryWinRef.current?.(100);
              }
              if (onVictoryNavigateRef.current) {
                onVictoryNavigateRef.current("next", 100);
              } else {
                advanceTutStep("finish_fight");
              }
            }}
          />
        )}

        {/* ۳. گزارش برد داخل همان میدان نبرد + معرفی تصویری نیروی دفاعی جدید مرحله بعد */}
        {victoryReport && (
          <div
            data-safiran-victory-report="1"
            dir="rtl"
            className="fixed inset-0 z-[76] flex items-center justify-center bg-slate-950/76 p-2 sm:p-4 backdrop-blur-xs"
          >
            {(() => {
              const r = victoryReport;
              const nextHeroInfo = r.nextDefenderKey ? DEFENDER_CATALOG[r.nextDefenderKey] : null;
              const nextHeroLines = r.nextDefenderKey ? DEFENDER_DIALOGUES[r.nextDefenderKey] : null;
              const hpTone =
                r.tentHp >= 75
                  ? "from-emerald-400 to-teal-400 text-emerald-200"
                  : r.tentHp >= 40
                  ? "from-amber-400 to-orange-400 text-amber-200"
                  : "from-rose-400 to-orange-500 text-rose-200";

              return (
                <div className="w-full max-w-[620px] max-h-[94dvh] overflow-y-auto rounded-3xl border-2 border-amber-300 bg-[#0b1326]/96 p-3.5 sm:p-5 text-white shadow-[0_24px_64px_rgba(0,0,0,0.78)] space-y-3">
                  {/* هدر و ستاره‌های پیروزی */}
                  <div className="text-center space-y-1">
                    <div className="flex items-center justify-center gap-1.5 text-2xl sm:text-3xl">
                      {[1, 2, 3].map((st) => (
                        <span
                          key={st}
                          className={
                            st <= r.stars
                              ? "drop-shadow-[0_0_12px_rgba(251,191,36,0.9)] scale-110"
                              : "opacity-25 grayscale"
                          }
                        >
                          {"⭐"}
                        </span>
                      ))}
                    </div>
                    <h2 className="text-base sm:text-xl font-black text-amber-200">
                      {mission.id === 0
                        ? "🎓 آفرین! آموزش مرحله صفر کامل شد!"
                        : `🎉 آفرین قهرمان! مرحله ${PERSIAN_DIGITS(mission.id)} را بردی!`}
                    </h2>
                    <p className="text-[10.5px] sm:text-xs font-bold text-emerald-200">
                      {r.gemsBonus > 0
                        ? `+${PERSIAN_DIGITS(r.gemsBonus)} ✨ گوهر قرارگاه به حساب تو اضافه شد!`
                        : "تمرین دوباره با موفقیت انجام شد!"}
                    </p>
                  </div>

                  {/* کارت‌های آمار نبرد و جان خیمه عهد */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/15 bg-white/6 p-2 text-center">
                      <span className="block text-[9.5px] font-bold text-slate-300">{"⛺ جان خیمه عهد"}</span>
                      <span className={`mt-0.5 block text-lg font-black tabular-nums bg-gradient-to-l ${hpTone} bg-clip-text text-transparent`}>
                        {`${PERSIAN_DIGITS(r.tentHp)}٪`}
                      </span>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-l ${hpTone}`}
                          style={{ width: `${r.tentHp}%` }}
                        />
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/15 bg-white/6 p-2 text-center">
                      <span className="block text-[9.5px] font-bold text-slate-300">{"⚔️ دشمن شکست‌خورده"}</span>
                      <span className="mt-0.5 block text-lg font-black text-sky-200 tabular-nums">
                        {PERSIAN_DIGITS(r.defeated)}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/15 bg-white/6 p-2 text-center">
                      <span className="block text-[9.5px] font-bold text-slate-300">{"✨ نور باقی‌مانده"}</span>
                      <span className="mt-0.5 block text-lg font-black text-amber-200 tabular-nums">
                        {PERSIAN_DIGITS(r.energyLeft)}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-amber-300/40 bg-amber-500/12 p-2 text-center">
                      <span className="block text-[9.5px] font-bold text-amber-200">{"⭐ امتیاز کل"}</span>
                      <span className="mt-0.5 block text-lg font-black text-white tabular-nums">
                        {PERSIAN_DIGITS(r.totalScore)}
                      </span>
                      <span className="block text-[8.5px] font-bold text-emerald-300 tabular-nums">
                        {`(${PERSIAN_DIGITS(r.bonusScore)}+ پاداش)`}
                      </span>
                    </div>
                  </div>

                  {/* معرفی تصویری نیروی دفاعی جدید مرحله بعد با بابا دانا و مهدیار */}
                  {r.nextDefenderKey && nextHeroInfo && (
                    <div className="rounded-2xl border-2 border-emerald-300/80 bg-gradient-to-l from-emerald-900/55 via-teal-900/45 to-slate-900/75 p-2.5 sm:p-3 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-300/80 bg-slate-950/75 shadow-inner">
                          <div className="scale-[1.12]">
                            <DefenderSvg type={r.nextDefenderKey} level={1} />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="inline-block rounded-full bg-amber-400 px-2 py-0.5 text-[9.5px] font-black text-slate-950">
                            {mission.id === 0
                              ? "🛡️ اولین نیروی تو در مرحله ۱"
                              : `🔓 نیروی جدید برای مرحله ${PERSIAN_DIGITS(r.nextMissionId || 0)} باز شد!`}
                          </span>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-white">{nextHeroInfo.name}</span>
                            <span className="text-[10px] font-bold text-amber-200 tabular-nums">
                              {`هزینه: ✨${PERSIAN_DIGITS(nextHeroInfo.cost)}`}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10.5px] font-bold leading-5 text-emerald-100">
                            {nextHeroInfo.detailedGuide}
                          </p>
                        </div>
                      </div>

                      {nextHeroLines && nextHeroLines.length >= 2 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          <div className="flex items-center gap-2 rounded-xl bg-sky-500/15 border border-sky-300/30 px-2 py-1">
                            <div className="shrink-0">
                              <MahdyarAvatarSvg size={34} mood="excited" />
                            </div>
                            <p className="text-[10px] font-bold leading-4 text-sky-100">
                              <span className="font-black text-sky-300">{"مهدیار: "}</span>
                              {nextHeroLines[0].text}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-300/30 px-2 py-1">
                            <div className="shrink-0">
                              <SageAvatarSvg size={34} mood="tip" />
                            </div>
                            <p className="text-[10px] font-bold leading-4 text-amber-100">
                              <span className="font-black text-amber-300">{"بابا دانا: "}</span>
                              {nextHeroLines[1].text}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* دکمه‌های پایان مرحله */}
                  {mission.id === 0 ? (
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onVictoryNavigateRef.current?.("hub", r.totalScore)}
                        className="rounded-2xl border border-white/20 bg-white/10 py-2.5 text-xs font-black text-slate-100 active:scale-95"
                      >
                        {"بازگشت به قرارگاه"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onVictoryNavigateRef.current?.("next", r.totalScore)}
                        className="rounded-2xl bg-gradient-to-l from-emerald-500 to-amber-400 py-2.5 text-sm font-black text-slate-950 shadow-lg active:scale-95"
                      >
                        {"شروع مرحله ۱ ◄"}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onVictoryNavigateRef.current?.("hub", r.totalScore)}
                        className="rounded-2xl border border-white/20 bg-white/10 py-2.5 text-xs font-black text-slate-100 active:scale-95"
                      >
                        {"قرارگاه"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onVictoryNavigateRef.current?.("dossier", r.totalScore)}
                        className="rounded-2xl border border-sky-300/60 bg-sky-500/25 py-2.5 text-xs font-black text-sky-100 active:scale-95"
                      >
                        {"📖 پرونده و سؤال (+۲۰✨)"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onVictoryNavigateRef.current?.(r.nextMissionId ? "next" : "hub", r.totalScore)
                        }
                        className="rounded-2xl bg-gradient-to-l from-emerald-500 to-amber-400 py-2.5 text-xs sm:text-sm font-black text-slate-950 shadow-lg active:scale-95"
                      >
                        {r.nextMissionId
                          ? `مرحله بعد (${PERSIAN_DIGITS(r.nextMissionId)}) ◄`
                          : "🎉 پایان تمام مراحل"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
