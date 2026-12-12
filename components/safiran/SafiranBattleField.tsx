"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { MissionConfig } from "@/lib/safiran-missions";
import { DEFAULT_RUN_MODIFIERS, pickThreeRandomBoons, type DailyChallengeInfo, type RunModifiers, type WaveBoon } from "@/lib/safiran/utopiaEngine";
import { DefenderSvg } from "./SafiranArt";
import SageGuideOverlay from "./SageGuideOverlay";
import { safiranAudio } from "@/lib/safiran-audio";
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
  updateSanctuaryEnv3D,
  buildNoorSkyBeam3DMesh,
  buildMuzzleFlash3DMesh,
  createUnitHudSprite,
  updateUnitHudSprite,
  type Defender3DType,
  type Enemy3DType,
} from "./Safiran3DModels";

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

type NoorOrb3D = {
  id: number;
  lane: number;
  x: number;
  value: number;
  ttl: number;
  bobPhase: number;
  fallY: number;
  mesh: THREE.Group;
};

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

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
    cost: 50,
    unlockMission: 1,
    shortTip: "شلیک تیرهای نورانی در خط مستقیم",
    detailedGuide:
      "با یاد مداوم خدا غفلت را از دل دور می‌کند. اگر پشت «سپر صبر» قرار بگیرد، اثرش ۲ برابر قوی‌تر می‌شود.",
    maxHp: 135,
    accentColor: "#fbbf24",
  },
  salawat: {
    name: "گل صلوات",
    cost: 40,
    unlockMission: 2,
    shortTip: "تولید انرژی + افزایش سرعت برج‌های مجاور",
    detailedGuide:
      "ذخیره «توکل» تولید می‌کند و سرعت عمل باورهای چسبیده به خود را ۲۵٪ افزایش می‌دهد.",
    maxHp: 110,
    accentColor: "#34d399",
  },
  shield: {
    name: "سپر صبر",
    cost: 45,
    unlockMission: 4,
    shortTip: "سد مقاوم + تقویت مناره پشت سر",
    detailedGuide:
      "جان بسیار زیادی دارد و تیرهای مناره نور با عبور از آن تقویت می‌شوند.",
    maxHp: 460,
    accentColor: "#38bdf8",
  },
  lightning: {
    name: "برق امید",
    cost: 75,
    unlockMission: 6,
    shortTip: "پرتو سنگین + کاهش ۵۰٪ سرعت دشمن",
    detailedGuide:
      "علاوه بر آسیب بالا، سرعت حرکت دشمنان سریع و غول‌ها را نصف می‌کند.",
    maxHp: 145,
    accentColor: "#c084fc",
  },
  ilm: {
    name: "کتاب معرفت",
    cost: 95,
    unlockMission: 9,
    shortTip: "شلیک هم‌زمان به ۳ لاین",
    detailedGuide:
      "هم‌زمان به لاین خود، لاین بالا و لاین پایین پرتو دانش شلیک می‌کند.",
    maxHp: 150,
    accentColor: "#38bdf8",
  },
  taqwa: {
    name: "نگین تقوا",
    cost: 65,
    unlockMission: 13,
    shortTip: "هاله سوزان پیوسته اطراف خود",
    detailedGuide:
      "به تمام دشمنان نزدیک خود آسیب پیوسته می‌زند.",
    maxHp: 280,
    accentColor: "#10b981",
  },
  isar: {
    name: "بمب ایثار",
    cost: 80,
    unlockMission: 17,
    shortTip: "انفجار فوری نوری ۳×۳",
    detailedGuide:
      "بلافاصله پس از کاشت منفجر شده و دشمنان اطراف را نابود می‌کند.",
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
}: Props) {
  const heroLevelsRef = useRef<Partial<Record<DefenderType, number>>>(heroLevels || {});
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

  const colsCount = 8;

    const unlockedTypes = useMemo(() => {
    if (selectedDeck && selectedDeck.length > 0) {
      return selectedDeck.slice(0, 4);
    }
    if (isEndless) {
      return ["torch", "salawat", "shield", "lightning"] as DefenderType[];
    }
    const allowed: DefenderType[] = ["torch"];
    if (mission.id >= 2) allowed.push("salawat");
    if (mission.id >= 4) allowed.push("shield");
    if (mission.id >= 6) allowed.push("lightning");
    return allowed.slice(0, 4);
  }, [mission.id, isEndless, selectedDeck]);

  const newlyUnlockedType = useMemo(() => {
    if (isEndless || mission.id === 1) return null;
    return (
      (Object.keys(DEFENDER_CATALOG) as DefenderType[]).find(
        (k) => DEFENDER_CATALOG[k].unlockMission === mission.id
      ) || null
    );
  }, [mission.id, isEndless]);

  const startingSun =
    gameMode === "daily" && dailyChallenge
      ? dailyChallenge.startingSun
      : isEndless
      ? 140
      : 95;

  const [showStoryIntro, setShowStoryIntro] = useState<boolean>(false);
  const [coachStep, setCoachStep] = useState<number>(isFirstTime ? 1 : 0);
  const [sageMinimized, setSageMinimized] = useState<boolean>(false);
  const [sageAlert, setSageAlert] = useState<string | null>(null);
  const [gameSpeed, setGameSpeed] = useState<1 | 2>(1);
  const gameSpeedRef = useRef<1 | 2>(1);
  const isSageBlocking = Boolean((coachStep > 0 || sageAlert) && !sageMinimized);

  useEffect(() => {
    simRef.current.paused = isSageBlocking;
  }, [isSageBlocking]);
  const seenEnemyKindsRef = useRef<Record<string, boolean>>({});
  const [energy, setEnergy] = useState(startingSun);
  const [currentWave, setCurrentWave] = useState(1);
  const [gemsEarned, setGemsEarned] = useState(0);
  const [boonChoices, setBoonChoices] = useState<WaveBoon[] | null>(null);
  const modifiersRef = useRef<RunModifiers>({ ...(cityModifiers || DEFAULT_RUN_MODIFIERS) });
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
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [ultimateCharge, setUltimateCharge] = useState(20);
  const [dangerAlert, setDangerAlert] = useState(false);
  const [inspectedUnit, setInspectedUnit] = useState<{
    id: string;
    lane: number;
    col: number;
    type: DefenderType;
    level: number;
    hp: number;
    maxHp: number;
  } | null>(null);
  const inspectedIdRef = useRef<string | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const threeContextRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    raycaster: THREE.Raycaster;
    tileMeshes: THREE.Mesh[];
    hoverTile: { lane: number; col: number } | null;
  } | null>(null);
  const nextEntityId = useRef(2);

  // تبدیل مختصات دنیای سه‌بعدی: X از -4.0 تا +4.0 (۸ ستون)، Z از -(lanes-1)/2 تا +(lanes-1)/2
  const laneToWorldZ = (lane: number) => lane - (lanesCount - 1) * 0.5;
  const colToWorldX = (col: number) => col - colsCount * 0.5 + 0.5;
  const pctToWorldX = (pct: number) => (pct / 100) * colsCount - colsCount * 0.5;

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
    paused: !isEndless,
    time: 0,
    screenShake: 0,
    energy: startingSun,
    currentWave: 1,
    waveSpawned: 1,
    gemsEarned: 0,
    tentHp: 100,
    score: initialScore,
    defenders: [] as DefenderUnit[],
    tawbahArrows: Array.from({ length: lanesCount }, (_, idx) => ({
      lane: idx,
      status: "ready" as const,
      x: 105,
    })) as TawbahArrowState[],
    enemies: [
      {
        id: 1,
        lane: 0,
        x: 6,
        kind: "ghofl" as EnemyKind,
        name: "دیو غفلت",
        hp: Math.round(135 * mission.enemyHpMultiplier),
        maxHp: Math.round(135 * mission.enemyHpMultiplier),
        speed: 1.45 * Math.min(1.18, mission.enemySpeedMultiplier),
        slowTimer: 0,
        hitFlash: 0, hitColor: 0xfacc15,
        knockback: 0,
        burnTimer: 0,
        laneShiftCooldown: 5,
        walkPhase: 0,
        armDetached: false,
      },
    ] as EnemyUnit[],
    projectiles: [] as Projectile3D[],
    particles: [] as Particle3D[],
    shockwaves: [] as Shockwave3D[],
    orbs: [] as NoorOrb3D[],
    spawnedCount: 1,
    defeatedCount: 0,
    spawnTimer: 5.2,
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
    return () => window.removeEventListener("resize", checkOrientation);
  }, []);
  const spawnShockwaveRing = (wx: number, wy: number, wz: number, colorHex: number, maxScale = 2.4) => {
    const ctx3d = threeContextRef.current;
    if (!ctx3d) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.24, 24),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring.position.set(wx, wy, wz);
    ring.rotation.y = Math.PI / 2;
    ring.userData = { maxScale };
    ctx3d.scene.add(ring);
    simRef.current.shockwaves.push({
      life: 0,
      maxLife: 0.34,
      mesh: ring,
    });
  };

  const damagePopups: { sprite: THREE.Sprite; vy: number; life: number; maxLife: number }[] = [];
    const spawnDamagePopup = (wx: number, wy: number, wz: number, amount: number, isCrit = false) => {
      if (amount <= 0) return;
      const activeScene = threeContextRef.current?.scene;
      if (!activeScene) return;

      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 128;
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;

      const label = `-${PERSIAN_DIGITS(Math.round(amount))}`;
      ctx2d.font = "900 34px Tahoma, Arial, sans-serif";
      ctx2d.textAlign = "center";
      ctx2d.textBaseline = "middle";
      ctx2d.lineWidth = 6;
      ctx2d.strokeStyle = "rgba(15, 23, 42, 0.92)";
      ctx2d.strokeText(label, 80, 32);
      ctx2d.fillStyle = isCrit ? "#fde047" : "#ffffff";
      ctx2d.fillText(label, 80, 32);

      const tex = new THREE.CanvasTexture(canvas);
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(wx + (Math.random() - 0.5) * 0.22, wy, wz);
      const scale = isCrit ? 1.15 : 0.9;
      sprite.scale.set(scale, scale * 0.4, 1);
      activeScene.add(sprite);
      damagePopups.push({ sprite, vy: isCrit ? 1.45 : 1.15, life: 0, maxLife: 0.65 });
    };

    const spawn3DBurst = (wx: number, wy: number, wz: number, colorHex: number, count = 10) => {
    const ctx3d = threeContextRef.current;
    if (!ctx3d) return;
    const geo = new THREE.SphereGeometry(0.065, 6, 6);
    const matP = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, matP);
      m.position.set(wx, wy, wz);
      ctx3d.scene.add(m);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 1.2 + Math.random() * 2.2;
      simRef.current.particles.push({
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 2.8,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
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
    const camera = new THREE.PerspectiveCamera(38, w0 / h0, 0.1, 90);
    camera.position.set(0.15, lanesCount === 1 ? 3.3 : lanesCount === 2 ? 3.8 : 4.35, lanesCount === 1 ? 4.4 : lanesCount === 2 ? 4.9 : 5.45);
    camera.lookAt(0.15, 0.2, 0.05);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(3, window.devicePixelRatio || 1));
    renderer.setSize(w0, h0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // نورپردازی طبیعی روز بدون زنندگی و سفیدی اضافی در سمت راست
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x4ade80, 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(-4, 11, 7);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.mapSize.height = 2048;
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
    let didSharpenTextures = false;
    const sharpenTextures = () => {
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            const stdMat = mat as THREE.MeshStandardMaterial;
            if (stdMat.map) {
              stdMat.map.anisotropy = maxAniso;
              stdMat.map.needsUpdate = true;
            }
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

    // جویبار آبی زلال در سمت چپ میدان
    const stream = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 24),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.3 })
    );
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(-5.3, -0.22, 0);
    scene.add(stream);

    // پل سنگی ورودی روی جویبار
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.24, lanesCount + 0.2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 })
    );
    bridge.position.set(-4.8, -0.1, 0);
    bridge.receiveShadow = true;
    scene.add(bridge);

    // کوهستان‌های سه‌بعدی در افق شمال صحنه
    const mtnPositions = [
      { x: -7, z: -9.5, r: 4.5, h: 5.5, c: 0x1e3a8a },
      { x: -1.5, z: -10.5, r: 5.5, h: 7.2, c: 0x1d4ed8 },
      { x: 4.5, z: -9.8, r: 4.8, h: 6.2, c: 0x1e40af },
      { x: 10, z: -9.2, r: 4.2, h: 5.0, c: 0x2563eb },
    ];
    for (const mp of mtnPositions) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(mp.r, mp.h, 7),
        new THREE.MeshStandardMaterial({ color: mp.c, roughness: 0.85 })
      );
      cone.position.set(mp.x, mp.h * 0.45 - 0.3, mp.z);
      scene.add(cone);

      const snow = new THREE.Mesh(
        new THREE.ConeGeometry(mp.r * 0.36, mp.h * 0.36, 7),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      snow.position.set(mp.x, mp.h * 0.78 - 0.3, mp.z);
      scene.add(snow);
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

    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      // تطبیق خودکار اندازه WebGL با کانتینر (حتی در حالت چرخیده موبایل)
      const cw = Math.max(300, container.clientWidth);
      const ch = Math.max(180, container.clientHeight);
      if (renderer.domElement.width !== Math.floor(cw * renderer.getPixelRatio()) ||
          renderer.domElement.height !== Math.floor(ch * renderer.getPixelRatio())) {
        const aspect = cw / ch;
        camera.aspect = aspect;
        if (aspect < 1.0) {
          // دور کردن دوربین در حالت عمودی گوشی تا خیمه عهد و مسیر کامل در کادر قرار گیرند
          const zoomFactor = Math.max(1.0, 0.62 / Math.max(0.46, aspect));
          camera.position.set(0.25, 6.2 * zoomFactor, 7.1 * zoomFactor);
          camera.lookAt(0.25, 0.0, 0.45);
        } else {
          camera.position.set(0, 5.8, 6.9);
          camera.lookAt(0.2, 0.1, 0.2);
        }
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
      }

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
      if (s.running && !s.paused) {
        s.passiveEnergyTimer += dt;
        if (s.passiveEnergyTimer >= 1.6) {
          s.passiveEnergyTimer = 0;
          const salawatBonus = s.defenders
            .filter((d) => d.type === "salawat")
            .reduce((acc, d) => acc + 11 * d.level, 0);
          s.energy = Math.min(650, s.energy + Math.round((5 + salawatBonus) * modifiersRef.current.sunGainMult));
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
                    s.ultimateCharge = Math.min(100, s.ultimateCharge + 14);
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
                spawnDamagePopup(pctToWorldX(en.x), 0.85, laneToWorldZ(en.lane), pulseDmg, false);
                spawn3DBurst(pctToWorldX(en.x), 0.35, laneToWorldZ(en.lane), 0x34d399, 4);
                if (en.hp <= 0) {
                  if (en.mesh) scene.remove(en.mesh);
                  s.enemies.splice(ei, 1);
                  s.defeatedCount += 1;
                  s.score += en.kind === "boss" ? 400 : 50;
                  s.ultimateCharge = Math.min(100, s.ultimateCharge + 12);
                  safiranAudio.play("boom");
                }
              }
            }
          }
        }

        // فرود آرام هاله نور توپی کوچک از بالای صفحه (شبیه خورشید PvZ)
        s.orbTimer -= dt;
        if (s.orbTimer <= 0) {
          s.orbTimer = 8.0;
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
          orb.ttl -= dt;
          orb.bobPhase += dt * 3.5;

          // پایین آمدن آرام و معلق از بالا تا ارتفاع 0.42 روی زمین
          if (orb.fallY > 0.42) {
            orb.fallY = Math.max(0.42, orb.fallY - dt * 0.85);
          }
          orb.mesh.position.y = orb.fallY + Math.sin(orb.bobPhase) * 0.06;

          const outerHalo = orb.mesh.getObjectByName("outerHalo");
          if (outerHalo) {
            const sPulse = 0.92 + Math.sin(orb.bobPhase) * 0.14;
            outerHalo.scale.set(sPulse, sPulse, 1);
          }

          if (orb.ttl <= 0) {
            scene.remove(orb.mesh);
            s.orbs.splice(i, 1);
          }
        }

        // تولید موج دشمنان سه‌بعدی (داستانی یا رکوردی بی‌پایان)
        const waveQuota = isEndless ? 6 + s.currentWave * 3 : mission.wavesCount + 2;
        const spawnedInCurrent = isEndless ? s.waveSpawned : s.spawnedCount;
        if (spawnedInCurrent < waveQuota) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            const isBoss = isEndless
              ? s.currentWave >= 2 && s.waveSpawned === waveQuota - 1
              : s.spawnedCount === mission.wavesCount - 1;
            const batchSize =
              !isBoss && spawnedInCurrent >= 1 && spawnedInCurrent % 2 === 0 ? (s.currentWave >= 3 ? 3 : 2) : 1;

            for (let b = 0; b < batchSize && (isEndless ? s.waveSpawned : s.spawnedCount) < waveQuota; b++) {
              const lane = Math.floor(Math.random() * lanesCount);
              const offsetX = b * 7;
              const roll = Math.random();
              let kind: EnemyKind = isBoss
                ? "boss"
                : roll < 0.42 || (!isEndless && mission.id === 1)
                ? "ghofl"
                : roll < 0.72
                ? "tardid"
                : "naomidi";

              if (!isBoss && gameMode === "daily" && dailyChallenge && dailyChallenge.focusEnemy !== "boss" && roll < 0.58) {
                kind = dailyChallenge.focusEnemy;
              }

              const baseHp = kind === "boss" ? 920 : kind === "naomidi" ? 320 : kind === "tardid" ? 125 : 155;
              const baseSpd = kind === "boss" ? 0.95 : kind === "tardid" ? 1.85 : kind === "naomidi" ? 1.1 : 1.4;
              const hpScale = isEndless
                ? (1.28 + (s.currentWave - 1) * 0.26) * (gameMode === "daily" && dailyChallenge ? dailyChallenge.enemyHpMult : 1)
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
              eMesh.position.set(pctToWorldX(1 + offsetX), 0.05, laneToWorldZ(lane));
              scene.add(eMesh);

              if (!seenEnemyKindsRef.current[kind]) {
                seenEnemyKindsRef.current[kind] = true;
                if (kind === "tardid") {
                  s.paused = true;
                  setSageMinimized(false);
                  setSageAlert("مواظب باش! «وسوسه» خیلی تنده و مسیر عوض می‌کنه؛ «کتاب معرفت» جلوش رو می‌گیره!");
                } else if (kind === "naomidi") {
                  s.paused = true;
                  setSageMinimized(false);
                  setSageAlert("«غول ناامیدی» زره سنگی داره! «برق امید» سرعتش رو کم می‌کنه!");
                } else if (kind === "boss") {
                  s.screenShake = 0.55;
                  safiranAudio.play("boom");
                  s.paused = true;
                  setSageMinimized(false);
                  setSageAlert("«هوای نفس» اومد! جلوش «سپر صبر» بذار و با «بمب ایثار» و «تقوا» مهارش کن!");
                }
              }
              s.enemies.push({
                id: nextEntityId.current++,
                lane,
                x: 1 + offsetX,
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
              s.spawnedCount += 1;
              if (isEndless) s.waveSpawned += 1;
            }
            s.spawnTimer = isEndless
              ? Math.max(1.85, 4.1 - s.currentWave * 0.24)
              : Math.max(4.4, 6.6 - mission.id * 0.14);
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
          if (def.hudSprite) updateUnitHudSprite(def.hudSprite, `${DEFENDER_CATALOG[def.type].name}${def.level > 1 ? " ★" + PERSIAN_DIGITS(def.level) : ""}`, def.hp, def.maxHp);
          if (def.mesh) {
            updateDefenderAnim3D(def.mesh, def.type, def.recoil, s.time, def.col + def.lane * 1.7, dt);
            const auraObj = def.mesh.getObjectByName("groundAura");
            if (auraObj) {
              const pAura = 0.92 + Math.sin(s.time * 4 + def.col + def.lane) * 0.12;
              auraObj.scale.setScalar(pAura);
            }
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
                : 1.75;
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
              (def.type === "torch" ? 22 : def.type === "ilm" ? 20 : 34) *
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
              const pLight = new THREE.PointLight(hexColor, projColor === "super" ? 2.4 : 1.5, 2.8);
              pMesh.add(pLight);
              pMesh.position.set(colToWorldX(def.col) - 0.42, 0.46, laneToWorldZ(tLane));
              scene.add(pMesh);

              s.projectiles.push({
                id: nextEntityId.current++,
                lane: tLane,
                x: defX - 2,
                damage: hasShieldFront ? baseDmg * 1.9 : baseDmg,
                color: projColor,
                slows: def.type === "lightning",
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
                ? 0xe879f9
                : 0xfacc15;
            target.knockback = 0;
            if (proj.slows) target.slowTimer = 3.4;

            if (proj.color === "super") safiranAudio.play("hit_super");
            else if (proj.color === "ilm") safiranAudio.play("hit_ilm");
            else if (proj.color === "cyan") safiranAudio.play("hit_lightning");
            else safiranAudio.play("hit_torch");

            // قطع دست/سلاح دشمن در ۵۰٪ جان و پرتاب چرخشی آن در هوا
            if (!target.armDetached && target.hp > 0 && target.hp <= target.maxHp * 0.5) {
              target.armDetached = true;
              const armObj = target.mesh?.getObjectByName("frontArm");
              if (armObj) armObj.visible = false;
              const severed = buildSeveredArm3DMesh(target.kind);
              severed.position.set(pctToWorldX(target.x) + 0.12, 0.55, laneToWorldZ(target.lane) + 0.08);
              scene.add(severed);
              s.particles.push({
                vx: -1.1 - Math.random() * 0.8,
                vy: 3.4,
                vz: 0.45,
                life: 0,
                maxLife: 0.95,
                mesh: severed as unknown as THREE.Mesh,
              });
              safiranAudio.play("limb_detach");
              spawn3DBurst(pctToWorldX(target.x), 0.5, laneToWorldZ(target.lane), 0xfacc15, 14);
            }

            const burstColor =
              proj.color === "super" || proj.color === "ilm"
                ? 0x38bdf8
                : proj.color === "cyan"
                ? 0xe879f9
                : 0xfacc15;
            spawn3DBurst(pctToWorldX(target.x), 0.48, laneToWorldZ(target.lane), burstColor, proj.color === "super" ? 16 : 10);
            spawnShockwaveRing(pctToWorldX(target.x), 0.52, laneToWorldZ(target.lane), burstColor, proj.color === "super" ? 3.2 : 2.1);

            scene.remove(proj.mesh);
            s.projectiles.splice(i, 1);

            if (target.hp <= 0) {
              if (target.mesh) scene.remove(target.mesh);
              const idx = s.enemies.indexOf(target);
              if (idx !== -1) s.enemies.splice(idx, 1);
              s.defeatedCount += 1;
              const pts = target.kind === "boss" ? 400 : 50;
              s.score += pts;
              s.energy = Math.min(650, s.energy + Math.round((target.kind === "boss" ? 60 : 12) * modifiersRef.current.sunGainMult));
              s.ultimateCharge = Math.min(100, s.ultimateCharge + (target.kind === "boss" ? 35 : 12));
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
          if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
          en.knockback = 0;

          if (en.kind === "tardid" && lanesCount > 1 && en.x > 16 && en.x < 78) {
            en.laneShiftCooldown -= dt;
            if (en.laneShiftCooldown <= 0) {
              en.laneShiftCooldown = 4.8;
              const nextLane = en.lane + (Math.random() < 0.5 ? -1 : 1);
              if (nextLane >= 0 && nextLane < lanesCount) en.lane = nextLane;
            }
          }

          const slowFactor = Math.max(0.22, 0.48 - modifiersRef.current.slowPowerBonus);
          const effSpeed = en.slowTimer > 0 ? en.speed * slowFactor : en.speed;
          const blockingDef = s.defenders.find(
            (d) => d.type !== "isar" && d.lane === en.lane && Math.abs(en.x - (d.col + 0.5) * colStepPct) < 5
          );

          if (blockingDef) {
            // نگه داشتن مهاجم در فاصله مناسب روبه‌روی مدافع تا داخل بدن هم نروند
            const defCenterX = (blockingDef.col + 0.5) * colStepPct;
            const meleeStandX = defCenterX - Math.max(5.4, colStepPct * 0.56);
            if (en.x > meleeStandX) {
              en.x = THREE.MathUtils.lerp(en.x, meleeStandX, Math.min(1, dt * 14));
            }

            blockingDef.hp -= (en.kind === "boss" ? 42 : 26) * dt;
            blockingDef.hitFlash = 0.24;
            if (blockingDef.hp <= 0) {
              if (blockingDef.mesh) scene.remove(blockingDef.mesh);
              const dIdx = s.defenders.indexOf(blockingDef);
              if (dIdx !== -1) s.defenders.splice(dIdx, 1);
              spawn3DBurst(colToWorldX(blockingDef.col), 0.4, laneToWorldZ(blockingDef.lane), 0xf43f5e, 14);
              safiranAudio.play("boom");
            }
          } else {
            en.x += effSpeed * dt;
          }

          const forwardDxPct = Math.max(0, en.x - prevX);
          if (!blockingDef && forwardDxPct > 0) {
            const dxWorld = forwardDxPct * (colsCount / 100);
            const fullStrideCycle = en.kind === "ghofl" ? 0.52 : en.kind === "naomidi" ? 0.56 : 0.6;
            en.walkPhase += (dxWorld / fullStrideCycle) * Math.PI * 2;
          }

          if (en.hudSprite) updateUnitHudSprite(en.hudSprite, en.name, en.hp, en.maxHp);
          if (en.mesh) {
            en.mesh.position.x = pctToWorldX(en.x);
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
            updateEnemyGait3D(
              en.mesh,
              en.kind,
              en.walkPhase,
              Boolean(blockingDef),
              s.time,
              en.hitFlash
            );
            if (en.mesh && en.mesh.position.y < 0.135) en.mesh.position.y = 0.135;

            // روشن شدن رنگی کل کاراکتر در لحظه برخورد تیر یا کند شدن با صاعقه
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
                  onLose(Math.floor(s.score));
                }
                break;
              }
            }
          }
        }

        const anyArrowFiring = s.tawbahArrows.some((a) => a.status === "firing");
        if (isEndless) {
          const currentQuota = 6 + s.currentWave * 3;
          if (s.running && !s.paused && !anyArrowFiring && s.waveSpawned >= currentQuota && s.enemies.length === 0) {
            const waveGems = Math.round((14 + s.currentWave * 5) * (modifiersRef.current.counterBonusMult / 1.65));
            s.gemsEarned += waveGems;
            setGemsEarned(s.gemsEarned);
            s.paused = true;
            setBoonChoices(pickThreeRandomBoons(s.currentWave));
            safiranAudio.play("win");
          }
        } else if (s.running && !anyArrowFiring && s.spawnedCount >= mission.wavesCount && s.enemies.length === 0) {
          s.running = false;
          const bonus = Math.round(s.tentHp * 3 + s.energy);
          safiranAudio.play("win");
          onWin(Math.floor(s.score + bonus));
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

      // ذرات انفجار سه‌بعدی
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
      if (s.uiSyncTimer >= 0.12) {
        s.uiSyncTimer = 0;
        setEnergy(Math.floor(s.energy));
        setTentHp(Math.ceil(s.tentHp));
        setScore(Math.floor(s.score));
        setDefeatedCount(s.defeatedCount);
        setCoachStep((prev) => {
          if (prev === 1 && s.energy > startingSun) return 2;
          if (prev === 2 && s.defenders.length >= 1) return 3;
          if (prev === 3 && (s.defenders.some((d) => d.level >= 2) || s.defeatedCount >= 1)) return 4;
          return prev;
        });
        setUltimateCharge(Math.floor(s.ultimateCharge));
        setDangerAlert(s.enemies.some((e) => e.hp > 0 && e.x >= 76));
        if (inspectedIdRef.current) {
          const foundDef = s.defenders.find((d) => d.id === inspectedIdRef.current && d.hp > 0);
          if (foundDef) {
            setInspectedUnit({
              id: foundDef.id,
              lane: foundDef.lane,
              col: foundDef.col,
              type: foundDef.type,
              level: foundDef.level,
              hp: Math.ceil(foundDef.hp),
              maxHp: foundDef.maxHp,
            });
          } else {
            inspectedIdRef.current = null;
            setInspectedUnit(null);
          }
        }
      }

      for (let pIdx = damagePopups.length - 1; pIdx >= 0; pIdx--) {
        const dp = damagePopups[pIdx];
        dp.life += dt;
        if (dp.life >= dp.maxLife) {
          scene.remove(dp.sprite);
          dp.sprite.material.map?.dispose();
          dp.sprite.material.dispose();
          damagePopups.splice(pIdx, 1);
        } else {
          dp.sprite.position.y += dp.vy * dt;
          dp.sprite.material.opacity = Math.max(0, 1 - dp.life / dp.maxLife);
        }
      }

      camera.position.x = 0.25 + (s.screenShake > 0 ? (Math.random() - 0.5) * s.screenShake : 0);
      updateSanctuaryEnv3D(sacredEnv, s.time, dt);
      if (!didSharpenTextures) {
        didSharpenTextures = true;
        sharpenTextures();
      }
      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
  }, [mission, lanesCount, colsCount, onWin, onLose]);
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
    if (!s.running || !ctx3d) return;

    const existing = s.defenders.find((d) => d.lane === lane && d.col === col);
    if (existing) {
      if (existing.type === cardType && existing.level < 3 && cardType !== "isar") {
        const upgradeCost = Math.round(DEFENDER_CATALOG[existing.type].cost * 0.85 * existing.level);
        if (s.energy >= upgradeCost) {
          s.energy -= upgradeCost;
          existing.level += 1;
          existing.maxHp = Math.round(existing.maxHp * 1.4);
          existing.hp = existing.maxHp;
          if (existing.mesh) {
            ctx3d.scene.remove(existing.mesh);
            const upgradedMesh = buildDefender3DMesh(existing.type, existing.level);
            upgradedMesh.position.set(colToWorldX(col), 0.05, laneToWorldZ(lane));
            upgradedMesh.scale.setScalar(1 + (existing.level - 1) * 0.08);
            const upHud = createUnitHudSprite(
              `${DEFENDER_CATALOG[existing.type].name} ★${PERSIAN_DIGITS(existing.level)}`,
              existing.hp,
              existing.maxHp,
              false
            );
            upHud.position.y = 1.24;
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
    dMesh.position.set(colToWorldX(col), 0.05, laneToWorldZ(lane));
    const dHud = createUnitHudSprite(spec.name, scaledBaseMaxHp, scaledBaseMaxHp, false);
    dHud.position.y = 1.24;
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
      cooldown: 0.25,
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

  const upgradeDefenderById = (defId: string) => {
    const s = simRef.current;
    const ctx3d = threeContextRef.current;
    if (!s.running || !ctx3d) return;

    const existing = s.defenders.find((d) => d.id === defId && d.hp > 0);
    if (!existing || existing.level >= 3 || existing.type === "isar") return;

    const upgradeCost = Math.round(DEFENDER_CATALOG[existing.type].cost * 0.85 * existing.level);
    if (s.energy < upgradeCost) return;

    s.energy -= upgradeCost;
    existing.level += 1;
    existing.maxHp = Math.round(existing.maxHp * 1.4);
    existing.hp = existing.maxHp;

    if (existing.mesh) {
      ctx3d.scene.remove(existing.mesh);
      const upgradedMesh = buildDefender3DMesh(existing.type, existing.level);
      upgradedMesh.position.set(colToWorldX(existing.col), 0.05, laneToWorldZ(existing.lane));
      upgradedMesh.scale.setScalar(1 + (existing.level - 1) * 0.08);
      const upHud = createUnitHudSprite(
        `${DEFENDER_CATALOG[existing.type].name} ★${PERSIAN_DIGITS(existing.level)}`,
        existing.hp,
        existing.maxHp,
        false
      );
      upHud.position.y = 1.24;
      upgradedMesh.add(upHud);
      existing.hudSprite = upHud;
      ctx3d.scene.add(upgradedMesh);
      existing.mesh = upgradedMesh;
    }

    spawn3DBurst(colToWorldX(existing.col), 0.55, laneToWorldZ(existing.lane), 0xfacc15, 18);
    spawnShockwaveRing(colToWorldX(existing.col), 0.12, laneToWorldZ(existing.lane), 0xfde047, 2.6);
    setEnergy(Math.floor(s.energy));
    safiranAudio.play("upgrade");

    setInspectedUnit({
      id: existing.id,
      lane: existing.lane,
      col: existing.col,
      type: existing.type,
      level: existing.level,
      hp: Math.ceil(existing.hp),
      maxHp: existing.maxHp,
    });
  };

  const recycleDefenderById = (defId: string) => {
    const s = simRef.current;
    const ctx3d = threeContextRef.current;
    if (!s.running || !ctx3d) return;

    const idx = s.defenders.findIndex((d) => d.id === defId);
    if (idx === -1) return;

    const existing = s.defenders[idx];
    const refund = Math.round(DEFENDER_CATALOG[existing.type].cost * 0.7 * existing.level);
    if (existing.mesh) ctx3d.scene.remove(existing.mesh);
    s.defenders.splice(idx, 1);
    s.energy = Math.min(650, s.energy + refund);
    setEnergy(Math.floor(s.energy));
    safiranAudio.play("place");

    inspectedIdRef.current = null;
    setInspectedUnit(null);
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = mountRef.current;
    const ctx3d = threeContextRef.current;
    const s = simRef.current;
    if (!container || !ctx3d || !s.running) return;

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

    // ۱. جذب ستون و هاله نور آسمانی با لمس
    if (s.orbs.length > 0) {
      const orbGroups = s.orbs.map((o) => o.mesh);
      const orbHits = ctx3d.raycaster.intersectObjects(orbGroups, true);
      if (orbHits.length > 0) {
        let hitObj: THREE.Object3D | null = orbHits[0].object;
        while (hitObj && !orbGroups.includes(hitObj as THREE.Group)) {
          hitObj = hitObj.parent;
        }
        const idx = s.orbs.findIndex((o) => o.mesh === hitObj);
        if (idx !== -1) {
          const orb = s.orbs[idx];
          const pos = orb.mesh.position;
          ctx3d.scene.remove(orb.mesh);
          s.orbs.splice(idx, 1);
          s.energy = Math.min(450, s.energy + orb.value);
          spawn3DBurst(pos.x, 0.55, pos.z, 0xfef08a, 18);
          spawnShockwaveRing(pos.x, 0.12, pos.z, 0xfde047, 2.8);
          safiranAudio.play("upgrade");
          setEnergy(Math.floor(s.energy));
          return;
        }
      }
    }

    // ۲. ضربه صاعقه دستی روی دشمنان سه‌بعدی
    const enemyMeshes = s.enemies.map((en) => en.mesh).filter((m): m is THREE.Group => Boolean(m));
    if (enemyMeshes.length > 0) {
      const eHits = ctx3d.raycaster.intersectObjects(enemyMeshes, true);
      if (eHits.length > 0) {
        let obj: THREE.Object3D | null = eHits[0].object;
        while (obj && !enemyMeshes.includes(obj as THREE.Group)) {
          obj = obj.parent;
        }
        const enemy = s.enemies.find((en) => en.mesh === obj);
        if (enemy) {
          enemy.hp -= 12;
          spawn3DBurst(pctToWorldX(enemy.x), 0.5, laneToWorldZ(enemy.lane), 0x38bdf8, 8);
          safiranAudio.play("zap");

          if (!enemy.armDetached && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
            enemy.armDetached = true;
            const armObj = enemy.mesh?.getObjectByName("frontArm");
            if (armObj) armObj.visible = false;
            safiranAudio.play("limb_detach");
          }

          if (enemy.hp <= 0) {
            if (enemy.mesh) ctx3d.scene.remove(enemy.mesh);
            const idx = s.enemies.indexOf(enemy);
            if (idx !== -1) s.enemies.splice(idx, 1);
            s.defeatedCount += 1;
            s.score += enemy.kind === "boss" ? 400 : 50;
            s.energy = Math.min(450, s.energy + 12);
            s.ultimateCharge = Math.min(100, s.ultimateCharge + 12);
            safiranAudio.play("boom");
          }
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
        const refund = Math.round(DEFENDER_CATALOG[existing.type].cost * 0.7 * existing.level);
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
      if (inspectedIdRef.current === existingAtTile.id) {
        inspectedIdRef.current = null;
        setInspectedUnit(null);
      } else {
        inspectedIdRef.current = existingAtTile.id;
        setInspectedUnit({
          id: existingAtTile.id,
          lane: existingAtTile.lane,
          col: existingAtTile.col,
          type: existingAtTile.type,
          level: existingAtTile.level,
          hp: Math.ceil(existingAtTile.hp),
          maxHp: existingAtTile.maxHp,
        });
        safiranAudio.play("place");
      }
      return;
    }

    if (inspectedIdRef.current) {
      inspectedIdRef.current = null;
      setInspectedUnit(null);
    }

    placeOrUpgradeAtTile(tile.lane, tile.col, selectedCard);
  };

    const triggerShieldRepair = () => {
    const s = simRef.current;
    if (!s.running || s.ultimateCharge < 50) return;

    s.ultimateCharge = Math.max(0, s.ultimateCharge - 50);
    s.screenShake = 0.16;
    s.tentHp = Math.min(100, s.tentHp + 20);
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
    if (!s.running || !ctx3d || s.ultimateCharge < 100) return;

    s.ultimateCharge = 0;
    s.screenShake = 0.35;
    setUltimateCharge(0);
    safiranAudio.play("noorWave");

    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const en = s.enemies[i];
      en.hp -= 190;
      en.slowTimer = 4.5;
      spawn3DBurst(pctToWorldX(en.x), 0.5, laneToWorldZ(en.lane), 0xfde047, 12);
      if (en.hp <= 0) {
        if (en.mesh) ctx3d.scene.remove(en.mesh);
        s.enemies.splice(i, 1);
        s.defeatedCount += 1;
        s.score += en.kind === "boss" ? 400 : 50;
      }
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
        className="flex h-full w-full flex-col overflow-hidden bg-[#050814]"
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
                  {"📖 سناریو و راهنمای سریع سفیران:"}
                </div>
                <p className="text-[11px] leading-5 text-slate-700">
                  {"تاریکی‌ها (سایه غفلت، شبح تردید و غول ناامیدی) می‌خواهند چراغ «آرمان‌شهر نور» را خاموش کنند. تو به عنوان سفیر نور باید جلوی آن‌ها را بگیری:"}
                </p>
                <ul className="space-y-1 text-[11px] font-bold text-slate-700 pr-3 list-disc">
                  <li>{"گوی‌های نور طلایی (✨) را که از آسمان می‌بارند لمس کن تا انرژی بگیری."}</li>
                  <li>{"از ستون سمت چپ، کارت «یاد خدا» یا «گل صلوات» را بردار و در خانه‌های سبز بکار."}</li>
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

        {boonChoices && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-3xl border-2 border-amber-400/50 bg-[#0b132b] p-5 text-right shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-black text-emerald-300">
                  {"✨ موج "} {PERSIAN_DIGITS(currentWave)} {" پاک‌سازی شد!"}
                </span>
                <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-black text-amber-300">
                  {"💎 گوهر عمران: +"} {PERSIAN_DIGITS(gemsEarned)}
                </span>
              </div>

              <div>
                <h3 className="text-base font-black text-white">
                  {"یک برکت برای ادامه دفاع از آرمان‌شهر انتخاب کن:"}
                </h3>
                <p className="text-xs text-slate-400">
                  {"موج بعدی سنگین‌تر است؛ این ارتقا تا پایان نبرد فعال می‌ماند."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {boonChoices.map((boon) => (
                  <button
                    key={boon.id}
                    type="button"
                    onClick={() => {
                      modifiersRef.current = boon.apply(modifiersRef.current);
                      const nextW = currentWave + 1;
                      setCurrentWave(nextW);
                      simRef.current.currentWave = nextW;
                      simRef.current.waveSpawned = 0;
                      simRef.current.spawnTimer = 1.5;
                      simRef.current.paused = false;
                      setBoonChoices(null);
                      safiranAudio.play("upgrade");
                    }}
                    className="flex flex-col justify-between rounded-2xl border border-amber-400/35 bg-gradient-to-b from-amber-500/15 to-cyan-950/30 p-3 text-right transition hover:border-amber-300 hover:scale-[1.02] active:scale-95"
                  >
                    <div className="space-y-1.5">
                      <span className="inline-block rounded-lg bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300">
                        {boon.badge}
                      </span>
                      <div className="text-xs font-black text-white">{boon.title}</div>
                      <p className="text-[11px] leading-5 text-slate-300">{boon.desc}</p>
                    </div>
                    <span className="mt-3 block rounded-xl bg-amber-500 py-1.5 text-center text-[11px] font-black text-slate-950">
                      {"انتخاب برکت ◄"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

                {(coachStep > 0 || sageAlert) && (
          <SageGuideOverlay
            compact
            backdrop
            minimized={sageMinimized}
            onRestore={() => setSageMinimized(false)}
            onDismiss={() => {
              if (sageAlert) {
                setSageAlert(null);
              } else {
                setSageMinimized(true);
              }
              simRef.current.paused = false;
            }}
            badge={
              sageAlert
                ? "هشدار بابا دانا"
                : coachStep === 1
                ? "بابا دانا • قدم ۱ از ۳"
                : coachStep === 2
                ? "بابا دانا • قدم ۲ از ۳"
                : coachStep === 3
                ? "بابا دانا • قدم ۳ از ۳"
                : "بابا دانا"
            }
            message={
              sageAlert
                ? sageAlert
                : coachStep === 1
                ? "سلام سفیر کوچولو! روی نور زردی که از آسمون میاد بزن تا انرژی بگیری ✨"
                : coachStep === 2
                ? "آفرین! حالا کارت «یاد خدا» رو بردار و توی خونه سبز بکار 🌱"
                : coachStep === 3
                ? "دوباره روی همون برجی که کاشتی بزن تا سطح ۲ بشه و قوی‌تر شلیک کنه ⭐"
                : "ایول! جلوی بقیه دشمن‌ها رو بگیر تا به خیمه نرسن 🛡️"
            }
            actionLabel={
              sageAlert
                ? "فهمیدم ◄"
                : coachStep < 4
                ? "قدم بعدی ◄"
                : "شروع دفاع ◄"
            }
            onAction={() => {
              if (sageAlert) {
                setSageAlert(null);
              } else if (coachStep >= 4) {
                setCoachStep(0);
              } else {
                setCoachStep((s) => s + 1);
              }
            }}
          />
        )}

                {/* نوار وضعیت بهینه و تک‌ردیفه برای موبایل و دسکتاپ */}
        <div className="flex items-center justify-between gap-1 border-b-2 border-sky-300 bg-gradient-to-l from-sky-600 via-cyan-600 to-teal-600 px-1.5 sm:px-3 py-1 sm:py-1.5 shadow-md shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <span className="rounded-lg border border-amber-300/60 bg-amber-500/25 px-1.5 sm:px-2 py-0.5 text-[10.5px] sm:text-xs font-black text-amber-200 tabular-nums shrink-0">
              {"✨"}{PERSIAN_DIGITS(energy)}
            </span>
            <span
              className={`rounded-lg border px-1.5 sm:px-2 py-0.5 text-[10.5px] sm:text-xs font-black tabular-nums shrink-0 ${
                tentHp <= 35
                  ? "border-rose-300 bg-rose-500/35 text-rose-100 animate-pulse"
                  : "border-emerald-300/60 bg-emerald-500/25 text-emerald-100"
              }`}
            >
              {"⛺"}{PERSIAN_DIGITS(tentHp)}{"٪"}
            </span>
            <span className="rounded-lg border border-cyan-300/40 bg-cyan-500/20 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-black text-cyan-100 tabular-nums truncate">
              {isEndless ? `موج ${PERSIAN_DIGITS(currentWave)}` : `${PERSIAN_DIGITS(defeatedCount)}/${PERSIAN_DIGITS(mission.wavesCount)}`}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
                        <button
              type="button"
              onClick={() => {
                const next = gameSpeed === 1 ? 2 : 1;
                setGameSpeed(next);
                gameSpeedRef.current = next;
              }}
              className={`rounded-lg border px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-black transition ${
                gameSpeed === 2
                  ? "border-amber-200 bg-amber-400 text-slate-950"
                  : "border-white/25 bg-white/10 text-white"
              }`}
            >
              {gameSpeed === 2 ? "⏩ ۲×" : "▶ ۱×"}
            </button>
            <button
              type="button"
              disabled={ultimateCharge < 100}
              onClick={triggerNoorUltimate}
              className={`rounded-lg border px-1.5 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black transition ${
                ultimateCharge >= 100
                  ? "border-amber-300 bg-gradient-to-r from-amber-500 to-emerald-600 text-white animate-pulse"
                  : "border-white/20 bg-white/10 text-slate-200"
              }`}
            >
              {ultimateCharge >= 100 ? "🤲 یا صاحب‌الزمان!" : `🤲${PERSIAN_DIGITS(ultimateCharge)}٪`}
            </button>

            <button
              type="button"
              disabled={ultimateCharge < 50}
              onClick={triggerShieldRepair}
              title="احیای جان مدافعان و خیمه (۵۰٪ انرژی)"
              className={`rounded-lg border px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-black transition ${
                ultimateCharge >= 50
                  ? "border-sky-300 bg-gradient-to-r from-sky-500 to-teal-600 text-white shadow-sm active:scale-95"
                  : "border-white/15 bg-white/10 text-slate-300 opacity-55"
              }`}
            >
              {"🕌 توسل"}
            </button>

            <button
              type="button"
              onClick={() => {
                simRef.current.paused = true;
                setSageMinimized(false);
                setCoachStep(1);
              }}
              className="rounded-lg border border-amber-200 bg-amber-400 px-1.5 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black text-slate-950 shadow-sm"
            >
              {"📖"}<span className="hidden xs:inline">{" راهنما"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                simRef.current.running = false;
                onExit();
              }}
              className="rounded-lg border border-white/20 bg-white/10 px-1.5 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-white"
            >
              {"✕"}
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0 flex-col-reverse sm:flex-row gap-1.5 p-1.5">
                    {/* نوار ۴ کارت فشرده و بهینه در پایین موبایل (و ستون کناری در دسکتاپ) */}
          <div className="flex sm:w-26 shrink-0 flex-row sm:flex-col items-stretch justify-between gap-1 rounded-xl border border-sky-300 bg-white/95 p-1 shadow-md">
            <div className="grid flex-1 grid-cols-4 sm:grid-cols-1 gap-1">
              {unlockedTypes.map((key) => {
                const card = DEFENDER_CATALOG[key];
                const isSelected = selectedCard === key && !recycleMode;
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
                      inspectedIdRef.current = null;
                      setInspectedUnit(null);
                      setSelectedCard(key);
                      draggingCardRef.current = key;
                      setDraggingCard(key);
                      setDragPos(mapClientToStage(e.clientX, e.clientY));
                    }}
                    className={`flex h-full min-h-0 w-full flex-col items-center justify-center rounded-lg border px-0.5 py-0.5 text-center transition touch-none select-none ${
                      isSelected
                        ? "border-amber-400 bg-amber-500/25 shadow-sm"
                        : canAfford
                        ? "border-white/15 bg-white/10 active:scale-95"
                        : "border-white/10 bg-slate-900/60 opacity-40"
                    }`}
                  >
                    <div className="h-5 w-5 sm:h-8 sm:w-8 flex items-center justify-center overflow-hidden">
                      <div className="scale-[0.55] sm:scale-90 origin-center">
                        <DefenderSvg type={key} level={1} />
                      </div>
                    </div>
                    <span className="text-[8px] sm:text-[10px] font-black text-white leading-tight truncate max-w-full">
                      {card.name}
                    </span>
                    <span className="rounded bg-amber-400/90 px-1 text-[8px] sm:text-[9.5px] font-black text-slate-950 leading-tight tabular-nums">
                      {"✨"}{PERSIAN_DIGITS(card.cost)}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setRecycleMode((r) => !r)}
              className={`shrink-0 sm:w-full flex flex-col sm:flex-row items-center justify-center rounded-lg border px-1.5 py-1 text-[8.5px] sm:text-[10px] font-black leading-tight transition ${
                recycleMode
                  ? "border-rose-500 bg-rose-500 text-white animate-pulse"
                  : "border-slate-200 bg-slate-100 text-slate-700"
              }`}
            >
              <span>{"♻"}</span>
              <span className="mt-0.5 sm:mt-0 sm:mr-1">{recycleMode ? "لمس" : "حذف"}</span>
            </button>
          </div>

          {/* بوم سه‌بعدی واقعی WebGL / Three.js */}
          <div
            ref={mountRef}
            onPointerDown={handleStagePointerDown}
            className="relative flex-1 overflow-hidden rounded-2xl border-2 border-amber-400/50 shadow-2xl cursor-pointer touch-none"
          >
            {dangerAlert && (
              <div className="pointer-events-none absolute top-2 left-1/2 z-20 -translate-x-1/2 rounded-full border border-rose-300/80 bg-rose-600/90 px-3 py-0.5 text-[10px] sm:text-xs font-black text-white shadow-lg animate-pulse">
                {"⚠️ خطر نزدیک شدن دشمن به خیمه عهد!"}
              </div>
            )}

            {inspectedUnit && (() => {
              const spec = DEFENDER_CATALOG[inspectedUnit.type];
              const isMaxLevel = inspectedUnit.level >= 3 || inspectedUnit.type === "isar";
              const upCost = Math.round(spec.cost * 0.85 * inspectedUnit.level);
              const canUpgrade = !isMaxLevel && energy >= upCost;
              const refund = Math.round(spec.cost * 0.7 * inspectedUnit.level);
              const hpPct = Math.max(0, Math.min(100, Math.round((inspectedUnit.hp / Math.max(1, inspectedUnit.maxHp)) * 100)));

              return (
                <div
                  dir="rtl"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute bottom-2.5 left-1/2 z-30 w-[92%] max-w-xs -translate-x-1/2 rounded-2xl border border-amber-400/75 bg-slate-900/95 p-2.5 text-white shadow-2xl backdrop-blur-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-xl border border-amber-300/30 bg-slate-800/90">
                        <div className="scale-75">
                          <DefenderSvg type={inspectedUnit.type} level={inspectedUnit.level} />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-black text-amber-300">
                            {spec.name}
                          </span>
                          <span className="shrink-0 rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-200">
                            {`سطح ${PERSIAN_DIGITS(inspectedUnit.level)}`}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-700">
                            <div
                              style={{ width: `${hpPct}%` }}
                              className="h-full rounded-full bg-emerald-400 transition-all"
                            />
                          </div>
                          <span className="text-[9.5px] font-bold text-slate-300 tabular-nums">
                            {`${PERSIAN_DIGITS(inspectedUnit.hp)}/${PERSIAN_DIGITS(inspectedUnit.maxHp)}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        inspectedIdRef.current = null;
                        setInspectedUnit(null);
                      }}
                      className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white"
                    >
                      {"✕"}
                    </button>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5">
                    {inspectedUnit.type === "isar" ? (
                      <div className="flex-1 rounded-xl border border-slate-700 bg-slate-800/80 py-1.5 text-center text-[10.5px] font-bold text-slate-300">
                        {"واحد فداکار (تک‌سطح)"}
                      </div>
                    ) : isMaxLevel ? (
                      <div className="flex-1 rounded-xl border border-amber-400/40 bg-amber-500/20 py-1.5 text-center text-[10.5px] font-black text-amber-300">
                        {"🌟 حداکثر سطح (۳)"}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => upgradeDefenderById(inspectedUnit.id)}
                        className={`flex-1 rounded-xl py-1.5 px-2 text-[10.5px] font-black transition ${
                          canUpgrade
                            ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-md active:scale-95"
                            : "bg-slate-800 text-slate-400 opacity-60"
                        }`}
                      >
                        {`⬆️ ارتقا به سطح ${PERSIAN_DIGITS(inspectedUnit.level + 1)} (✨${PERSIAN_DIGITS(upCost)})`}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => recycleDefenderById(inspectedUnit.id)}
                      className="rounded-xl border border-rose-400/40 bg-rose-600/25 px-2.5 py-1.5 text-[10.5px] font-black text-rose-200 transition hover:bg-rose-600/40 active:scale-95"
                    >
                      {`♻️ +✨${PERSIAN_DIGITS(refund)}`}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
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
      </div>
    </div>
  );
}