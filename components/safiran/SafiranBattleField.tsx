"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MissionConfig } from "@/lib/safiran-missions";
import { DefenderSvg } from "./SafiranArt";
import { safiranAudio } from "@/lib/safiran-audio";
import {
  drawDetailedDefender,
  drawDetailedEnemy,
  drawDetachedArmPart,
  drawTawbahArrow,
  type DefenderKind,
} from "./SafiranCharacterRenderer";

export type DefenderType = DefenderKind;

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
  fuseTimer?: number;
};

type EnemyKind = "ghofl" | "tardid" | "naomidi" | "boss";

type EnemyUnit = {
  id: number;
  lane: number;
  x: number;
  kind: EnemyKind;
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  hitFlash: number;
  knockback: number;
  burnTimer: number;
  laneShiftCooldown: number;
  walkPhase: number;
};

type TawbahArrowState = {
  lane: number;
  status: "ready" | "firing" | "spent";
  x: number; // از 99 به سمت 0 حرکت می‌کند
};

type Projectile = {
  id: number;
  lane: number;
  x: number;
  z: number;
  damage: number;
  color: "amber" | "cyan" | "super" | "ilm";
  slows: boolean;
  trail: { x: number; z: number; alpha: number }[];
};

type MuzzleFlash = {
  wx: number;
  wy: number;
  wz: number;
  color: string;
  alpha: number;
  radius: number;
};

type Particle = {
  wx: number;
  wy: number;
  wz: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
};

type DetachedArm = {
  wx: number;
  wy: number;
  wz: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vRot: number;
  kind: EnemyKind;
  alpha: number;
  life: number;
  maxLife: number;
};

type Shockwave = {
  wx: number;
  wy: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
};

type NoorOrb = {
  id: number;
  lane: number;
  x: number;
  value: number;
  ttl: number;
  bobPhase: number;
};

type FloatingText = {
  id: number;
  lane: number;
  x: number;
  zOffset: number;
  text: string;
  color: string;
  alpha: number;
};

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const DEFENDER_CATALOG: Record<
  DefenderType,
  {
    name: string;
    cost: number;
    unlockMission: number;
    roleBadge: string;
    shortTip: string;
    detailedGuide: string;
    maxHp: number;
    accentColor: string;
  }
> = {
  torch: {
    name: "مناره نور",
    cost: 50,
    unlockMission: 1,
    roleBadge: "تهاجمی پایه",
    shortTip: "شلیک تیرهای نورانی در خط مستقیم",
    detailedGuide:
      "این برج به صورت خودکار به دشمنانِ روبه‌روی خود تیر نورانی شلیک می‌کند. اگر پشت «دژ صبر» قرار بگیرد، تیرهایش ۲ برابر قوی‌تر می‌شود.",
    maxHp: 135,
    accentColor: "#fbbf24",
  },
  salawat: {
    name: "چشمه صلوات",
    cost: 40,
    unlockMission: 2,
    roleBadge: "پشتیبانی و انرژی",
    shortTip: "تولید انرژی + افزایش سرعت برج‌های مجاور",
    detailedGuide:
      "هر چند ثانیه انرژی نور تولید می‌کند تا بتوانید برج‌های بیشتری بسازید. همچنین سرعت شلیک تمام برج‌های چسبیده به خود را ۲۵٪ افزایش می‌دهد.",
    maxHp: 110,
    accentColor: "#34d399",
  },
  shield: {
    name: "دژ صبر",
    cost: 45,
    unlockMission: 4,
    roleBadge: "دفاع سنگین و ترکیب",
    shortTip: "سد مقاوم در برابر دشمن + تقویت مناره پشت سر",
    detailedGuide:
      "دارای جان بسیار زیاد است و دشمنان را در مسیر متوقف می‌کند. اگر «مناره نور» را دقیقاً پشت سر آن بکارید، تیرهای مناره با عبور از دژ صبر تقویت می‌شوند.",
    maxHp: 460,
    accentColor: "#38bdf8",
  },
  lightning: {
    name: "صاعقه امید",
    cost: 75,
    unlockMission: 6,
    roleBadge: "کنترل و ضربه سنگین",
    shortTip: "پرتو پرقدرت + کاهش ۵۰٪ سرعت دشمنان",
    detailedGuide:
      "پرتوهای سنگین شلیک می‌کند که علاوه بر آسیب بالا، سرعت حرکت دشمنان سریع مثل «تردید» و غول‌های مرحله را به نصف کاهش می‌دهد.",
    maxHp: 145,
    accentColor: "#c084fc",
  },
  ilm: {
    name: "محراب علم",
    cost: 95,
    unlockMission: 9,
    roleBadge: "حمله هم‌زمان ۳ لاین",
    shortTip: "شلیک هم‌زمان پرتو به لاین خود، بالا و پایین",
    detailedGuide:
      "با پرتوهای دانش، هم‌زمان سه مسیر (لاین فعلی، لاین بالایی و لاین پایینی) را پوشش می‌دهد و جلوی شبح‌های تردید را می‌گیرد.",
    maxHp: 150,
    accentColor: "#38bdf8",
  },
  taqwa: {
    name: "حصار تقوا",
    cost: 65,
    unlockMission: 13,
    roleBadge: "هاله سوزان خط مقدم",
    shortTip: "آسیب پیوسته به تمام دشمنان نزدیک",
    detailedGuide:
      "هاله معنوی زمردی در اطراف خود ایجاد می‌کند که به تمام دشمنانِ در حال عبور یا درگیر به صورت پیوسته آسیب می‌زند.",
    maxHp: 280,
    accentColor: "#10b981",
  },
  isar: {
    name: "نخل ایثار",
    cost: 80,
    unlockMission: 17,
    roleBadge: "انفجار نوری ۳×۳",
    shortTip: "انفجار فوری و نابودی دشمنان اطراف",
    detailedGuide:
      "بلافاصله پس از کاشت در میان دشمنان منفجر می‌شود و تمام نیروهای تاریکی در شعاع ۳×۳ اطراف خود را نابود می‌کند.",
    maxHp: 999,
    accentColor: "#f97316",
  },
};

type Props = {
  mission: MissionConfig;
  initialScore: number;
  isFirstTime: boolean;
  playTone: (type: "place" | "upgrade" | "zap" | "boom" | "noorWave" | "win" | "lose") => void;
  onWin: (finalScore: number) => void;
  onLose: (finalScore: number) => void;
  onExit: () => void;
};

