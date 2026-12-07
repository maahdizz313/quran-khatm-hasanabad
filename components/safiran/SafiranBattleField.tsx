"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { MissionConfig } from "@/lib/safiran-missions";
import { DefenderSvg } from "./SafiranArt";
import { safiranAudio } from "@/lib/safiran-audio";
import {
  buildDefender3DMesh,
  buildEnemy3DMesh,
  buildTawbahArrow3DMesh,
  buildTentCitadel3DMesh,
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
  fuseTimer?: number;
  mesh?: THREE.Group;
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
  knockback: number;
  burnTimer: number;
  laneShiftCooldown: number;
  walkPhase: number;
  armDetached: boolean;
  mesh?: THREE.Group;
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
  mesh: THREE.Mesh;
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
    name: "مناره نور",
    cost: 50,
    unlockMission: 1,
    shortTip: "شلیک تیرهای نورانی در خط مستقیم",
    detailedGuide:
      "به دشمنانِ روبه‌روی خود تیر نورانی شلیک می‌کند. اگر پشت «دژ صبر» قرار بگیرد، تیرهایش ۲ برابر قوی‌تر می‌شود.",
    maxHp: 135,
    accentColor: "#fbbf24",
  },
  salawat: {
    name: "چشمه صلوات",
    cost: 40,
    unlockMission: 2,
    shortTip: "تولید انرژی + افزایش سرعت برج‌های مجاور",
    detailedGuide:
      "انرژی نور تولید می‌کند و سرعت شلیک برج‌های چسبیده به خود را ۲۵٪ افزایش می‌دهد.",
    maxHp: 110,
    accentColor: "#34d399",
  },
  shield: {
    name: "دژ صبر",
    cost: 45,
    unlockMission: 4,
    shortTip: "سد مقاوم + تقویت مناره پشت سر",
    detailedGuide:
      "جان بسیار زیادی دارد و تیرهای مناره نور با عبور از آن تقویت می‌شوند.",
    maxHp: 460,
    accentColor: "#38bdf8",
  },
  lightning: {
    name: "صاعقه امید",
    cost: 75,
    unlockMission: 6,
    shortTip: "پرتو سنگین + کاهش ۵۰٪ سرعت دشمن",
    detailedGuide:
      "علاوه بر آسیب بالا، سرعت حرکت دشمنان سریع و غول‌ها را نصف می‌کند.",
    maxHp: 145,
    accentColor: "#c084fc",
  },
  ilm: {
    name: "محراب علم",
    cost: 95,
    unlockMission: 9,
    shortTip: "شلیک هم‌زمان به ۳ لاین",
    detailedGuide:
      "هم‌زمان به لاین خود، لاین بالا و لاین پایین پرتو دانش شلیک می‌کند.",
    maxHp: 150,
    accentColor: "#38bdf8",
  },
  taqwa: {
    name: "حصار تقوا",
    cost: 65,
    unlockMission: 13,
    shortTip: "هاله سوزان پیوسته اطراف خود",
    detailedGuide:
      "به تمام دشمنان نزدیک خود آسیب پیوسته می‌زند.",
    maxHp: 280,
    accentColor: "#10b981",
  },
  isar: {
    name: "نخل ایثار",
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
};

export default function SafiranBattleField({
  mission,
  initialScore,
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
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [ultimateCharge, setUltimateCharge] = useState(20);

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
    paused: true,
    time: 0,
    screenShake: 0,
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
        x: 6,
        kind: "ghofl" as EnemyKind,
        name: "سایه غفلت",
        hp: Math.round(135 * mission.enemyHpMultiplier),
        maxHp: Math.round(135 * mission.enemyHpMultiplier),
        speed: 1.45 * Math.min(1.18, mission.enemySpeedMultiplier),
        slowTimer: 0,
        hitFlash: 0,
        knockback: 0,
        burnTimer: 0,
        laneShiftCooldown: 5,
        walkPhase: 0,
        armDetached: false,
      },
    ] as EnemyUnit[],
    projectiles: [] as Projectile3D[],
    particles: [] as Particle3D[],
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
    scene.background = new THREE.Color(0x38bdf8);
    scene.fog = new THREE.FogExp2(0x7dd3fc, 0.022);

    const w0 = Math.max(300, container.clientWidth);
    const h0 = Math.max(180, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(38, w0 / h0, 0.1, 80);
    // زاویه دوربین سه‌بعدی ایزومتریک سینمایی مشرف به کل میدان نبرد
    camera.position.set(0.4, lanesCount === 1 ? 6.4 : 7.8, lanesCount === 1 ? 7.2 : 8.6);
    camera.lookAt(0.35, 0.2, 0.15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w0, h0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // نورپردازی سه‌نقطه‌ای سینمایی (خورشید + آسمان + نور گرم خیمه)
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x15803d, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
    sunLight.position.set(7, 12, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 30;
    const d = 7.5;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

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

    // درختان سه‌بعدی پیرامون دشت
    const treeCoords = [
      [-6.5, -3.5],
      [-2.5, -4.4],
      [2.2, -4.5],
      [6.8, -3.6],
      [-6.4, 3.6],
      [6.6, 3.5],
    ];
    for (const [tx, tz] of treeCoords) {
      const tGroup = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.22, 0.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
      );
      trunk.position.y = 0.25;
      trunk.castShadow = true;
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.75, 1),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 })
      );
      crown.position.y = 1.05;
      crown.castShadow = true;
      tGroup.add(trunk, crown);
      tGroup.position.set(tx, -0.2, tz);
      scene.add(tGroup);
    }

    // سکوی صخره‌ای زیر کل جدول بازی
    const stoneBase = new THREE.Mesh(
      new THREE.BoxGeometry(colsCount + 0.35, 0.34, lanesCount + 0.35),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    stoneBase.position.set(0, -0.17, 0);
    stoneBase.receiveShadow = true;
    scene.add(stoneBase);

    // کاشی‌های چمنزار شطرنجی سه‌بعدی برجسته (۸ ستون × N لاین)
    const tileMeshes: THREE.Mesh[] = [];
    const tileGeo = new THREE.BoxGeometry(0.96, 0.1, 0.96);
    for (let r = 0; r < lanesCount; r++) {
      for (let c = 0; c < colsCount; c++) {
        const isLight = (r + c) % 2 === 0;
        const tileMat = new THREE.MeshStandardMaterial({
          color: isLight ? 0x4ade80 : 0x22c55e,
          roughness: 0.65,
        });
        const tile = new THREE.Mesh(tileGeo, tileMat);
        tile.position.set(colToWorldX(c), 0, laneToWorldZ(r));
        tile.receiveShadow = true;
        tile.userData = { lane: r, col: c, baseColor: isLight ? 0x4ade80 : 0x22c55e };
        scene.add(tile);
        tileMeshes.push(tile);
      }
    }

    // ارگ و بارگاه سه‌بعدی خیمه نور در سمت راست (+X)
    const citadel = buildTentCitadel3DMesh(lanesCount);
    citadel.position.set(colsCount * 0.5 + 0.85, -0.05, 0);
    scene.add(citadel);

    // قرار دادن تیرهای توبه سه‌بعدی در انتهای هر لاین
    const s = simRef.current;
    for (const arrow of s.tawbahArrows) {
      const aMesh = buildTawbahArrow3DMesh();
      aMesh.position.set(colsCount * 0.5 + 0.05, 0.25, laneToWorldZ(arrow.lane));
      scene.add(aMesh);
      arrow.mesh = aMesh;
    }

    // ساخت مش سه‌بعدی برای دشمن اولیه
    for (const en of s.enemies) {
      const eMesh = buildEnemy3DMesh(en.kind);
      eMesh.position.set(pctToWorldX(en.x), 0.05, laneToWorldZ(en.lane));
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
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
      }

      s.time += dt;
      if (s.screenShake > 0) s.screenShake = Math.max(0, s.screenShake - dt * 15);

      // اهتزاز پرچم خیمه نور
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
          s.energy = Math.min(450, s.energy + 5 + salawatBonus);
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
          for (const def of s.defenders) {
            if (def.type !== "taqwa") continue;
            const defXPct = (def.col + 0.5) * colStepPct;
            const pulseDmg = 13 * def.level;
            for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
              const en = s.enemies[ei];
              if (en.lane === def.lane && Math.abs(en.x - defXPct) <= 11) {
                en.hp -= pulseDmg;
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

        // تولید گوی‌های انرژی سه‌بعدی
        s.orbTimer -= dt;
        if (s.orbTimer <= 0) {
          s.orbTimer = 8.5;
          if (s.orbs.length < 2) {
            const lane = Math.floor(Math.random() * lanesCount);
            const x = 16 + Math.floor(Math.random() * 68);
            const orbMesh = new THREE.Mesh(
              new THREE.SphereGeometry(0.24, 16, 16),
              new THREE.MeshStandardMaterial({
                color: 0xfde047,
                emissive: 0xf59e0b,
                emissiveIntensity: 0.85,
                roughness: 0.2,
              })
            );
            orbMesh.position.set(pctToWorldX(x), 0.45, laneToWorldZ(lane));
            orbMesh.castShadow = true;
            scene.add(orbMesh);
            s.orbs.push({
              id: nextEntityId.current++,
              lane,
              x,
              value: 25,
              ttl: 7.5,
              bobPhase: 0,
              mesh: orbMesh,
            });
          }
        }

        for (let i = s.orbs.length - 1; i >= 0; i--) {
          const orb = s.orbs[i];
          orb.ttl -= dt;
          orb.bobPhase += dt * 4;
          orb.mesh.position.y = 0.45 + Math.sin(orb.bobPhase) * 0.1;
          orb.mesh.rotation.y += dt * 2;
          if (orb.ttl <= 0) {
            scene.remove(orb.mesh);
            s.orbs.splice(i, 1);
          }
        }

        // تولید موج دشمنان سه‌بعدی
        if (s.spawnedCount < mission.wavesCount) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            const isBoss = s.spawnedCount === mission.wavesCount - 1;
            const batchSize =
              !isBoss && s.spawnedCount > 2 && mission.id >= 2 && s.spawnedCount % 3 === 0 ? 2 : 1;

            for (let b = 0; b < batchSize && s.spawnedCount < mission.wavesCount; b++) {
              const lane = Math.floor(Math.random() * lanesCount);
              const offsetX = b * 7;
              const roll = Math.random();
              const kind: EnemyKind = isBoss
                ? "boss"
                : roll < 0.42 || mission.id === 1
                ? "ghofl"
                : roll < 0.72
                ? "tardid"
                : "naomidi";

              const baseHp = kind === "boss" ? 920 : kind === "naomidi" ? 320 : kind === "tardid" ? 125 : 155;
              const baseSpd = kind === "boss" ? 0.95 : kind === "tardid" ? 1.85 : kind === "naomidi" ? 1.1 : 1.4;
              const eMesh = buildEnemy3DMesh(kind);
              eMesh.position.set(pctToWorldX(1 + offsetX), 0.05, laneToWorldZ(lane));
              scene.add(eMesh);

              s.enemies.push({
                id: nextEntityId.current++,
                lane,
                x: 1 + offsetX,
                kind,
                name: kind === "boss" ? mission.bossName : kind,
                hp: Math.round(baseHp * mission.enemyHpMultiplier),
                maxHp: Math.round(baseHp * mission.enemyHpMultiplier),
                speed: baseSpd * Math.min(1.18, mission.enemySpeedMultiplier),
                slowTimer: 0,
                hitFlash: 0,
                knockback: 0,
                burnTimer: 0,
                laneShiftCooldown: 4.5,
                walkPhase: Math.random() * 6,
                armDetached: false,
                mesh: eMesh,
              });
              s.spawnedCount += 1;
            }
            s.spawnTimer = Math.max(4.4, 6.6 - mission.id * 0.14);
          }
        }

        // شلیک برج‌های سه‌بعدی
        for (const def of s.defenders) {
          if (def.recoil > 0) def.recoil = Math.max(0, def.recoil - dt * 5);
          if (def.mesh) {
            const orbObj = def.mesh.getObjectByName("orb");
            if (orbObj) orbObj.rotation.y += dt * 3;
            const flameObj = def.mesh.getObjectByName("flame");
            if (flameObj) flameObj.scale.y = 0.9 + Math.sin(s.time * 16 + def.col) * 0.18;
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

            if (projColor === "super") safiranAudio.play("shoot_super");
            else if (projColor === "ilm") safiranAudio.play("shoot_ilm");
            else if (projColor === "cyan") safiranAudio.play("shoot_lightning");
            else safiranAudio.play("shoot_torch");

            const baseDmg =
              (def.type === "torch" ? 22 : def.type === "ilm" ? 20 : 34) *
              (1 + (def.level - 1) * 0.42);

            const hexColor =
              projColor === "super" || projColor === "ilm"
                ? 0x38bdf8
                : projColor === "cyan"
                ? 0xe879f9
                : 0xfacc15;

            for (const tLane of targetLanes) {
              const pMesh = new THREE.Mesh(
                new THREE.SphereGeometry(projColor === "super" ? 0.16 : 0.12, 12, 12),
                new THREE.MeshBasicMaterial({ color: hexColor })
              );
              pMesh.position.set(colToWorldX(def.col) - 0.3, 0.65, laneToWorldZ(tLane));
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
          proj.x -= 48 * dt;
          proj.mesh.position.x = pctToWorldX(proj.x);

          const target = s.enemies.find((e) => e.lane === proj.lane && Math.abs(e.x - proj.x) < 5);
          if (target) {
            const dmg = Math.round(proj.damage);
            target.hp -= dmg;
            target.hitFlash = 0.16;
            target.knockback = proj.color === "super" ? 2.4 : 1.2;
            if (proj.slows) target.slowTimer = 3.2;

            if (proj.color === "super") safiranAudio.play("hit_super");
            else if (proj.color === "ilm") safiranAudio.play("hit_ilm");
            else if (proj.color === "cyan") safiranAudio.play("hit_lightning");
            else safiranAudio.play("hit_torch");

            // قطع دست دشمن در ۵۰٪ جان در مدل سه‌بعدی
            if (!target.armDetached && target.hp > 0 && target.hp <= target.maxHp * 0.5) {
              target.armDetached = true;
              const armObj = target.mesh?.getObjectByName("frontArm");
              if (armObj) armObj.visible = false;
              safiranAudio.play("limb_detach");
              spawn3DBurst(pctToWorldX(target.x), 0.5, laneToWorldZ(target.lane), 0xfacc15, 12);
            }

            const burstColor =
              proj.color === "super" || proj.color === "ilm"
                ? 0x38bdf8
                : proj.color === "cyan"
                ? 0xe879f9
                : 0xfacc15;
            spawn3DBurst(pctToWorldX(target.x), 0.45, laneToWorldZ(target.lane), burstColor, 8);

            scene.remove(proj.mesh);
            s.projectiles.splice(i, 1);

            if (target.hp <= 0) {
              if (target.mesh) scene.remove(target.mesh);
              const idx = s.enemies.indexOf(target);
              if (idx !== -1) s.enemies.splice(idx, 1);
              s.defeatedCount += 1;
              const pts = target.kind === "boss" ? 400 : 50;
              s.score += pts;
              s.energy = Math.min(450, s.energy + (target.kind === "boss" ? 60 : 12));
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

        // حرکت تیر توبه سه‌بعدی در لاین
        for (const arrow of s.tawbahArrows) {
          if (arrow.mesh) {
            arrow.mesh.position.y = 0.28 + Math.sin(s.time * 4 + arrow.lane) * 0.04;
          }
          if (arrow.status !== "firing") continue;
          arrow.x -= 88 * dt;
          if (arrow.mesh) arrow.mesh.position.x = pctToWorldX(arrow.x);
          spawn3DBurst(pctToWorldX(arrow.x), 0.3, laneToWorldZ(arrow.lane), 0xfde047, 2);

          for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
            const en = s.enemies[ei];
            if (en.lane === arrow.lane && Math.abs(en.x - arrow.x) <= 7) {
              if (en.mesh) scene.remove(en.mesh);
              s.enemies.splice(ei, 1);
              s.defeatedCount += 1;
              s.score += en.kind === "boss" ? 400 : 50;
              spawn3DBurst(pctToWorldX(en.x), 0.5, laneToWorldZ(en.lane), 0x38bdf8, 16);
              safiranAudio.play("boom");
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
          if (en.slowTimer > 0) en.slowTimer = Math.max(0, en.slowTimer - dt);
          if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
          if (en.knockback > 0) {
            en.x = Math.max(0.5, en.x - en.knockback * 12 * dt);
            en.knockback = Math.max(0, en.knockback - dt * 8.5);
          }
          en.walkPhase += dt * (en.slowTimer > 0 ? 4.5 : 9.0);

          if (en.kind === "tardid" && lanesCount > 1 && en.x > 16 && en.x < 78) {
            en.laneShiftCooldown -= dt;
            if (en.laneShiftCooldown <= 0) {
              en.laneShiftCooldown = 4.8;
              const nextLane = en.lane + (Math.random() < 0.5 ? -1 : 1);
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
              if (blockingDef.mesh) scene.remove(blockingDef.mesh);
              const dIdx = s.defenders.indexOf(blockingDef);
              if (dIdx !== -1) s.defenders.splice(dIdx, 1);
              spawn3DBurst(colToWorldX(blockingDef.col), 0.4, laneToWorldZ(blockingDef.lane), 0xf43f5e, 14);
              safiranAudio.play("boom");
            }
          } else {
            en.x += effSpeed * dt;
          }

          if (en.mesh) {
            en.mesh.position.x = pctToWorldX(en.x);
            en.mesh.position.z = laneToWorldZ(en.lane);
            en.mesh.position.y = 0.05 + Math.abs(Math.sin(en.walkPhase)) * 0.07;
            const lLeg = en.mesh.getObjectByName("leftLeg");
            const rLeg = en.mesh.getObjectByName("rightLeg");
            if (lLeg && rLeg) {
              lLeg.rotation.z = Math.sin(en.walkPhase) * 0.45;
              rLeg.rotation.z = -Math.sin(en.walkPhase) * 0.45;
            }
          }

          if (en.x >= 96) {
            const laneArrow = s.tawbahArrows.find((a) => a.lane === en.lane);
            if (laneArrow && laneArrow.status === "ready") {
              laneArrow.status = "firing";
              laneArrow.x = 98;
              s.screenShake = 0.22;
              safiranAudio.play("noorWave");
              continue;
            }
            if (laneArrow && laneArrow.status === "firing") continue;

            if (en.x >= 99) {
              if (en.mesh) scene.remove(en.mesh);
              s.enemies.splice(i, 1);
              s.defeatedCount += 1;
              const damageToTent = en.kind === "boss" ? 65 : 28;
              s.tentHp = Math.max(0, s.tentHp - damageToTent);
              s.screenShake = 0.25;
              safiranAudio.play("lose");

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

      // ذرات انفجار سه‌بعدی
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        p.vy -= 9.5 * dt;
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
        setUltimateCharge(Math.floor(s.ultimateCharge));
      }

      camera.position.x = 0.4 + (s.screenShake > 0 ? (Math.random() - 0.5) * s.screenShake : 0);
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

    s.energy -= spec.cost;
    const dMesh = buildDefender3DMesh(cardType, 1);
    dMesh.position.set(colToWorldX(col), 0.05, laneToWorldZ(lane));
    ctx3d.scene.add(dMesh);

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
      mesh: dMesh,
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

    // ۱. جمع‌آوری گوی‌های انرژی سه‌بعدی
    if (s.orbs.length > 0) {
      const orbHits = ctx3d.raycaster.intersectObjects(s.orbs.map((o) => o.mesh), false);
      if (orbHits.length > 0) {
        const hitMesh = orbHits[0].object as THREE.Mesh;
        const idx = s.orbs.findIndex((o) => o.mesh === hitMesh);
        if (idx !== -1) {
          const orb = s.orbs[idx];
          ctx3d.scene.remove(orb.mesh);
          s.orbs.splice(idx, 1);
          s.energy = Math.min(450, s.energy + orb.value);
          spawn3DBurst(hitMesh.position.x, 0.5, hitMesh.position.z, 0xfacc15, 12);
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

    placeOrUpgradeAtTile(tile.lane, tile.col, selectedCard);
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

              <button
                type="button"
                onClick={handleStartBattleFromStory}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-2.5 text-xs font-black text-white shadow-lg transition hover:brightness-110"
              >
                {"شروع نبرد سه‌بعدی ◄"}
              </button>
            </div>
          </div>
        )}

        {/* نوار وضعیت فشرده بالای صفحه */}
        <div className="flex items-center justify-between gap-1.5 border-b border-amber-400/30 bg-[#0b132b]/95 px-2.5 py-1">
          <div className="flex items-center gap-1.5">
            <span className="rounded-xl border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-xs font-black text-amber-300 tabular-nums">
              {"✨ "}{PERSIAN_DIGITS(energy)}
            </span>
            <span
              className={`rounded-xl border px-2 py-0.5 text-xs font-black tabular-nums ${
                tentHp <= 35
                  ? "border-rose-400 bg-rose-500/25 text-rose-200 animate-pulse"
                  : "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
              }`}
            >
              {"⛺ "}{PERSIAN_DIGITS(tentHp)}{"٪"}
            </span>
            <span className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-xs font-black text-cyan-200 tabular-nums">
              {PERSIAN_DIGITS(defeatedCount)}/{PERSIAN_DIGITS(mission.wavesCount)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={ultimateCharge < 100}
              onClick={triggerNoorUltimate}
              className={`rounded-xl border px-2.5 py-0.5 text-[11px] font-black transition ${
                ultimateCharge >= 100
                  ? "border-amber-300 bg-gradient-to-r from-amber-500 to-emerald-600 text-white animate-pulse"
                  : "border-white/15 bg-white/5 text-slate-400"
              }`}
            >
              {ultimateCharge >= 100 ? "🌟 ندای فرج!" : `🌟 ${PERSIAN_DIGITS(ultimateCharge)}٪`}
            </button>

            <button
              type="button"
              onClick={() => {
                simRef.current.running = false;
                onExit();
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-slate-300"
            >
              {"خروج"}
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0 flex-row gap-1.5 p-1">
          {/* ستون کارت‌های نیرو */}
          <div className="flex w-[74px] sm:w-28 shrink-0 flex-col justify-between gap-1 rounded-xl border border-amber-400/25 bg-[#0d1633] p-1">
            <div className="space-y-1 overflow-y-auto no-scrollbar">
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
                      setSelectedCard(key);
                      draggingCardRef.current = key;
                      setDraggingCard(key);
                      setDragPos(mapClientToStage(e.clientX, e.clientY));
                    }}
                    className={`flex w-full flex-col items-center rounded-xl border-2 p-1 text-center transition touch-none select-none ${
                      isSelected
                        ? "border-amber-300 bg-amber-500/25"
                        : canAfford
                        ? "border-white/15 bg-white/[0.06]"
                        : "border-white/10 bg-white/[0.02] opacity-40"
                    }`}
                  >
                    <DefenderSvg type={key} level={1} />
                    <span className="mt-0.5 text-[9px] font-black text-white truncate max-w-full">
                      {card.name}
                    </span>
                    <span className="rounded bg-black/55 px-1 text-[8.5px] font-black text-amber-300 tabular-nums">
                      {"✨ "}{PERSIAN_DIGITS(card.cost)}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setRecycleMode((r) => !r)}
              className={`w-full rounded-xl border py-1 text-[9.5px] font-black transition ${
                recycleMode
                  ? "border-rose-400 bg-rose-500/30 text-rose-100 animate-pulse"
                  : "border-white/15 bg-white/5 text-slate-300"
              }`}
            >
              {recycleMode ? "♻ لمس برج" : "♻ بازیافت"}
            </button>
          </div>

          {/* بوم سه‌بعدی واقعی WebGL / Three.js */}
          <div
            ref={mountRef}
            onPointerDown={handleStagePointerDown}
            className="relative flex-1 overflow-hidden rounded-2xl border-2 border-amber-400/40 shadow-2xl cursor-pointer touch-none"
          />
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