export default function SafiranBattleField({
  mission,
  initialScore,
  isFirstTime,
  playTone,
  onWin,
  onLose,
  onExit,
}: Props) {
  const lanesCount = useMemo(() => {
    if (mission.id <= 3) return 1;
    if (mission.id <= 6) return 2;
    if (mission.id <= 10) return 3;
    return 4;
  }, [mission.id]);

  const colsCount = 8;

  const unlockedTypes = useMemo(() => {
    const allowed: DefenderType[] = ["torch"];
    if (mission.id >= 2) allowed.push("salawat");
    if (mission.id >= 4) allowed.push("shield");
    if (mission.id >= 6) allowed.push("lightning");
    if (mission.id >= 9) allowed.push("ilm");
    if (mission.id >= 13) allowed.push("taqwa");
    if (mission.id >= 17) allowed.push("isar");
    return allowed;
  }, [mission.id]);

  const newlyUnlockedType = useMemo(() => {
    if (mission.id === 1) return null;
    return (
      (Object.keys(DEFENDER_CATALOG) as DefenderType[]).find(
        (k) => DEFENDER_CATALOG[k].unlockMission === mission.id
      ) || null
    );
  }, [mission.id]);

  const [showStoryIntro, setShowStoryIntro] = useState<boolean>(true);
  const [tutorialStep, setTutorialStep] = useState<0 | 1 | 2>(0);
  const [energy, setEnergy] = useState(110);
  const [tentHp, setTentHp] = useState(100);
  const [score, setScore] = useState(initialScore);
  const [selectedCard, setSelectedCard] = useState<DefenderType>("torch");
  const [draggingCard, setDraggingCard] = useState<DefenderType | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const draggingCardRef = useRef<DefenderType | null>(null);
  const [recycleMode, setRecycleMode] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 800, h: 400 });
  const isPortraitMobileRef = useRef(false);
  const [desktopPhoneFrame, setDesktopPhoneFrame] = useState(false);

  // تبدیل دقیق مختصات لمس صفحه به مختصات داخلی کانتینر چرخیده (۹۰ درجه ساعتگرد)
  const mapClientToStage = (clientX: number, clientY: number) => {
    if (!isPortraitMobileRef.current || typeof window === "undefined") {
      return { x: clientX, y: clientY };
    }
    const vw = window.innerWidth;
    return {
      x: clientY,
      y: vw - clientX,
    };
  };
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [ultimateCharge, setUltimateCharge] = useState(20);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgBufferRef = useRef<{ canvas: HTMLCanvasElement; w: number; h: number } | null>(null);
  const grainPatternRef = useRef<CanvasPattern | null>(null);
  const nextEntityId = useRef(2);
  const hoverTileRef = useRef<{ lane: number; col: number } | null>(null);

  const cameraRef = useRef({
    W: 800,
    H: 400,
    lanes: 1,
    cols: 8,
  });

  const getBoardVerticalBounds = (H: number, lanes: number) => {
    if (lanes === 1) return { top: H * 0.49, bottom: H * 0.67 };
    if (lanes === 2) return { top: H * 0.43, bottom: H * 0.73 };
    if (lanes === 3) return { top: H * 0.38, bottom: H * 0.78 };
    return { top: H * 0.35, bottom: H * 0.83 };
  };

  const project3D = (wx: number, wy: number, wz = 0) => {
    const { W, H, lanes } = cameraRef.current;
    const { top, bottom } = getBoardVerticalBounds(H, lanes);

    const normDepth = wy / Math.max(1, lanes);
    const basePersp = lanes === 1 ? 0.92 : 0.86;
    const spanPersp = lanes === 1 ? 0.08 : 0.16;
    const persp = basePersp + normDepth * spanPersp;

    const screenYBase = top + normDepth * (bottom - top);
    const maxSpanW = Math.min(W * 0.68, 520);
    const rowW = maxSpanW * persp;
    const rowStartX = W * 0.46 - rowW * 0.46;

    // مقیاس متناسب با ارتفاع صفحه (H) تا کاراکترها در گوشی کشیده یا بزرگ نشوند
    const heightFactor = Math.min(1.08, Math.max(0.76, H / 365));
    const screenX = rowStartX + wx * rowW;
    const screenY = screenYBase - wz * persp * heightFactor;

    return { x: screenX, y: screenY, scale: persp * heightFactor };
  };

  const unprojectGround = (px: number, py: number) => {
    const { W, H, lanes } = cameraRef.current;
    const { top, bottom } = getBoardVerticalBounds(H, lanes);

    const normDepth = (py - top) / Math.max(1, bottom - top);
    const wy = normDepth * lanes;

    const basePersp = lanes === 1 ? 0.92 : 0.86;
    const spanPersp = lanes === 1 ? 0.08 : 0.16;
    const persp = basePersp + normDepth * spanPersp;

    const maxSpanW = Math.min(W * 0.68, 520);
    const rowW = maxSpanW * persp;
    const rowStartX = W * 0.46 - rowW * 0.46;
    const wx = (px - rowStartX) / Math.max(1, rowW);

    return { wx, wy };
  };

  const simRef = useRef({
    running: true,
    paused: true,
    time: 0,
    screenShake: 0,
    waveFlash: 0,
    energy: 110,
    tentHp: 100,
    score: initialScore,
    defenders: [] as DefenderUnit[],
    tawbahArrows: Array.from({ length: lanesCount }, (_, idx) => ({
      lane: idx,
      status: "ready" as const,
      x: 99,
    })) as TawbahArrowState[],
    enemies: [
      {
        id: 1,
        lane: 0,
        x: 7,
        kind: "ghofl" as EnemyKind,
        name: "سایه غفلت",
        hp: Math.round(135 * mission.enemyHpMultiplier),
        maxHp: Math.round(135 * mission.enemyHpMultiplier),
        speed: 1.35 * Math.min(1.18, mission.enemySpeedMultiplier),
        slowTimer: 0,
        hitFlash: 0,
        knockback: 0,
        burnTimer: 0,
        laneShiftCooldown: 5,
        walkPhase: 0,
      },
    ],
    projectiles: [] as Projectile[],
    muzzleFlashes: [] as MuzzleFlash[],
    particles: [] as Particle[],
    detachedArms: [] as DetachedArm[],
    shockwaves: [] as Shockwave[],
    orbs: [] as NoorOrb[],
    floatingTexts: [] as FloatingText[],
    clouds: [
      { x: 12, y: 11, scale: 0.9, speed: 1.0 },
      { x: 48, y: 8, scale: 0.7, speed: 0.75 },
      { x: 80, y: 13, scale: 1.0, speed: 1.2 },
    ],
    spawnedCount: 1,
    defeatedCount: 0,
    spawnTimer: 5.5,
    orbTimer: 6.5,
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

    try {
      const orientationApi = window.screen?.orientation as unknown as {
        lock?: (mode: string) => Promise<void>;
        unlock?: () => void;
      };
      if (orientationApi?.lock) {
        void orientationApi.lock("landscape").catch(() => {});
      }
    } catch {}

    return () => {
      window.removeEventListener("resize", checkOrientation);
      try {
        const orientationApi = window.screen?.orientation as unknown as { unlock?: () => void };
        if (orientationApi?.unlock) orientationApi.unlock();
      } catch {}
    };
  }, []);

  const spawn3DParticles = (wx: number, wy: number, wz: number, color: string, count = 10) => {
    const s = simRef.current;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 0.06 + Math.random() * 0.14;
      s.particles.push({
        wx,
        wy,
        wz,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 1.4,
        vz: 18 + Math.random() * 36,
        size: 2.4 + Math.random() * 2.2,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.25,
      });
    }
  };

  const spawn3DShockwave = (wx: number, wy: number, color: string, maxRadius = 38) => {
    simRef.current.shockwaves.push({
      wx,
      wy,
      radius: 4,
      maxRadius,
      color,
      alpha: 0.9,
    });
  };

  const spawnDetachedArm = (wx: number, wy: number, kind: EnemyKind) => {
    simRef.current.detachedArms.push({
      wx,
      wy,
      wz: 18,
      vx: -0.05 - Math.random() * 0.05,
      vy: (Math.random() - 0.5) * 0.14,
      vz: 58,
      rot: 0,
      vRot: 8.5,
      kind,
      alpha: 1,
      life: 0,
      maxLife: 1.15,
    });
    spawn3DParticles(wx, wy, 18, "#facc15", 10);
  };

  const addFloating = (lane: number, x: number, text: string, color: string) => {
    simRef.current.floatingTexts.push({
      id: nextEntityId.current++,
      lane,
      x,
      zOffset: 28,
      text,
      color,
      alpha: 1,
    });
  };
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const getGrainPattern = (targetCtx: CanvasRenderingContext2D) => {
      if (grainPatternRef.current) return grainPatternRef.current;
      const pCanvas = document.createElement("canvas");
      pCanvas.width = 48;
      pCanvas.height = 48;
      const pCtx = pCanvas.getContext("2d");
      if (pCtx) {
        for (let y = 0; y < 48; y += 2) {
          for (let x = 0; x < 48; x += 2) {
            const v = (x * 17 + y * 31) % 11;
            pCtx.fillStyle = v > 5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
            pCtx.fillRect(x, y, 2, 2);
          }
        }
        grainPatternRef.current = targetCtx.createPattern(pCanvas, "repeat");
      }
      return grainPatternRef.current;
    };

    const drawVolumetricCloud = (cCtx: CanvasRenderingContext2D, cx: number, cy: number, sc: number) => {
      const grad = cCtx.createLinearGradient(cx, cy - 22 * sc, cx, cy + 12 * sc);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      grad.addColorStop(0.65, "rgba(224, 242, 254, 0.88)");
      grad.addColorStop(1, "rgba(148, 163, 184, 0.55)");
      cCtx.fillStyle = grad;
      cCtx.beginPath();
      cCtx.arc(cx, cy, 15 * sc, 0, Math.PI * 2);
      cCtx.arc(cx + 14 * sc, cy - 5 * sc, 21 * sc, 0, Math.PI * 2);
      cCtx.arc(cx + 30 * sc, cy - 1 * sc, 15 * sc, 0, Math.PI * 2);
      cCtx.arc(cx + 15 * sc, cy + 4 * sc, 15 * sc, 0, Math.PI * 2);
      cCtx.fill();
    };

    const drawNaturalFlower = (cCtx: CanvasRenderingContext2D, fx: number, fy: number, sc: number, petalColor: string) => {
      cCtx.fillStyle = "rgba(6, 78, 59, 0.35)";
      cCtx.beginPath();
      cCtx.ellipse(fx, fy + 4 * sc, 4 * sc, 1.5 * sc, 0, 0, Math.PI * 2);
      cCtx.fill();

      cCtx.strokeStyle = "#166534";
      cCtx.lineWidth = 1.5 * sc;
      cCtx.beginPath();
      cCtx.moveTo(fx, fy + 4 * sc);
      cCtx.lineTo(fx, fy - 2 * sc);
      cCtx.stroke();

      cCtx.fillStyle = petalColor;
      for (let p = 0; p < 5; p++) {
        const ang = (p * Math.PI * 2) / 5;
        cCtx.beginPath();
        cCtx.arc(fx + Math.cos(ang) * 3 * sc, fy - 2 * sc + Math.sin(ang) * 3 * sc, 2.1 * sc, 0, Math.PI * 2);
        cCtx.fill();
      }
      cCtx.fillStyle = "#f59e0b";
      cCtx.beginPath();
      cCtx.arc(fx, fy - 2 * sc, 1.8 * sc, 0, Math.PI * 2);
      cCtx.fill();
    };

    const drawSculptedBoulder = (cCtx: CanvasRenderingContext2D, bx: number, by: number, sc: number) => {
      cCtx.fillStyle = "rgba(3, 25, 18, 0.42)";
      cCtx.beginPath();
      cCtx.ellipse(bx + 3 * sc, by + 4 * sc, 16 * sc, 5.5 * sc, -0.1, 0, Math.PI * 2);
      cCtx.fill();

      const rockG = cCtx.createLinearGradient(bx - 12 * sc, by - 9 * sc, bx + 12 * sc, by + 4 * sc);
      rockG.addColorStop(0, "#cbd5e1");
      rockG.addColorStop(0.45, "#64748b");
      rockG.addColorStop(1, "#1e293b");
      cCtx.fillStyle = rockG;
      cCtx.beginPath();
      cCtx.moveTo(bx - 13 * sc, by + 3 * sc);
      cCtx.lineTo(bx - 9 * sc, by - 7 * sc);
      cCtx.lineTo(bx + 4 * sc, by - 9 * sc);
      cCtx.lineTo(bx + 13 * sc, by + 2 * sc);
      cCtx.closePath();
      cCtx.fill();
    };

    const getCachedBackground = (W: number, H: number, dpr: number) => {
      const pw = Math.floor(W * dpr);
      const ph = Math.floor(H * dpr);
      if (bgBufferRef.current && bgBufferRef.current.w === pw && bgBufferRef.current.h === ph) {
        return bgBufferRef.current.canvas;
      }

      const off = document.createElement("canvas");
      off.width = pw;
      off.height = ph;
      const bCtx = off.getContext("2d");
      if (!bCtx) return off;

      bCtx.save();
      bCtx.scale(dpr, dpr);

      const horizonY = H * 0.33;
      const grain = getGrainPattern(bCtx);

      const skyGrad = bCtx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, "#0369a1");
      skyGrad.addColorStop(0.55, "#38bdf8");
      skyGrad.addColorStop(1, "#fef3c7");
      bCtx.fillStyle = skyGrad;
      bCtx.fillRect(0, 0, W, horizonY);

      const sunX = W * 0.84;
      const sunY = H * 0.16;
      const sunGlow = bCtx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 105);
      sunGlow.addColorStop(0, "rgba(255, 251, 235, 1)");
      sunGlow.addColorStop(0.35, "rgba(253, 224, 71, 0.5)");
      sunGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
      bCtx.fillStyle = sunGlow;
      bCtx.beginPath();
      bCtx.arc(sunX, sunY, 105, 0, Math.PI * 2);
      bCtx.fill();

      bCtx.fillStyle = "#60a5fa";
      bCtx.beginPath();
      bCtx.moveTo(0, horizonY);
      bCtx.lineTo(W * 0.14, H * 0.15);
      bCtx.lineTo(W * 0.30, H * 0.26);
      bCtx.lineTo(W * 0.48, H * 0.12);
      bCtx.lineTo(W * 0.68, H * 0.26);
      bCtx.lineTo(W * 0.84, H * 0.15);
      bCtx.lineTo(W, H * 0.24);
      bCtx.lineTo(W, horizonY);
      bCtx.closePath();
      bCtx.fill();

      const mtns = [
        { x0: 0, pkX: 0.21, pkY: 0.18, x1: 0.39 },
        { x0: 0.34, pkX: 0.56, pkY: 0.13, x1: 0.77 },
        { x0: 0.70, pkX: 0.91, pkY: 0.16, x1: 1.05 },
      ];
      for (const m of mtns) {
        bCtx.fillStyle = "#1e3a8a";
        bCtx.beginPath();
        bCtx.moveTo(W * m.x0, horizonY);
        bCtx.lineTo(W * m.pkX, H * m.pkY);
        bCtx.lineTo(W * m.pkX, horizonY);
        bCtx.closePath();
        bCtx.fill();

        bCtx.fillStyle = "#2563eb";
        bCtx.beginPath();
        bCtx.moveTo(W * m.pkX, H * m.pkY);
        bCtx.lineTo(W * m.x1, horizonY);
        bCtx.lineTo(W * m.pkX, horizonY);
        bCtx.closePath();
        bCtx.fill();

        bCtx.fillStyle = "#e2e8f0";
        bCtx.beginPath();
        bCtx.moveTo(W * m.pkX, H * m.pkY);
        bCtx.lineTo(W * (m.pkX - 0.045), H * (m.pkY + 0.05));
        bCtx.lineTo(W * m.pkX, H * (m.pkY + 0.04));
        bCtx.closePath();
        bCtx.fill();

        bCtx.fillStyle = "#ffffff";
        bCtx.beginPath();
        bCtx.moveTo(W * m.pkX, H * m.pkY);
        bCtx.lineTo(W * (m.pkX + 0.045), H * (m.pkY + 0.05));
        bCtx.lineTo(W * m.pkX, H * (m.pkY + 0.04));
        bCtx.closePath();
        bCtx.fill();
      }

      const mistGrad = bCtx.createLinearGradient(0, horizonY - 24, 0, horizonY + 10);
      mistGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
      mistGrad.addColorStop(1, "rgba(240, 249, 255, 0.65)");
      bCtx.fillStyle = mistGrad;
      bCtx.fillRect(0, horizonY - 24, W, 34);

      const grassGrad = bCtx.createLinearGradient(0, horizonY, 0, H);
      grassGrad.addColorStop(0, "#4ade80");
      grassGrad.addColorStop(0.3, "#16a34a");
      grassGrad.addColorStop(0.75, "#15803d");
      grassGrad.addColorStop(1, "#064e3b");
      bCtx.fillStyle = grassGrad;
      bCtx.fillRect(0, horizonY, W, H - horizonY);

      if (grain) {
        bCtx.fillStyle = grain;
        bCtx.fillRect(0, horizonY, W, H - horizonY);
      }

      bCtx.fillStyle = "rgba(134, 239, 172, 0.25)";
      bCtx.beginPath();
      bCtx.ellipse(W * 0.26, H * 0.38, W * 0.24, H * 0.06, 0, Math.PI, 0);
      bCtx.ellipse(W * 0.78, H * 0.37, W * 0.25, H * 0.055, 0, Math.PI, 0);
      bCtx.fill();

      const streamGrad = bCtx.createLinearGradient(0, horizonY, W * 0.14, H);
      streamGrad.addColorStop(0, "#0284c7");
      streamGrad.addColorStop(0.5, "#38bdf8");
      streamGrad.addColorStop(1, "#0369a1");
      bCtx.fillStyle = streamGrad;
      bCtx.beginPath();
      bCtx.moveTo(W * 0.03, horizonY);
      bCtx.quadraticCurveTo(W * 0.09, H * 0.62, W * 0.02, H);
      bCtx.lineTo(W * 0.075, H);
      bCtx.quadraticCurveTo(W * 0.145, H * 0.62, W * 0.075, horizonY);
      bCtx.closePath();
      bCtx.fill();

      drawSculptedBoulder(bCtx, W * 0.13, H * 0.37, 0.85);
      drawSculptedBoulder(bCtx, W * 0.93, H * 0.38, 0.8);
      drawSculptedBoulder(bCtx, W * 0.18, H * 0.91, 0.95);
      drawSculptedBoulder(bCtx, W * 0.83, H * 0.92, 0.9);

      const flowers = [
        { fx: 0.22, fy: 0.36, c: "#ffffff" },
        { fx: 0.35, fy: 0.35, c: "#fda4af" },
        { fx: 0.66, fy: 0.36, c: "#fef08a" },
        { fx: 0.85, fy: 0.36, c: "#ffffff" },
        { fx: 0.12, fy: 0.87, c: "#fda4af" },
        { fx: 0.31, fy: 0.93, c: "#ffffff" },
        { fx: 0.54, fy: 0.94, c: "#fef08a" },
        { fx: 0.74, fy: 0.91, c: "#fda4af" },
        { fx: 0.95, fy: 0.87, c: "#ffffff" },
      ];
      for (const fl of flowers) {
        drawNaturalFlower(bCtx, W * fl.fx, H * fl.fy, 0.95, fl.c);
      }

      const rayGrad = bCtx.createLinearGradient(sunX, sunY, W * 0.3, H * 0.85);
      rayGrad.addColorStop(0, "rgba(254, 249, 195, 0.22)");
      rayGrad.addColorStop(1, "rgba(254, 249, 195, 0)");
      bCtx.fillStyle = rayGrad;
      bCtx.beginPath();
      bCtx.moveTo(sunX - 20, sunY + 10);
      bCtx.lineTo(sunX + 35, sunY + 25);
      bCtx.lineTo(W * 0.68, H * 0.85);
      bCtx.lineTo(W * 0.32, H * 0.85);
      bCtx.closePath();
      bCtx.fill();

      bCtx.restore();
      bgBufferRef.current = { canvas: off, w: pw, h: ph };
      return off;
    };

    const drawVolumetricTree = (tx: number, ty: number, sc: number, variant = 0) => {
      const sway = Math.sin(simRef.current.time * 1.8 + tx * 0.04) * 2 * sc;

      ctx.fillStyle = "rgba(3, 28, 19, 0.42)";
      ctx.beginPath();
      ctx.ellipse(tx + 5 * sc, ty + 3 * sc, 20 * sc, 6.5 * sc, -0.15, 0, Math.PI * 2);
      ctx.fill();

      const barkGrad = ctx.createLinearGradient(tx - 6 * sc, ty, tx + 6 * sc, ty);
      barkGrad.addColorStop(0, "#92400e");
      barkGrad.addColorStop(0.45, "#78350f");
      barkGrad.addColorStop(1, "#290e02");
      ctx.fillStyle = barkGrad;
      ctx.beginPath();
      ctx.moveTo(tx - 6 * sc, ty + 2 * sc);
      ctx.lineTo(tx - 3 * sc + sway * 0.3, ty - 16 * sc);
      ctx.lineTo(tx + 3 * sc + sway * 0.3, ty - 16 * sc);
      ctx.lineTo(tx + 6 * sc, ty + 2 * sc);
      ctx.closePath();
      ctx.fill();

      const cx = tx + sway;
      const cy = ty - 16 * sc;

      if (variant === 1) {
        const cypressGrad = ctx.createLinearGradient(cx - 12 * sc, cy - 24 * sc, cx + 12 * sc, cy + 6 * sc);
        cypressGrad.addColorStop(0, "#5eead4");
        cypressGrad.addColorStop(0.45, "#0d9488");
        cypressGrad.addColorStop(1, "#042f2e");
        ctx.fillStyle = cypressGrad;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 25 * sc);
        ctx.quadraticCurveTo(cx + 14 * sc, cy - 5 * sc, cx + 10 * sc, cy + 5 * sc);
        ctx.quadraticCurveTo(cx, cy + 8 * sc, cx - 10 * sc, cy + 5 * sc);
        ctx.quadraticCurveTo(cx - 14 * sc, cy - 5 * sc, cx, cy - 25 * sc);
        ctx.fill();
        return;
      }

      const spheres = [
        { dx: -9, dy: -2, r: 10 },
        { dx: 9, dy: -2, r: 10 },
        { dx: 0, dy: -11, r: 13 },
      ];
      for (const sp of spheres) {
        const sx = cx + sp.dx * sc;
        const sy = cy + sp.dy * sc;
        const sr = sp.r * sc;
        const folGrad = ctx.createRadialGradient(sx + sr * 0.3, sy - sr * 0.35, 1, sx, sy, sr * 1.15);
        if (variant === 2) {
          folGrad.addColorStop(0, "#fef08a");
          folGrad.addColorStop(0.45, "#10b981");
          folGrad.addColorStop(1, "#064e3b");
        } else {
          folGrad.addColorStop(0, "#86efac");
          folGrad.addColorStop(0.45, "#16a34a");
          folGrad.addColorStop(1, "#052e16");
        }
        ctx.fillStyle = folGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const W = Math.max(300, canvas.clientWidth);
      const H = Math.max(180, canvas.clientHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.floor(W * dpr);
      const targetH = Math.floor(H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      cameraRef.current = { W, H, lanes: lanesCount, cols: colsCount };

      const s = simRef.current;
      s.time += dt;
      if (s.screenShake > 0) s.screenShake = Math.max(0, s.screenShake - dt * 18);
      if (s.waveFlash > 0) s.waveFlash = Math.max(0, s.waveFlash - dt * 2.2);

      // ================= به‌روزرسانی منطق بازی =================
      if (s.running && !s.paused) {
        s.passiveEnergyTimer += dt;
        if (s.passiveEnergyTimer >= 1.6) {
          s.passiveEnergyTimer = 0;
          const salawatBonus = s.defenders
            .filter((d) => d.type === "salawat")
            .reduce((acc, d) => acc + 11 * d.level, 0);
          s.energy = Math.min(450, s.energy + 5 + salawatBonus);
        }

        // انفجار نخل ایثار (Isar) و هاله سوزان حصار تقوا (Taqwa)
        const colStepPct = 100 / colsCount;
        for (let i = s.defenders.length - 1; i >= 0; i--) {
          const def = s.defenders[i];
          if (def.type === "isar") {
            def.fuseTimer = (def.fuseTimer ?? 0.35) - dt;
            if (def.fuseTimer <= 0) {
              const cxPct = (def.col + 0.5) * colStepPct;
              const tileWx = (def.col + 0.5) / colsCount;
              const tileWy = def.lane + 0.5;
              s.defenders.splice(i, 1);
              s.screenShake = 11;
              s.waveFlash = 0.65;
              spawn3DShockwave(tileWx, tileWy, "#f97316", 68);
              spawn3DParticles(tileWx, tileWy, 16, "#fde047", 26);
              safiranAudio.play("boom");

              for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
                const en = s.enemies[ei];
                if (Math.abs(en.lane - def.lane) <= 1 && Math.abs(en.x - cxPct) <= 24) {
                  en.hp -= 460;
                  en.hitFlash = 0.25;
                  if (en.hp <= 0) {
                    s.enemies.splice(ei, 1);
                    s.defeatedCount += 1;
                    const pts = en.kind === "boss" ? 400 : 50;
                    s.score += pts;
                    s.ultimateCharge = Math.min(100, s.ultimateCharge + 14);
                    addFloating(en.lane, en.x, `🔥 +${PERSIAN_DIGITS(pts)}`, "#fde047");
                  } else {
                    addFloating(en.lane, en.x, "-۴۶۰!", "#fb923c");
                  }
                }
              }
            }
          }
        }

        // آسیب پیوسته هاله حصار تقوا به دشمنان مجاور
        s.taqwaTickTimer += dt;
        if (s.taqwaTickTimer >= 0.45) {
          s.taqwaTickTimer = 0;
          for (const def of s.defenders) {
            if (def.type !== "taqwa") continue;
            const defXPct = (def.col + 0.5) * colStepPct;
            const pulseDmg = 13 * def.level;
            for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
              const en = s.enemies[ei];
              if (en.lane === def.lane && Math.abs(en.x - defXPct) <= 11) {
                const wasAboveHalf = en.hp > en.maxHp * 0.5;
                en.hp -= pulseDmg;
                en.burnTimer = 0.4;
                if (wasAboveHalf && en.hp > 0 && en.hp <= en.maxHp * 0.5) {
                  spawnDetachedArm(en.x / 100, en.lane + 0.5, en.kind);
                }
                spawn3DParticles(en.x / 100, en.lane + 0.5, 12, "#34d399", 4);
                if (en.hp <= 0) {
                  s.enemies.splice(ei, 1);
                  s.defeatedCount += 1;
                  const pts = en.kind === "boss" ? 400 : 50;
                  s.score += pts;
                  s.ultimateCharge = Math.min(100, s.ultimateCharge + 12);
                  addFloating(en.lane, en.x, `+${PERSIAN_DIGITS(pts)}`, "#6ee7b7");
                  safiranAudio.play("boom");
                }
              }
            }
          }
        }

        s.orbTimer -= dt;
        if (s.orbTimer <= 0) {
          s.orbTimer = 8.5;
          if (s.orbs.length < 2) {
            s.orbs.push({
              id: nextEntityId.current++,
              lane: Math.floor(Math.random() * lanesCount),
              x: 16 + Math.floor(Math.random() * 68),
              value: 25,
              ttl: 7.5,
              bobPhase: Math.random() * Math.PI * 2,
            });
          }
        }
        for (let i = s.orbs.length - 1; i >= 0; i--) {
          s.orbs[i].ttl -= dt;
          s.orbs[i].bobPhase += dt * 4;
          if (s.orbs[i].ttl <= 0) s.orbs.splice(i, 1);
        }

        if (s.spawnedCount < mission.wavesCount) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            const isBoss = s.spawnedCount === mission.wavesCount - 1;
            const batchSize =
              !isBoss && s.spawnedCount > 2 && mission.id >= 2 && s.spawnedCount % 3 === 0 ? 2 : 1;

            for (let b = 0; b < batchSize && s.spawnedCount < mission.wavesCount; b++) {
              const lane = Math.floor(Math.random() * lanesCount);
              const offsetX = b * 7;

              if (isBoss) {
                s.enemies.push({
                  id: nextEntityId.current++,
                  lane,
                  x: 1,
                  kind: "boss",
                  name: mission.bossName,
                  hp: Math.round(920 * mission.enemyHpMultiplier),
                  maxHp: Math.round(920 * mission.enemyHpMultiplier),
                  speed: 0.95 * Math.min(1.18, mission.enemySpeedMultiplier),
                  slowTimer: 0,
                  hitFlash: 0,
                  knockback: 0,
                  burnTimer: 0,
                  laneShiftCooldown: 99,
                  walkPhase: 0,
                });
              } else {
                const roll = Math.random();
                if (roll < 0.42 || mission.id === 1) {
                  s.enemies.push({
                    id: nextEntityId.current++,
                    lane,
                    x: 1 + offsetX,
                    kind: "ghofl",
                    name: "سایه غفلت",
                    hp: Math.round(155 * mission.enemyHpMultiplier),
                    maxHp: Math.round(155 * mission.enemyHpMultiplier),
                    speed: 1.4 * Math.min(1.18, mission.enemySpeedMultiplier),
                    slowTimer: 0,
                    hitFlash: 0,
                    knockback: 0,
                    burnTimer: 0,
                    laneShiftCooldown: 99,
                    walkPhase: Math.random() * 6,
                  });
                } else if (roll < 0.72) {
                  s.enemies.push({
                    id: nextEntityId.current++,
                    lane,
                    x: 1 + offsetX,
                    kind: "tardid",
                    name: "شبح تردید",
                    hp: Math.round(125 * mission.enemyHpMultiplier),
                    maxHp: Math.round(125 * mission.enemyHpMultiplier),
                    speed: 1.85 * Math.min(1.18, mission.enemySpeedMultiplier),
                    slowTimer: 0,
                    hitFlash: 0,
                    knockback: 0,
                    burnTimer: 0,
                    laneShiftCooldown: 4.5,
                    walkPhase: Math.random() * 6,
                  });
                } else {
                  s.enemies.push({
                    id: nextEntityId.current++,
                    lane,
                    x: 1 + offsetX,
                    kind: "naomidi",
                    name: "غول ناامیدی",
                    hp: Math.round(320 * mission.enemyHpMultiplier),
                    maxHp: Math.round(320 * mission.enemyHpMultiplier),
                    speed: 1.1 * Math.min(1.18, mission.enemySpeedMultiplier),
                    slowTimer: 0,
                    hitFlash: 0,
                    knockback: 0,
                    burnTimer: 0,
                    laneShiftCooldown: 99,
                    walkPhase: Math.random() * 6,
                  });
                }
              }
              s.spawnedCount += 1;
            }
            s.spawnTimer = Math.max(4.4, 6.6 - mission.id * 0.14);
          }
        }

        // شلیک برج‌ها (مناره نور، صاعقه امید و شلیک سه‌لاین محراب علم)
        for (const def of s.defenders) {
          if (def.recoil > 0) def.recoil = Math.max(0, def.recoil - dt * 5);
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
                : 1.75;
            def.cooldown = hasSalawatNeighbor ? baseCd * 0.75 : baseCd;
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
            const flashColor =
              projColor === "ilm"
                ? "#38bdf8"
                : projColor === "super"
                ? "#38bdf8"
                : projColor === "amber"
                ? "#fde047"
                : "#e879f9";

            const muzzleWx = Math.max(0, (def.col + 0.22) / colsCount);
            s.muzzleFlashes.push({
              wx: muzzleWx,
              wy: def.lane + 0.5,
              wz: 27,
              color: flashColor,
              alpha: 1,
              radius: 5,
            });
            spawn3DParticles(muzzleWx, def.lane + 0.5, 27, flashColor, 4);

            const baseDmg =
              (def.type === "torch" ? 22 : def.type === "ilm" ? 20 : 34) *
              (1 + (def.level - 1) * 0.42);

            if (projColor === "super") {
              safiranAudio.play("shoot_super");
            } else if (projColor === "ilm") {
              safiranAudio.play("shoot_ilm");
            } else if (projColor === "cyan") {
              safiranAudio.play("shoot_lightning");
            } else {
              safiranAudio.play("shoot_torch");
            }

            for (const tLane of targetLanes) {
              s.projectiles.push({
                id: nextEntityId.current++,
                lane: tLane,
                x: defX - 2,
                z: 27,
                damage: hasShieldFront ? baseDmg * 1.9 : baseDmg,
                color: projColor,
                slows: def.type === "lightning",
                trail: [],
              });
            }
          }
        }

        // حرکت پرتابه‌ها و برخورد
        for (let i = s.projectiles.length - 1; i >= 0; i--) {
          const proj = s.projectiles[i];
          proj.trail.push({ x: proj.x, z: proj.z, alpha: 0.9 });
          if (proj.trail.length > 6) proj.trail.shift();
          for (const tr of proj.trail) tr.alpha *= 0.84;

          proj.x -= 48 * dt;
          const target = s.enemies.find((e) => e.lane === proj.lane && Math.abs(e.x - proj.x) < 5);
          if (target) {
            const wasAboveHalf = target.hp > target.maxHp * 0.5;
            const dmg = Math.round(proj.damage);
            target.hp -= dmg;
            if (proj.color === "super") {
              safiranAudio.play("hit_super");
            } else if (proj.color === "ilm") {
              safiranAudio.play("hit_ilm");
            } else if (proj.color === "cyan") {
              safiranAudio.play("hit_lightning");
            } else {
              safiranAudio.play("hit_torch");
            }

            if (wasAboveHalf && target.hp > 0 && target.hp <= target.maxHp * 0.5) {
              spawnDetachedArm(target.x / 100, target.lane + 0.5, target.kind);
              safiranAudio.play("limb_detach");
              addFloating(target.lane, target.x, "💥 قطع دست!", "#fda4af");
            }
            target.hitFlash = 0.18;
            target.knockback = proj.color === "super" ? 2.4 : proj.color === "cyan" ? 1.7 : 1.1;
            if (proj.slows) {
              target.slowTimer = 3.2;
            } else {
              target.burnTimer = proj.color === "super" ? 1.2 : 0.6;
            }

            const impactColor =
              proj.color === "ilm"
                ? "#38bdf8"
                : proj.color === "super"
                ? "#38bdf8"
                : proj.color === "amber"
                ? "#fbbf24"
                : "#e879f9";
            spawn3DParticles(target.x / 100, target.lane + 0.5, 18, impactColor, 9);
            spawn3DShockwave(target.x / 100, target.lane + 0.5, impactColor, 20);
            addFloating(
              target.lane,
              target.x,
              proj.color === "super" ? `-${PERSIAN_DIGITS(dmg)}!` : `-${PERSIAN_DIGITS(dmg)}`,
              proj.color === "ilm" || proj.color === "super"
                ? "#7dd3fc"
                : proj.color === "cyan"
                ? "#f0abfc"
                : "#fde047"
            );
            s.screenShake = Math.max(s.screenShake, proj.color === "super" ? 2.6 : 1.1);
            s.projectiles.splice(i, 1);

            if (target.hp <= 0) {
              const idx = s.enemies.indexOf(target);
              if (idx !== -1) s.enemies.splice(idx, 1);
              s.defeatedCount += 1;
              const pts = target.kind === "boss" ? 400 : 50;
              s.score += pts;
              s.energy = Math.min(450, s.energy + (target.kind === "boss" ? 60 : 12));
              s.ultimateCharge = Math.min(100, s.ultimateCharge + (target.kind === "boss" ? 35 : 12));
              s.screenShake = target.kind === "boss" ? 7 : 3;
              spawn3DParticles(target.x / 100, target.lane + 0.5, 16, "#fb7185", target.kind === "boss" ? 20 : 12);
              spawn3DShockwave(target.x / 100, target.lane + 0.5, "#fbbf24", target.kind === "boss" ? 64 : 38);
              addFloating(target.lane, target.x, `+${PERSIAN_DIGITS(pts)}`, "#fef08a");
              safiranAudio.play("boom");
            }
            continue;
          }

          if (proj.x < 0) s.projectiles.splice(i, 1);
        }

        // حرکت تیر توبه فعال در لاین و نابودی تمام دشمنان آن مسیر
        for (const arrow of s.tawbahArrows) {
          if (arrow.status !== "firing") continue;
          arrow.x -= 88 * dt;
          spawn3DParticles(arrow.x / 100, arrow.lane + 0.5, 14, "#fde047", 3);

          for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
            const en = s.enemies[ei];
            if (en.lane === arrow.lane && Math.abs(en.x - arrow.x) <= 7) {
              s.enemies.splice(ei, 1);
              s.defeatedCount += 1;
              const pts = en.kind === "boss" ? 400 : 50;
              s.score += pts;
              spawn3DShockwave(en.x / 100, en.lane + 0.5, "#38bdf8", 44);
              spawn3DParticles(en.x / 100, en.lane + 0.5, 16, "#fde047", 14);
              addFloating(en.lane, en.x, `🏹 +${PERSIAN_DIGITS(pts)}`, "#7dd3fc");
              safiranAudio.play("boom");
            }
          }

          if (arrow.x <= -4) {
            arrow.status = "spent";
          }
        }

        // حرکت دشمنان و فعال‌سازی «تیر توبه» هنگام رسیدن به انتهای هر لاین
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const en = s.enemies[i];
          if (en.slowTimer > 0) en.slowTimer = Math.max(0, en.slowTimer - dt);
          if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
          if (en.burnTimer > 0) en.burnTimer = Math.max(0, en.burnTimer - dt);
          if (en.knockback > 0) {
            en.x = Math.max(0.5, en.x - en.knockback * 12 * dt);
            en.knockback = Math.max(0, en.knockback - dt * 8.5);
          }
          en.walkPhase += dt * (en.slowTimer > 0 ? 4.5 : 9.0);

          if (en.kind === "tardid" && lanesCount > 1 && en.x > 16 && en.x < 78) {
            en.laneShiftCooldown -= dt;
            if (en.laneShiftCooldown <= 0) {
              en.laneShiftCooldown = 4.8;
              const dir = Math.random() < 0.5 ? -1 : 1;
              const nextLane = en.lane + dir;
              if (nextLane >= 0 && nextLane < lanesCount) en.lane = nextLane;
            }
          }

          const effSpeed = en.slowTimer > 0 ? en.speed * 0.48 : en.speed;
          const blockingDef = s.defenders.find(
            (d) => d.type !== "isar" && d.lane === en.lane && Math.abs(en.x - (d.col + 0.5) * colStepPct) < 5
          );

          if (blockingDef) {
            blockingDef.hp -= (en.kind === "boss" ? 42 : 26) * dt;
            if (blockingDef.hp <= 0) {
              const dIdx = s.defenders.indexOf(blockingDef);
              if (dIdx !== -1) s.defenders.splice(dIdx, 1);
              spawn3DParticles((blockingDef.col + 0.5) / colsCount, blockingDef.lane + 0.5, 16, "#f43f5e", 14);
              spawn3DShockwave((blockingDef.col + 0.5) / colsCount, blockingDef.lane + 0.5, "#f43f5e", 40);
              safiranAudio.play("boom");
            }
          } else {
            en.x += effSpeed * dt;
          }

          // بررسی رسیدن دشمن به انتهای لاین (x >= 96): اول تیر توبه شلیک می‌شود!
          if (en.x >= 96) {
            const laneArrow = s.tawbahArrows.find((a) => a.lane === en.lane);
            if (laneArrow && laneArrow.status === "ready") {
              laneArrow.status = "firing";
              laneArrow.x = 98;
              s.screenShake = 8;
              spawn3DShockwave(0.98, en.lane + 0.5, "#fde047", 54);
              addFloating(en.lane, 90, "🏹 تیر توبه شلیک شد!", "#fde047");
              safiranAudio.play("noorWave");
              if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([35, 25, 45]);
              continue;
            }

            if (laneArrow && laneArrow.status === "firing") {
              continue;
            }

            // اگر تیر توبه این لاین قبلاً مصرف شده باشد، خیمه آسیب می‌بیند
            if (en.x >= 99) {
              s.enemies.splice(i, 1);
              s.defeatedCount += 1;
              const damageToTent = en.kind === "boss" ? 65 : 28;
              s.tentHp = Math.max(0, s.tentHp - damageToTent);
              s.screenShake = 8;
              spawn3DShockwave(1.06, en.lane + 0.5, "#f43f5e", 52);
              addFloating(en.lane, 94, `-${PERSIAN_DIGITS(damageToTent)}٪`, "#fda4af");
              safiranAudio.play("lose");
              if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(120);

              if (s.tentHp <= 0) {
                s.running = false;
                onLose(Math.floor(s.score));
                break;
              }
            }
          }
        }

        const anyArrowFiring = s.tawbahArrows.some((a) => a.status === "firing");
        if (s.running && !anyArrowFiring && s.spawnedCount >= mission.wavesCount && s.enemies.length === 0) {
          s.running = false;
          const bonus = Math.round(s.tentHp * 3 + s.energy);
          safiranAudio.play("win");
          onWin(Math.floor(s.score + bonus));
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        p.wx += p.vx * dt;
        p.wy += p.vy * dt;
        p.wz = Math.max(0, p.wz + p.vz * dt);
        p.vz -= 90 * dt;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.life >= p.maxLife) s.particles.splice(i, 1);
      }

      for (let i = s.detachedArms.length - 1; i >= 0; i--) {
        const arm = s.detachedArms[i];
        arm.life += dt;
        arm.wx += arm.vx * dt;
        arm.wy += arm.vy * dt;
        arm.wz += arm.vz * dt;
        arm.vz -= 155 * dt;
        if (arm.wz <= 2) {
          arm.wz = 2;
          arm.vz = Math.abs(arm.vz) * 0.35;
          arm.vRot *= 0.5;
        }
        arm.rot += arm.vRot * dt;
        arm.alpha = Math.max(0, 1 - Math.max(0, (arm.life - 0.55) / 0.6));
        if (arm.life >= arm.maxLife) s.detachedArms.splice(i, 1);
      }

      for (let i = s.shockwaves.length - 1; i >= 0; i--) {
        const sw = s.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * 8 * dt + 25 * dt;
        sw.alpha -= dt * 2.2;
        if (sw.alpha <= 0) s.shockwaves.splice(i, 1);
      }

      for (let i = s.muzzleFlashes.length - 1; i >= 0; i--) {
        const mf = s.muzzleFlashes[i];
        mf.alpha -= dt * 6.5;
        mf.radius += 28 * dt;
        if (mf.alpha <= 0) s.muzzleFlashes.splice(i, 1);
      }

      for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
        const ft = s.floatingTexts[i];
        ft.zOffset += 28 * dt;
        ft.alpha -= dt * 0.85;
        if (ft.alpha <= 0) s.floatingTexts.splice(i, 1);
      }

      s.uiSyncTimer += dt;
      if (s.uiSyncTimer >= 0.12) {
        s.uiSyncTimer = 0;
        setEnergy(Math.floor(s.energy));
        setTentHp(Math.ceil(s.tentHp));
        setScore(Math.floor(s.score));
        setDefeatedCount(s.defeatedCount);
        setUltimateCharge(Math.floor(s.ultimateCharge));
      }

      // ================= رندر صحنه سه‌بعدی =================
      const bgCanvas = getCachedBackground(W, H, dpr);
      ctx.drawImage(bgCanvas, 0, 0);

      ctx.save();
      ctx.scale(dpr, dpr);

      if (s.screenShake > 0) {
        ctx.translate((Math.random() - 0.5) * s.screenShake, (Math.random() - 0.5) * s.screenShake);
      }

      for (const cl of s.clouds) {
        const cx = ((cl.x + s.time * cl.speed) % 115 - 10) * (W / 100);
        const cy = (cl.y / 100) * H;
        drawVolumetricCloud(ctx, cx, cy, cl.scale);
      }

      if (lanesCount <= 2) {
        const treeScale = Math.min(0.84, H / 470);
        const treeY = lanesCount === 1 ? H * 0.45 : H * 0.40;
        drawVolumetricTree(W * 0.24, treeY, treeScale, 0);
        drawVolumetricTree(W * 0.52, treeY - 4, treeScale * 0.92, 1);
        drawVolumetricTree(W * 0.78, treeY, treeScale, 2);
      }

      // تخته سنگی سه‌بعدی و چمنزار شطرنجی
      const pTL = project3D(0, 0, 0);
      const pTR = project3D(1.19, 0, 0);
      const pBR = project3D(1.19, lanesCount, 0);
      const pBL = project3D(0, lanesCount, 0);
      const slabH = 22;
      const grain = getGrainPattern(ctx);

      ctx.fillStyle = "rgba(3, 25, 18, 0.52)";
      ctx.beginPath();
      ctx.roundRect(pBL.x - 10, pBL.y + slabH - 4, pBR.x - pBL.x + 22, 16, 8);
      ctx.fill();

      const wallGrad = ctx.createLinearGradient(0, pBL.y, 0, pBL.y + slabH);
      wallGrad.addColorStop(0, "#92400e");
      wallGrad.addColorStop(0.5, "#78350f");
      wallGrad.addColorStop(1, "#290e02");
      ctx.fillStyle = wallGrad;
      ctx.beginPath();
      ctx.moveTo(pBL.x - 6, pBL.y);
      ctx.lineTo(pBR.x + 6, pBR.y);
      ctx.lineTo(pBR.x + 6, pBR.y + slabH);
      ctx.lineTo(pBL.x - 6, pBL.y + slabH);
      ctx.closePath();
      ctx.fill();

      if (grain) {
        ctx.fillStyle = grain;
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(28, 10, 2, 0.45)";
      ctx.lineWidth = 1.4;
      for (let b = 1; b <= colsCount + 1; b++) {
        const bx = pBL.x + ((pBR.x - pBL.x) * b) / (colsCount + 2);
        ctx.beginPath();
        ctx.moveTo(bx, pBL.y + 1);
        ctx.lineTo(bx, pBL.y + slabH - 1);
        ctx.stroke();
      }

      const frameStone = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pBR.y);
      frameStone.addColorStop(0, "#d97706");
      frameStone.addColorStop(0.5, "#b45309");
      frameStone.addColorStop(1, "#78350f");
      ctx.fillStyle = frameStone;
      ctx.beginPath();
      ctx.moveTo(pTL.x - 5, pTL.y - 4);
      ctx.lineTo(pTR.x + 5, pTR.y - 4);
      ctx.lineTo(pBR.x + 6, pBR.y + 3);
      ctx.lineTo(pBL.x - 6, pBL.y + 3);
      ctx.closePath();
      ctx.fill();

      const bridgeGrad = ctx.createLinearGradient(pTL.x - 24, pTL.y, pBL.x - 4, pBL.y);
      bridgeGrad.addColorStop(0, "#cbd5e1");
      bridgeGrad.addColorStop(1, "#64748b");
      ctx.fillStyle = bridgeGrad;
      ctx.beginPath();
      ctx.moveTo(pTL.x - 22, pTL.y + 1);
      ctx.lineTo(pTL.x - 4, pTL.y + 1);
      ctx.lineTo(pBL.x - 4, pBL.y - 1);
      ctx.lineTo(pBL.x - 24, pBL.y - 1);
      ctx.closePath();
      ctx.fill();

      for (let r = 0; r < lanesCount; r++) {
        for (let c = 0; c < colsCount; c++) {
          const x0 = c / colsCount;
          const x1 = (c + 1) / colsCount;
          const q00 = project3D(x0, r, 0);
          const q10 = project3D(x1, r, 0);
          const q11 = project3D(x1, r + 1, 0);
          const q01 = project3D(x0, r + 1, 0);

          const isChecker = (r + c) % 2 === 0;
          const isHovered = hoverTileRef.current?.lane === r && hoverTileRef.current?.col === c;
          const isTutTarget = tutorialStep === 1 && r === 0 && c === colsCount - 2;
          const isOccupied = s.defenders.some((d) => d.lane === r && d.col === c);

          ctx.fillStyle = isHovered && draggingCardRef.current
            ? isOccupied
              ? "rgba(251, 113, 133, 0.85)"
              : "#fde047"
            : isTutTarget
            ? `rgba(250, 204, 21, ${0.85 + 0.14 * Math.sin(s.time * 6)})`
            : isHovered
            ? "#bef264"
            : isChecker
            ? "#4ade80"
            : "#22c55e";

          ctx.beginPath();
          ctx.moveTo(q00.x, q00.y);
          ctx.lineTo(q10.x, q10.y);
          ctx.lineTo(q11.x, q11.y);
          ctx.lineTo(q01.x, q01.y);
          ctx.closePath();
          ctx.fill();

          if (grain) {
            ctx.fillStyle = grain;
            ctx.fill();
          }

          ctx.strokeStyle = isTutTarget ? "#b45309" : "rgba(6, 78, 59, 0.28)";
          ctx.lineWidth = isTutTarget ? 2 : 0.9;
          ctx.stroke();

          // جزئیات طبیعی داخل هر کاشی چمن (شبدرهای سبز تیره + گل‌های ریز قرمز و زرد مثل PvZ)
          const midX = (q00.x + q11.x) * 0.5;
          const midY = (q00.y + q11.y) * 0.5;
          const hash = (r * 13 + c * 7) % 5;
          ctx.fillStyle = "rgba(5, 46, 22, 0.22)";
          ctx.beginPath();
          ctx.arc(midX - 8, midY + 3, 2.2, 0, Math.PI * 2);
          ctx.arc(midX + 9, midY - 4, 1.8, 0, Math.PI * 2);
          ctx.fill();

          if (hash === 1 || hash === 3) {
            ctx.fillStyle = hash === 1 ? "#ef4444" : "#facc15";
            ctx.beginPath();
            ctx.arc(midX + (hash === 1 ? 6 : -7), midY + 5, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // حاشیه علفی دندانه‌دار روی لبه پایینی و بالایی چمنزار (Grass Fringe مشابه PvZ)
      const fringeSteps = colsCount * 5;
      ctx.fillStyle = "#15803d";
      for (let f = 0; f < fringeSteps; f++) {
        const fx = pBL.x + ((pBR.x - pBL.x) * (f + 0.5)) / fringeSteps;
        const fy = pBL.y + ((pBR.y - pBL.y) * (f + 0.5)) / fringeSteps;
        const bladeH = 4 + (f % 3) * 2;
        ctx.beginPath();
        ctx.moveTo(fx - 3.5, fy - 1);
        ctx.lineTo(fx, fy + bladeH);
        ctx.lineTo(fx + 3.5, fy - 1);
        ctx.closePath();
        ctx.fill();
      }

      // ================= ارگ و بارگاه مجلل و ارتقایافته خیمه نور =================
      const c00 = project3D(1.0, 0, 0);
      const c10 = project3D(1.19, 0, 0);
      const c11 = project3D(1.19, lanesCount, 0);
      const c01 = project3D(1.0, lanesCount, 0);

      // سکوی مرمرین فیروزه‌ای-طلایی ارگ
      const marbleGrad = ctx.createLinearGradient(c00.x, c00.y, c11.x, c11.y);
      marbleGrad.addColorStop(0, "#047857");
      marbleGrad.addColorStop(0.5, "#10b981");
      marbleGrad.addColorStop(1, "#022c22");
      ctx.fillStyle = marbleGrad;
      ctx.beginPath();
      ctx.moveTo(c00.x, c00.y);
      ctx.lineTo(c10.x, c10.y);
      ctx.lineTo(c11.x, c11.y);
      ctx.lineTo(c01.x, c01.y);
      ctx.closePath();
      ctx.fill();

      // حاشیه طلایی دور بارگاه خیمه
      ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const citCenter = project3D(1.105, lanesCount * 0.5, 0);
      const citMid = project3D(1.105, lanesCount * 0.5, 34);
      const citPeak = project3D(1.105, lanesCount * 0.5, 72);
      const cScale = citCenter.scale;

      // هاله عظیم نورانی خیمه ارتقایافته
      const tentAura = ctx.createRadialGradient(
        citCenter.x,
        citCenter.y - 16 * cScale,
        4,
        citCenter.x,
        citCenter.y - 10 * cScale,
        78 * cScale
      );
      tentAura.addColorStop(0, "rgba(255, 251, 235, 0.96)");
      tentAura.addColorStop(0.45, "rgba(253, 224, 71, 0.45)");
      tentAura.addColorStop(0.75, "rgba(52, 211, 153, 0.25)");
      tentAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = tentAura;
      ctx.beginPath();
      ctx.arc(citCenter.x, citCenter.y - 12 * cScale, 78 * cScale, 0, Math.PI * 2);
      ctx.fill();

      // پله‌های مرمرین جلو خیمه
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(citCenter.x, citCenter.y + 4 * cScale, 36 * cScale, 13 * cScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.ellipse(citCenter.x, citCenter.y + 2 * cScale, 32 * cScale, 11 * cScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const baseHalfW = 32 * cScale;
      const baseDepthY = 12 * cScale;

      // بدنه پایینی خیمه دوطبقه (وجه چپ روشن و وجه راست سایه‌دار)
      const tentLeft = ctx.createLinearGradient(citCenter.x - baseHalfW, citCenter.y, citPeak.x, citPeak.y);
      tentLeft.addColorStop(0, "#059669");
      tentLeft.addColorStop(0.6, "#10b981");
      tentLeft.addColorStop(1, "#6ee7b7");
      ctx.fillStyle = tentLeft;
      ctx.beginPath();
      ctx.moveTo(citPeak.x, citPeak.y);
      ctx.lineTo(citCenter.x - baseHalfW, citCenter.y + baseDepthY * 0.3);
      ctx.lineTo(citCenter.x, citCenter.y + baseDepthY);
      ctx.closePath();
      ctx.fill();

      const tentRight = ctx.createLinearGradient(citPeak.x, citPeak.y, citCenter.x + baseHalfW, citCenter.y);
      tentRight.addColorStop(0, "#047857");
      tentRight.addColorStop(1, "#022c22");
      ctx.fillStyle = tentRight;
      ctx.beginPath();
      ctx.moveTo(citPeak.x, citPeak.y);
      ctx.lineTo(citCenter.x + baseHalfW, citCenter.y + baseDepthY * 0.3);
      ctx.lineTo(citCenter.x, citCenter.y + baseDepthY);
      ctx.closePath();
      ctx.fill();

      // کتیبه طلایی میانی دور تاج خیمه
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.4 * cScale;
      ctx.beginPath();
      ctx.moveTo(citMid.x - 16 * cScale, citMid.y);
      ctx.lineTo(citMid.x, citMid.y + 5 * cScale);
      ctx.lineTo(citMid.x + 16 * cScale, citMid.y);
      ctx.stroke();

      // درگاه قوسی نورانی خیمه با قاب طلایی
      ctx.fillStyle = "#b45309";
      ctx.beginPath();
      ctx.arc(citCenter.x - 5 * cScale, citCenter.y + 1 * cScale, 7.5 * cScale, Math.PI, 0);
      ctx.lineTo(citCenter.x + 2.5 * cScale, citCenter.y + 10 * cScale);
      ctx.lineTo(citCenter.x - 12.5 * cScale, citCenter.y + 10 * cScale);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fffbeb";
      ctx.beginPath();
      ctx.arc(citCenter.x - 5 * cScale, citCenter.y + 1.5 * cScale, 5.5 * cScale, Math.PI, 0);
      ctx.lineTo(citCenter.x + 0.5 * cScale, citCenter.y + 9.5 * cScale);
      ctx.lineTo(citCenter.x - 10.5 * cScale, citCenter.y + 9.5 * cScale);
      ctx.closePath();
      ctx.fill();

      // دو ستون مشعل‌دار فیروزه‌ای در طرفین ورودی خیمه
      for (const side of [-1, 1]) {
        const px = citCenter.x + side * 24 * cScale;
        const py = citCenter.y + 4 * cScale;
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(px - 2.5 * cScale, py - 18 * cScale, 5 * cScale, 18 * cScale);
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(px, py - 21 * cScale, (3.5 + Math.sin(s.time * 12 + side) * 0.8) * cScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // علم و پرچم طلایی در اهتزاز بر فراز خیمه
      const flagWave = Math.sin(s.time * 6) * 3.5 * cScale;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(citPeak.x, citPeak.y);
      ctx.lineTo(citPeak.x, citPeak.y - 20 * cScale);
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(citPeak.x, citPeak.y - 21 * cScale, 3.2 * cScale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(citPeak.x, citPeak.y - 19 * cScale);
      ctx.quadraticCurveTo(
        citPeak.x + 12 * cScale,
        citPeak.y - 23 * cScale + flagWave,
        citPeak.x + 22 * cScale,
        citPeak.y - 15 * cScale + flagWave
      );
      ctx.lineTo(citPeak.x, citPeak.y - 11 * cScale);
      ctx.closePath();
      ctx.fill();

      // رندر تیرهای توبه در انتهای هر لاین (هم در حالت آماده و هم هنگام شلیک)
      for (const arrow of s.tawbahArrows) {
        if (arrow.status === "spent") continue;
        const aGround = project3D(arrow.x / 100, arrow.lane + 0.5, 0);
        const aPos = project3D(arrow.x / 100, arrow.lane + 0.5, 13);
        drawTawbahArrow(ctx, aPos, aGround, s.time, arrow.status === "firing");
      }

      // ================= مرتب‌سازی عمق و رسم کاراکترها و برج‌ها =================
      type RenderableEntity =
        | { kind: "defender"; depth: number; data: DefenderUnit }
        | { kind: "enemy"; depth: number; data: EnemyUnit }
        | { kind: "orb"; depth: number; data: NoorOrb };

      const drawList: RenderableEntity[] = [
        ...s.defenders.map((d) => ({
          kind: "defender" as const,
          depth: d.lane + 0.5,
          data: d,
        })),
        ...s.enemies.map((e) => ({
          kind: "enemy" as const,
          depth: e.lane + 0.5,
          data: e,
        })),
        ...s.orbs.map((o) => ({
          kind: "orb" as const,
          depth: o.lane + 0.5,
          data: o,
        })),
      ].sort((a, b) => a.depth - b.depth);

      for (const item of drawList) {
        if (item.kind === "defender") {
          const def = item.data;
          const wx = (def.col + 0.5) / colsCount + def.recoil * 0.008;
          const wy = def.lane + 0.5;
          const base = project3D(wx, wy, 0);
          const top = project3D(wx, wy, 34);
          drawDetailedDefender(ctx, def.type, def.level, s.time, def.col, def.lane, def.hp, def.maxHp, base, top, def.recoil);
        } else if (item.kind === "orb") {
          const orb = item.data;
          const bob = Math.sin(orb.bobPhase) * 5;
          const groundPos = project3D(orb.x / 100, orb.lane + 0.5, 0);
          const orbPos = project3D(orb.x / 100, orb.lane + 0.5, 16 + bob);

          ctx.fillStyle = "rgba(6, 24, 18, 0.45)";
          ctx.beginPath();
          ctx.ellipse(groundPos.x + 3 * groundPos.scale, groundPos.y + 2 * groundPos.scale, 10 * groundPos.scale, 4 * groundPos.scale, -0.2, 0, Math.PI * 2);
          ctx.fill();

          const orbG = ctx.createRadialGradient(
            orbPos.x - 3 * orbPos.scale,
            orbPos.y - 3 * orbPos.scale,
            1,
            orbPos.x,
            orbPos.y,
            13 * orbPos.scale
          );
          orbG.addColorStop(0, "#ffffff");
          orbG.addColorStop(0.45, "#fde047");
          orbG.addColorStop(1, "#d97706");
          ctx.fillStyle = orbG;
          ctx.beginPath();
          ctx.arc(orbPos.x, orbPos.y, 11 * orbPos.scale, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const en = item.data;
          const bounce = Math.abs(Math.sin(en.walkPhase)) * 5;
          const groundPos = project3D(en.x / 100, en.lane + 0.5, 0);
          const bodyPos = project3D(en.x / 100, en.lane + 0.5, 15 + bounce);
          drawDetailedEnemy(
            ctx,
            en.kind,
            en.hp,
            en.maxHp,
            en.slowTimer,
            en.hitFlash,
            en.walkPhase,
            s.time,
            groundPos,
            bodyPos,
            en.name,
            en.burnTimer
          );
        }
      }

      const bottomTreeScale = Math.min(0.92, H / 435);
      drawVolumetricTree(W * 0.08, H * 0.95, bottomTreeScale, 1);
      drawVolumetricTree(W * 0.92, H * 0.95, bottomTreeScale, 2);

      // فلش نوری دهانه برج
      for (const mf of s.muzzleFlashes) {
        const mPos = project3D(mf.wx, mf.wy, mf.wz);
        ctx.save();
        ctx.globalAlpha = Math.max(0, mf.alpha);
        const mGrad = ctx.createRadialGradient(mPos.x, mPos.y, 1, mPos.x, mPos.y, mf.radius * mPos.scale);
        mGrad.addColorStop(0, "#ffffff");
        mGrad.addColorStop(0.45, mf.color);
        mGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(mPos.x, mPos.y, mf.radius * mPos.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // پرتابه‌های نوری سه‌بعدی
      for (const proj of s.projectiles) {
        const pPos = project3D(proj.x / 100, proj.lane + 0.5, proj.z);
        const gPos = project3D(proj.x / 100, proj.lane + 0.5, 0);
        const sc = pPos.scale;
        const mainColor =
          proj.color === "ilm"
            ? "#38bdf8"
            : proj.color === "super"
            ? "#38bdf8"
            : proj.color === "amber"
            ? "#f59e0b"
            : "#c084fc";

        ctx.fillStyle = "rgba(6, 24, 18, 0.32)";
        ctx.beginPath();
        ctx.ellipse(gPos.x, gPos.y, 7 * sc, 2.5 * sc, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let t = 0; t < proj.trail.length; t++) {
          const tr = proj.trail[t];
          const tPos = project3D(tr.x / 100, proj.lane + 0.5, tr.z);
          const ratio = (t + 1) / proj.trail.length;
          ctx.fillStyle = proj.color === "super" && t % 2 === 0 ? "#fde047" : mainColor;
          ctx.globalAlpha = tr.alpha * 0.65;
          ctx.beginPath();
          ctx.arc(tPos.x, tPos.y, (2.2 + ratio * 4.2) * sc, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        const pGlow = ctx.createRadialGradient(pPos.x, pPos.y, 1, pPos.x, pPos.y, 16 * sc);
        pGlow.addColorStop(0, "#ffffff");
        pGlow.addColorStop(0.45, mainColor);
        pGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(pPos.x, pPos.y, 16 * sc, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pPos.x - 1 * sc, pPos.y, 4.2 * sc, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const sw of s.shockwaves) {
        const swPos = project3D(sw.wx, sw.wy, 0);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(swPos.x, swPos.y, sw.radius * swPos.scale, sw.radius * 0.45 * swPos.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const arm of s.detachedArms) {
        const aPos = project3D(arm.wx, arm.wy, arm.wz);
        drawDetachedArmPart(ctx, arm.kind, arm.rot, arm.alpha, aPos);
      }

      for (const p of s.particles) {
        const ptPos = project3D(p.wx, p.wy, p.wz);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(ptPos.x, ptPos.y, p.size * ptPos.scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const activeFont = typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily || "sans-serif" : "sans-serif"; ctx.font = `700 12px ${activeFont}`;
      ctx.textAlign = "center";
      for (const ft of s.floatingTexts) {
        const fPos = project3D(ft.x / 100, ft.lane + 0.5, ft.zOffset);
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = "rgba(9, 14, 28, 0.75)";
        ctx.fillText(ft.text, fPos.x + 1, fPos.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, fPos.x, fPos.y);
      }
      ctx.globalAlpha = 1;

      if (s.waveFlash > 0) {
        ctx.fillStyle = `rgba(253, 224, 71, ${s.waveFlash * 0.35})`;
        ctx.fillRect(0, 0, W, H);
      }

      // نوار پیشرفت مرحله (Level Progress Meter با پرچم موج نهایی و نشانگر سر دشمن شبیه PvZ)
      const progW = Math.min(185, W * 0.28);
      const progH = 12;
      const progX = W - progW - 16;
      const progY = H - 24;
      const progressRatio = Math.min(1, Math.max(0.04, s.defeatedCount / Math.max(1, mission.wavesCount)));

      // قاب سنگی-چوبی نوار پیشرفت
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(progX, progY, progW, progH, 6);
      ctx.fill();
      ctx.stroke();

      // پر شدن نوار از راست به چپ
      const fillW = (progW - 4) * progressRatio;
      const pGrad = ctx.createLinearGradient(progX, progY, progX + progW, progY);
      pGrad.addColorStop(0, "#facc15");
      pGrad.addColorStop(0.5, "#4ade80");
      pGrad.addColorStop(1, "#16a34a");
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(progX + progW - 2 - fillW, progY + 2, fillW, progH - 4, 4);
      ctx.fill();

      // پرچم سرخ موج نهایی در انتهای نوار (سمت چپ)
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(progX + 8, progY + 2);
      ctx.lineTo(progX + 8, progY - 11);
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(progX + 8, progY - 11);
      ctx.lineTo(progX + 18, progY - 8);
      ctx.lineTo(progX + 8, progY - 5);
      ctx.closePath();
      ctx.fill();

      // نشانگر سر کاراکتر دشمن روی نقطه پیشرفت
      const headMarkerX = progX + progW - 2 - fillW;
      ctx.fillStyle = "#9333ea";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(headMarkerX, progY + progH / 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(headMarkerX - 2, progY + progH / 2 - 1, 1.5, 0, Math.PI * 2);
      ctx.arc(headMarkerX + 2, progY + progH / 2 - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // برچسب شماره مرحله
      ctx.fillStyle = "#fef08a";
      ctx.font = `700 10px ${typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily || "sans-serif" : "sans-serif"}`;
      ctx.textAlign = "right";
      ctx.fillText(`مرحله ${PERSIAN_DIGITS(mission.id)}`, progX - 8, progY + 10);

      ctx.restore();
      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [mission, lanesCount, colsCount, tutorialStep, playTone, onWin, onLose]);

  const handleStartBattleFromStory = () => {
    setShowStoryIntro(false);
    if (tutorialStep === 0) {
      simRef.current.paused = false;
    }
    safiranAudio.play("place");
  };

  useEffect(() => {
    if (!draggingCard) return;

    const handleWindowPointerMove = (e: PointerEvent) => {
      const stagePt = mapClientToStage(e.clientX, e.clientY);
      setDragPos(stagePt);
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const stageW = canvas.clientWidth;
      const stageH = canvas.clientHeight;
      const px = isPortraitMobileRef.current
        ? ((e.clientY - rect.top) / Math.max(1, rect.height)) * stageW
        : e.clientX - rect.left;
      const py = isPortraitMobileRef.current
        ? ((rect.right - e.clientX) / Math.max(1, rect.width)) * stageH
        : e.clientY - rect.top;

      if (px >= 0 && px <= stageW && py >= 0 && py <= stageH) {
        const { wx, wy } = unprojectGround(px, py);
        if (wx >= 0 && wx <= 1 && wy >= 0 && wy <= lanesCount) {
          hoverTileRef.current = {
            col: Math.min(colsCount - 1, Math.max(0, Math.floor(wx * colsCount))),
            lane: Math.min(lanesCount - 1, Math.max(0, Math.floor(wy))),
          };
          return;
        }
      }
      hoverTileRef.current = null;
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const cardType = draggingCardRef.current;
      draggingCardRef.current = null;
      setDraggingCard(null);
      setDragPos(null);

      const canvas = canvasRef.current;
      const s = simRef.current;
      if (!cardType || !canvas || !s.running) {
        hoverTileRef.current = null;
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const stageW = canvas.clientWidth;
      const stageH = canvas.clientHeight;
      const px = isPortraitMobileRef.current
        ? ((e.clientY - rect.top) / Math.max(1, rect.height)) * stageW
        : e.clientX - rect.left;
      const py = isPortraitMobileRef.current
        ? ((rect.right - e.clientX) / Math.max(1, rect.width)) * stageH
        : e.clientY - rect.top;

      if (px >= 0 && px <= stageW && py >= 0 && py <= stageH) {
        const { wx, wy } = unprojectGround(px, py);
        if (wx >= 0 && wx <= 1 && wy >= 0 && wy <= lanesCount) {
          const col = Math.min(colsCount - 1, Math.max(0, Math.floor(wx * colsCount)));
          const lane = Math.min(lanesCount - 1, Math.max(0, Math.floor(wy)));
          const colStepPct = 100 / colsCount;
          const tileWx = (col + 0.5) / colsCount;
          const tileWy = lane + 0.5;

          const existing = s.defenders.find((d) => d.lane === lane && d.col === col);
          if (existing) {
            if (existing.type === cardType && existing.level < 3 && cardType !== "isar") {
              const upgradeCost = Math.round(DEFENDER_CATALOG[existing.type].cost * 0.85 * existing.level);
              if (s.energy >= upgradeCost) {
                s.energy -= upgradeCost;
                existing.level += 1;
                existing.maxHp = Math.round(existing.maxHp * 1.4);
                existing.hp = existing.maxHp;
                spawn3DShockwave(tileWx, tileWy, "#facc15", 38);
                spawn3DParticles(tileWx, tileWy, 18, "#facc15", 12);
                addFloating(lane, (col + 0.5) * colStepPct, `⬆ سطح ${PERSIAN_DIGITS(existing.level)}`, "#a7f3d0");
                setEnergy(Math.floor(s.energy));
                safiranAudio.play("upgrade");
              }
            }
          } else {
            const spec = DEFENDER_CATALOG[cardType];
            if (s.energy >= spec.cost) {
              s.energy -= spec.cost;
              s.defenders.push({
                id: `${lane}-${col}-${Date.now()}`,
                lane,
                col,
                type: cardType,
                level: 1,
                hp: spec.maxHp,
                maxHp: spec.maxHp,
                cooldown: 0.25,
                recoil: 0,
                fuseTimer: cardType === "isar" ? 0.35 : undefined,
              });

              spawn3DShockwave(tileWx, tileWy, spec.accentColor, 34);
              spawn3DParticles(tileWx, tileWy, 14, spec.accentColor, 10);

              if (tutorialStep === 1) {
                setTutorialStep(2);
              }

              setEnergy(Math.floor(s.energy));
              safiranAudio.play("place");
              if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(14);
            }
          }
        }
      }

      hoverTileRef.current = null;
    };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
    window.addEventListener("pointercancel", handleWindowPointerUp);
    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerUp);
      window.removeEventListener("pointercancel", handleWindowPointerUp);
    };
  }, [draggingCard, lanesCount, colsCount, tutorialStep, playTone]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const s = simRef.current;
    if (!canvas || !s.running) return;

    const rect = canvas.getBoundingClientRect();
    const stageW = canvas.clientWidth;
    const stageH = canvas.clientHeight;
    const px = isPortraitMobileRef.current
      ? ((e.clientY - rect.top) / Math.max(1, rect.height)) * stageW
      : e.clientX - rect.left;
    const py = isPortraitMobileRef.current
      ? ((rect.right - e.clientX) / Math.max(1, rect.width)) * stageH
      : e.clientY - rect.top;

    for (let i = s.orbs.length - 1; i >= 0; i--) {
      const orb = s.orbs[i];
      const oPos = project3D(orb.x / 100, orb.lane + 0.5, 16);
      if (Math.hypot(px - oPos.x, py - oPos.y) <= 28) {
        s.orbs.splice(i, 1);
        s.energy = Math.min(450, s.energy + orb.value);
        spawn3DParticles(orb.x / 100, orb.lane + 0.5, 16, "#facc15", 12);
        spawn3DShockwave(orb.x / 100, orb.lane + 0.5, "#fde047", 36);
        addFloating(orb.lane, orb.x, `✨ +${PERSIAN_DIGITS(orb.value)}`, "#fef08a");
        safiranAudio.play("upgrade");
        setEnergy(Math.floor(s.energy));
        return;
      }
    }

    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const en = s.enemies[i];
      const ePos = project3D(en.x / 100, en.lane + 0.5, 15);
      if (Math.hypot(px - ePos.x, py - ePos.y) <= 26) {
        const wasAboveHalf = en.hp > en.maxHp * 0.5;
        en.hp -= 7;
        if (wasAboveHalf && en.hp > 0 && en.hp <= en.maxHp * 0.5) {
          spawnDetachedArm(en.x / 100, en.lane + 0.5, en.kind);
          addFloating(en.lane, en.x, "💥 قطع دست!", "#fda4af");
        }
        en.hitFlash = 0.16;
        spawn3DParticles(en.x / 100, en.lane + 0.5, 16, "#38bdf8", 8);
        safiranAudio.play("zap");
        if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(10);

        if (tutorialStep === 2) {
          setTutorialStep(0);
          s.paused = false;
        }

        if (en.hp <= 0) {
          s.enemies.splice(i, 1);
          s.defeatedCount += 1;
          const pts = en.kind === "boss" ? 400 : 50;
          s.score += pts;
          s.energy = Math.min(450, s.energy + (en.kind === "boss" ? 60 : 12));
          s.ultimateCharge = Math.min(100, s.ultimateCharge + (en.kind === "boss" ? 35 : 12));
          spawn3DShockwave(en.x / 100, en.lane + 0.5, "#38bdf8", 40);
          addFloating(en.lane, en.x, `⚡ +${PERSIAN_DIGITS(pts)}`, "#bae6fd");
          safiranAudio.play("boom");
        } else {
          addFloating(en.lane, en.x, "⚡", "#fef08a");
        }
        return;
      }
    }

    const { wx, wy } = unprojectGround(px, py);
    if (wx >= 0 && wx <= 1 && wy >= 0 && wy <= lanesCount) {
      const col = Math.min(colsCount - 1, Math.max(0, Math.floor(wx * colsCount)));
      const lane = Math.min(lanesCount - 1, Math.max(0, Math.floor(wy)));
      const colStepPct = 100 / colsCount;
      const tileWx = (col + 0.5) / colsCount;
      const tileWy = lane + 0.5;

      const existingIdx = s.defenders.findIndex((d) => d.lane === lane && d.col === col);
      if (existingIdx !== -1) {
        const existing = s.defenders[existingIdx];
        if (recycleMode) {
          const refund = Math.round(DEFENDER_CATALOG[existing.type].cost * 0.7 * existing.level);
          s.defenders.splice(existingIdx, 1);
          s.energy = Math.min(450, s.energy + refund);
          spawn3DParticles(tileWx, tileWy, 12, "#34d399", 10);
          addFloating(lane, (col + 0.5) * colStepPct, `♻ +${PERSIAN_DIGITS(refund)}`, "#a7f3d0");
          setRecycleMode(false);
          setEnergy(Math.floor(s.energy));
          safiranAudio.play("place");
          return;
        }

        if (existing.level >= 3 || existing.type === "isar") return;
        const upgradeCost = Math.round(DEFENDER_CATALOG[existing.type].cost * 0.85 * existing.level);
        if (s.energy < upgradeCost) return;

        s.energy -= upgradeCost;
        existing.level += 1;
        existing.maxHp = Math.round(existing.maxHp * 1.4);
        existing.hp = existing.maxHp;
        spawn3DShockwave(tileWx, tileWy, "#facc15", 38);
        spawn3DParticles(tileWx, tileWy, 18, "#facc15", 12);
        addFloating(lane, (col + 0.5) * colStepPct, `⬆ سطح ${PERSIAN_DIGITS(existing.level)}`, "#a7f3d0");
        setEnergy(Math.floor(s.energy));
        safiranAudio.play("upgrade");
        return;
      }

      if (recycleMode) {
        setRecycleMode(false);
        return;
      }

      // پشتیبانی از کاشت با لمس مستقیم خانه خالی (علاوه بر کشیدن و رها کردن) برای موبایل
      const spec = DEFENDER_CATALOG[selectedCard];
      if (s.energy >= spec.cost) {
        s.energy -= spec.cost;
        s.defenders.push({
          id: `${lane}-${col}-${Date.now()}`,
          lane,
          col,
          type: selectedCard,
          level: 1,
          hp: spec.maxHp,
          maxHp: spec.maxHp,
          cooldown: 0.25,
          recoil: 0,
          fuseTimer: selectedCard === "isar" ? 0.35 : undefined,
        });
        spawn3DShockwave(tileWx, tileWy, spec.accentColor, 34);
        spawn3DParticles(tileWx, tileWy, 14, spec.accentColor, 10);
        setEnergy(Math.floor(s.energy));
        safiranAudio.play("place");
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const stageW = canvas.clientWidth;
    const stageH = canvas.clientHeight;
    const px = isPortraitMobileRef.current
      ? ((e.clientY - rect.top) / Math.max(1, rect.height)) * stageW
      : e.clientX - rect.left;
    const py = isPortraitMobileRef.current
      ? ((rect.right - e.clientX) / Math.max(1, rect.width)) * stageH
      : e.clientY - rect.top;
    const { wx, wy } = unprojectGround(px, py);

    if (wx >= 0 && wx <= 1 && wy >= 0 && wy <= lanesCount) {
      hoverTileRef.current = {
        col: Math.min(colsCount - 1, Math.max(0, Math.floor(wx * colsCount))),
        lane: Math.min(lanesCount - 1, Math.max(0, Math.floor(wy))),
      };
    } else {
      hoverTileRef.current = null;
    }
  };

  const triggerNoorUltimate = () => {
    const s = simRef.current;
    if (!s.running || s.ultimateCharge < 100) return;

    s.ultimateCharge = 0;
    s.waveFlash = 1;
    s.screenShake = 10;
    setUltimateCharge(0);
    safiranAudio.play("noorWave");
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([40, 30, 60]);

    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const en = s.enemies[i];
      en.hp -= 190;
      en.slowTimer = 4.5;
      spawn3DParticles(en.x / 100, en.lane + 0.5, 16, "#fde047", 12);
      if (en.hp <= 0) {
        s.enemies.splice(i, 1);
        s.defeatedCount += 1;
        s.score += en.kind === "boss" ? 400 : 50;
      }
    }
    setDefeatedCount(s.defeatedCount);
    setScore(Math.floor(s.score));
  };

  const activeCardInfo = draggingCard ? DEFENDER_CATALOG[draggingCard] : null;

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
        className={
          isPortraitMobile
            ? "flex flex-col overflow-hidden bg-[#050814]"
            : desktopPhoneFrame
            ? "relative flex h-[410px] w-[880px] max-w-full flex-col overflow-hidden rounded-[2rem] border-4 border-slate-700 bg-[#050814] shadow-[0_0_80px_rgba(251,191,36,0.28)]"
            : "flex h-full w-full flex-col bg-[#050814]"
        }
      >
        {showStoryIntro && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-[#13224a] to-[#080d22] p-5 text-right shadow-2xl space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-0.5 text-[11px] font-black text-amber-300">
                  {mission.season} {" • مرحله "} {PERSIAN_DIGITS(mission.id)}
                </span>
                <span className="text-[11px] font-bold text-cyan-300">
                  {"فرمانده تاریکی: "} {mission.bossName}
                </span>
              </div>

              <div className="space-y-1.5 border-b border-white/10 pb-3">
                <h2 className="text-base sm:text-lg font-black text-white">
                  {mission.title}
                </h2>
                <p className="text-xs leading-6 text-slate-300">
                  {mission.dossierStory}
                </p>
              </div>

              {newlyUnlockedType ? (
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-950/35 p-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-black/40">
                    <DefenderSvg type={newlyUnlockedType} level={2} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-emerald-300">
                      {"✨ نیروی جدید در این عملیات آزاد شد:"}
                    </span>
                    <h3 className="text-sm font-black text-white">
                      {DEFENDER_CATALOG[newlyUnlockedType].name} {" (هزینه: "} {PERSIAN_DIGITS(DEFENDER_CATALOG[newlyUnlockedType].cost)} {")"}
                    </h3>
                    <p className="text-[11px] text-slate-300 leading-5">
                      {DEFENDER_CATALOG[newlyUnlockedType].detailedGuide}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-cyan-400/25 bg-cyan-950/25 px-3.5 py-2.5 text-xs text-cyan-100">
                  {"🎯 هدف عملیات: با چیدمان هوشمند برج‌ها در "}
                  <strong>{PERSIAN_DIGITS(lanesCount)} {" مسیر"}</strong>
                  {"، اجازه نده نیروهای تاریکی به خیمه نور برسند."}
                </div>
              )}

              <button
                type="button"
                onClick={handleStartBattleFromStory}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.99]"
              >
                {"ورود به میدان نبرد سه‌بعدی ◄"}
              </button>
            </div>
          </div>
        )}



        <div className="flex items-center justify-between gap-1.5 border-b border-amber-400/30 bg-[#0b132b]/95 px-2 py-1 sm:px-3 sm:py-1.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="rounded-xl border border-amber-400/50 bg-gradient-to-b from-amber-500/30 to-amber-900/40 px-2.5 py-1 text-xs font-black text-amber-300 tabular-nums">
              {"✨ "}{PERSIAN_DIGITS(energy)}
            </span>
            <span
              className={`rounded-xl border px-2.5 py-1 text-xs font-black tabular-nums ${
                tentHp <= 35
                  ? "border-rose-400 bg-rose-500/25 text-rose-200 animate-pulse"
                  : "border-emerald-400/50 bg-emerald-500/25 text-emerald-200"
              }`}
            >
              {"⛺ خیمه: "}{PERSIAN_DIGITS(tentHp)}{"٪"}
            </span>
            <span className="hidden sm:inline-block rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-xs font-black text-cyan-200 tabular-nums">
              {"موج: "}{PERSIAN_DIGITS(defeatedCount)}/{PERSIAN_DIGITS(mission.wavesCount)}
            </span>
          </div>

          <div className="hidden xs:block sm:block text-center truncate max-w-[34%] sm:max-w-[40%]">
            {tutorialStep === 1 ? (
              <span className="text-[11px] font-black text-amber-300 animate-pulse">
                {"👆 گام ۱: کارت «مناره نور» را بکش و روی خانه طلایی رها کن!"}
              </span>
            ) : tutorialStep === 2 ? (
              <span className="text-[11px] font-black text-cyan-300 animate-pulse">
                {"⚡ گام ۲: حالا روی دشمن غفلت بزن تا صاعقه بخورد!"}
              </span>
            ) : activeCardInfo ? (
              <span className="text-[11px] font-bold text-amber-300">
                {`🎯 رها کردن روی زمین: ${activeCardInfo.name} (${activeCardInfo.shortTip})`}
              </span>
            ) : (
              <span className="text-[11px] font-bold text-cyan-200">
                {"🏹 تیر توبه در انتهای هر مسیر آماده است • کارت نیرو را بکشید و بکارید"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={ultimateCharge < 100}
              onClick={triggerNoorUltimate}
              className={`rounded-xl border px-2.5 py-1 text-[11px] font-black transition ${
                ultimateCharge >= 100
                  ? "border-amber-300 bg-gradient-to-r from-amber-500 to-emerald-600 text-white shadow-[0_0_15px_rgba(251,191,36,0.6)] animate-pulse"
                  : "border-white/15 bg-white/5 text-slate-400"
              }`}
            >
              {ultimateCharge >= 100 ? "🌟 ندای فرج!" : `🌟 ${PERSIAN_DIGITS(ultimateCharge)}٪`}
            </button>

            <button
              type="button"
              onClick={() => setDesktopPhoneFrame((v) => !v)}
              className="hidden md:inline-block rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25"
            >
              {desktopPhoneFrame ? "🖥️ تمام‌صفحه" : "📱 قاب گوشی"}
            </button>

            <button
              type="button"
              onClick={() => {
                simRef.current.running = false;
                onExit();
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-white/10"
            >
              {"خروج"}
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0 flex-row gap-1.5 p-1 sm:gap-2 sm:p-2">
          <div className="flex w-[74px] sm:w-28 shrink-0 flex-col justify-between gap-1 rounded-xl sm:rounded-2xl border border-amber-400/25 bg-gradient-to-b from-[#132044] to-[#090f24] p-1 sm:p-1.5 shadow-xl">
            <div className="space-y-1.5 overflow-y-auto no-scrollbar">
              {unlockedTypes.map((key) => {
                const card = DEFENDER_CATALOG[key];
                const isBeingDragged = draggingCard === key;
                const canAfford = energy >= card.cost;

                return (
                  <div
                    key={key}
                    role="button"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      if (!canAfford) return;
                      e.preventDefault();
                      setRecycleMode(false);
                      setSelectedCard(key);
                      draggingCardRef.current = key;
                      setDraggingCard(key);
                      setDragPos(mapClientToStage(e.clientX, e.clientY));
                    }}
                    className={`flex w-full flex-col items-center rounded-xl border-2 p-1 text-center transition-all touch-none select-none ${
                      isBeingDragged
                        ? "border-amber-300 bg-amber-500/20 opacity-50 scale-95 cursor-grabbing"
                        : canAfford
                        ? "border-white/20 bg-white/[0.07] hover:border-amber-300/65 hover:bg-white/[0.11] cursor-grab active:cursor-grabbing"
                        : "border-white/10 bg-white/[0.02] opacity-40 cursor-not-allowed"
                    }`}
                  >
                    <DefenderSvg type={key} level={1} />
                    <span className="mt-0.5 text-[9.5px] font-black text-white truncate max-w-full">
                      {card.name}
                    </span>
                    <span className="rounded bg-black/55 px-1.5 text-[8.5px] font-black text-amber-300 tabular-nums">
                      {"✨ "}{PERSIAN_DIGITS(card.cost)}
                    </span>
                  </div>
                );
              })}

              {unlockedTypes.length < 7 && (
                <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-1 text-center">
                  <span className="block text-[11px]">{"🔒"}</span>
                  <span className="text-[8.5px] font-bold text-slate-400">
                    {mission.id < 2
                      ? "بعدی: مرحله ۲"
                      : mission.id < 4
                      ? "بعدی: مرحله ۴"
                      : mission.id < 6
                      ? "بعدی: مرحله ۶"
                      : mission.id < 9
                      ? "بعدی: مرحله ۹"
                      : mission.id < 13
                      ? "بعدی: مرحله ۱۳"
                      : "بعدی: مرحله ۱۷"}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setRecycleMode((r) => !r)}
              className={`w-full rounded-xl border py-1.5 text-[10px] font-black transition ${
                recycleMode
                  ? "border-rose-400 bg-rose-500/30 text-rose-100 animate-pulse"
                  : "border-white/15 bg-white/5 text-slate-300 hover:border-white/30"
              }`}
            >
              {recycleMode ? "♻ برج را لمس کن" : "♻ بازیافت برج"}
            </button>
          </div>

          <div className="relative flex-1 overflow-hidden rounded-3xl border-2 border-amber-400/40 shadow-2xl">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerLeave={() => {
                if (!draggingCardRef.current) hoverTileRef.current = null;
              }}
              className="block h-full w-full cursor-pointer touch-none"
            />
          </div>
        </div>

        {draggingCard && dragPos && (
          <div
            style={{
              left: `${dragPos.x}px`,
              top: `${dragPos.y - 26}px`,
              transform: "translate(-50%, -50%)",
            }}
            className="pointer-events-none fixed z-[60] flex flex-col items-center rounded-2xl border-2 border-amber-300 bg-[#0b132b]/90 px-2.5 py-1.5 shadow-[0_10px_25px_rgba(0,0,0,0.75)] backdrop-blur-sm"
          >
            <DefenderSvg type={draggingCard} level={1} />
            <span className="text-[10px] font-black text-amber-200">
              {DEFENDER_CATALOG[draggingCard].name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}