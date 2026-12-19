import * as THREE from "three";

export type Defender3DType = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";
export type Enemy3DType = "ghofl" | "tardid" | "naomidi" | "boss";

const texCache: Record<string, THREE.CanvasTexture> = {};

function getRadialGlowTex(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (texCache["radial_glow"]) return texCache["radial_glow"];
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  grad.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
  grad.addColorStop(0.75, "rgba(255, 255, 255, 0.12)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  texCache["radial_glow"] = t;
  return t;
}

const PERSIAN_DIGITS_MAP = "۰۱۲۳۴۵۶۷۸۹";
function toFaNum(n: number | string): string {
  return String(n).replace(/\d/g, (d) => PERSIAN_DIGITS_MAP[Number(d)]);
}

// ساخت تابلوی اسم فارسی و نوار جان زنده بالای سر هر کاراکتر
export function createUnitHudSprite(
  name: string,
  hp: number,
  maxHp: number,
  isEnemy: boolean
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 112;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.28, 0.38, 1);
  sprite.center.set(0.5, 0);
  sprite.position.y = isEnemy ? 1.06 : 0.96;
  sprite.renderOrder = 20;

  sprite.userData = {
    canvas,
    texture,
    isEnemy,
    lastName: "",
    lastHp: -1,
    lastMaxHp: -1,
  };

  updateUnitHudSprite(sprite, name, hp, maxHp);
  return sprite;
}

export function updateUnitHudSprite(
  sprite: THREE.Sprite | undefined,
  name: string,
  hp: number,
  maxHp: number,
  isUnderAttack = false
) {
  if (!sprite || !sprite.userData?.canvas) return;
  const safeHp = Math.max(0, Math.round(hp));
  const safeMax = Math.max(1, Math.round(maxHp));
  const data = sprite.userData as {
    canvas: HTMLCanvasElement;
    texture: THREE.CanvasTexture;
    isEnemy: boolean;
    lastName: string;
    lastHp: number;
    lastMaxHp: number;
    lastUnderAttack?: boolean;
    lastDrawMs?: number;
  };

  if (
    data.lastName === name &&
    data.lastHp === safeHp &&
    data.lastMaxHp === safeMax &&
    Boolean(data.lastUnderAttack) === isUnderAttack
  ) {
    return;
  }
  const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (
    safeHp > 0 &&
    data.lastName === name &&
    Boolean(data.lastUnderAttack) === isUnderAttack &&
    data.lastDrawMs &&
    nowMs - data.lastDrawMs < 160
  ) {
    return;
  }
  data.lastDrawMs = nowMs;
  data.lastName = name;
  data.lastHp = safeHp;
  data.lastMaxHp = safeMax;
  data.lastUnderAttack = isUnderAttack;

  const ctx = data.canvas.getContext("2d");
  if (!ctx) return;
  const w = data.canvas.width;
  const h = data.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // نوار جان زنده بالای سر نیروها (بدون نمایش اسم بالای سر مدافعان و مهاجمان)
  const barW = data.isEnemy ? 164 : 144;
  const barH = data.isEnemy ? 28 : 24;
  const barX = (w - barW) / 2;
  const barY = 72;
  const ratio = Math.max(0, Math.min(1, safeHp / safeMax));

  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.lineWidth = isUnderAttack ? 3.5 : 2.5;
  ctx.strokeStyle = data.isEnemy
    ? "#fecdd3"
    : isUnderAttack
    ? "#fb7185"
    : "#ffffff";
  ctx.stroke();

  if (ratio > 0) {
    const innerPad = 3.5;
    const fillW = Math.max(10, (barW - innerPad * 2) * ratio);
    ctx.beginPath();
    ctx.roundRect(barX + innerPad, barY + innerPad, fillW, barH - innerPad * 2, (barH - innerPad * 2) / 2);
    ctx.fillStyle = data.isEnemy
      ? "#f43f5e"
      : isUnderAttack
      ? "#f43f5e"
      : ratio > 0.55
      ? "#22c55e"
      : ratio > 0.25
      ? "#facc15"
      : "#fb7185";
    ctx.fill();
  }

  data.texture.needsUpdate = true;
}

const jewelMatCache = new Map<string, THREE.MeshStandardMaterial>();
const edgeGeoCache = new WeakMap<THREE.BufferGeometry, THREE.EdgesGeometry>();
const edgeLineMatCache = new Map<string, THREE.LineBasicMaterial>();

// متریال روشن، شاد و جواهرگونه با کش اشتراکی برای جلوگیری از افت فریم
function jewelMat(baseHex: number, emissiveHex: number, intensity = 0.28, opacity = 1): THREE.MeshStandardMaterial {
  const key = `${baseHex}:${emissiveHex}:${intensity}:${opacity}`;
  const cached = jewelMatCache.get(key);
  if (cached) return cached;
  const mat = new THREE.MeshStandardMaterial({
    color: baseHex,
    emissive: emissiveHex,
    emissiveIntensity: intensity,
    roughness: 0.34,
    metalness: 0.35,
    transparent: opacity < 1,
    opacity,
  });
  jewelMatCache.set(key, mat);
  return mat;
}

function goldenEdge(geo: THREE.BufferGeometry, colorHex: number, opacity = 0.85): THREE.LineSegments {
  let edges = edgeGeoCache.get(geo);
  if (!edges) {
    edges = new THREE.EdgesGeometry(geo);
    edgeGeoCache.set(geo, edges);
  }
  const matKey = `${colorHex}:${opacity}`;
  let lineMat = edgeLineMatCache.get(matKey);
  if (!lineMat) {
    lineMat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity });
    edgeLineMatCache.set(matKey, lineMat);
  }
  return new THREE.LineSegments(edges, lineMat);
}

function createExpressiveFace(opts: {
  irisColor: number;
  eyeScale?: number;
  spacing?: number;
  browStyle?: "sleepy" | "sly" | "angry" | "heroic" | "cheerful" | "wise";
  browColor?: number;
  hasEyelids?: boolean;
  skinColor?: number;
  mouthStyle?: "yawn" | "smirk" | "snarl" | "stern";
}): THREE.Group {
  const face = new THREE.Group();
  const eyeScale = opts.eyeScale ?? 1;
  const spacing = opts.spacing ?? 0.08;
  const skinColor = opts.skinColor ?? 0x94a3b8;
  const mouthStyle = opts.mouthStyle ?? "stern";

  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.16,
    metalness: 0.02,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: opts.irisColor,
    emissive: opts.irisColor,
    emissiveIntensity: 0.28,
    roughness: 0.25,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050811 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({
    color: opts.browColor ?? 0x1e293b,
    roughness: 0.75,
  });
  const lidMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.65,
  });

  for (const side of [-1, 1]) {
    const zPos = side * spacing;

    // کره چشم با حدقه طبیعی
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044 * eyeScale, 12, 10), scleraMat);
    sclera.scale.set(0.75, 1.0, 1.0);
    sclera.position.set(0, 0.022, zPos);
    face.add(sclera);

    // عنبیه رنگی
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.026 * eyeScale, 10, 8), irisMat);
    iris.scale.set(0.6, 1.0, 1.0);
    iris.position.set(0.024 * eyeScale, 0.022, zPos);
    face.add(iris);

    // مردمک تیره
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015 * eyeScale, 8, 8), pupilMat);
    pupil.scale.set(0.5, 1.0, 1.0);
    pupil.position.set(0.035 * eyeScale, 0.022, zPos);
    face.add(pupil);

    // برق زنده نگاه (Catchlight)
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0065 * eyeScale, 6, 6), glintMat);
    glint.position.set(0.039 * eyeScale, 0.031 * eyeScale, zPos + side * 0.008);
    face.add(glint);

    // پلک متحرک
    if (opts.hasEyelids) {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.048 * eyeScale, 0.046 * eyeScale, 0.088 * eyeScale), lidMat);
      lid.name = side < 0 ? "leftLid" : "rightLid";
      lid.position.set(0.016 * eyeScale, 0.042 * eyeScale, zPos);
      face.add(lid);
    }

    // ابروی حالت‌دار
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.092 * eyeScale), browMat);
    brow.position.set(0.022, 0.068 * eyeScale, zPos);
    if (opts.browStyle === "angry") {
      brow.rotation.x = side * 0.34;
    } else if (opts.browStyle === "sly") {
      brow.rotation.x = side * 0.22;
      brow.position.y += side > 0 ? 0.008 : -0.004;
    } else if (opts.browStyle === "heroic") {
      brow.rotation.x = side * 0.16;
      brow.position.y += 0.004;
    } else if (opts.browStyle === "cheerful") {
      brow.rotation.x = -side * 0.12;
      brow.position.y += 0.008;
    } else if (opts.browStyle === "wise") {
      brow.rotation.x = -side * 0.06;
      brow.position.y += 0.005;
    } else {
      brow.rotation.x = -side * 0.16;
    }
    face.add(brow);
  }

  // بینی برجسته متناسب با شخصیت
  const noseMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), noseMat);
  nose.scale.set(1.35, 0.95, 0.85);
  nose.position.set(0.034, -0.014, 0);
  face.add(nose);

    // خط چانه و لب پایین ظریف و هم‌رنگ پوست (بدون نوار تیره زیر بینی)
  const chinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
  if (mouthStyle === "snarl") {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.12), chinMat);
    jaw.position.set(0.024, -0.068, 0);
    face.add(jaw);

    const toothMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.028, 6), toothMat);
      fang.position.set(0.038, -0.048, side * 0.042);
      face.add(fang);
    }
  } else {
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), chinMat);
    chin.scale.set(0.85, 0.65, 1.35);
    chin.position.set(0.022, -0.068, 0);
    face.add(chin);
  }

  return face;
}

export function buildDefender3DMesh(type: Defender3DType, level = 1): THREE.Group {
  const root = new THREE.Group();

  const tierPalettes: Record<number, Record<Defender3DType, { hull: number; neon: number; accent: number }>> = {
    1: {
      torch: { hull: 0xf59e0b, neon: 0xfbbf24, accent: 0xfef08a },
      salawat: { hull: 0x10b981, neon: 0x34d399, accent: 0xa7f3d0 },
      shield: { hull: 0x0ea5e9, neon: 0x38bdf8, accent: 0xbae6fd },
      lightning: { hull: 0x8b5cf6, neon: 0xa78bfa, accent: 0xf0abfc },
      ilm: { hull: 0x06b6d4, neon: 0x22d3ee, accent: 0xfde047 },
      taqwa: { hull: 0x059669, neon: 0x10b981, accent: 0x6ee7b7 },
      isar: { hull: 0xf97316, neon: 0xfb923c, accent: 0xfde047 },
    },
    2: {
      torch: { hull: 0x0284c7, neon: 0x38bdf8, accent: 0xfef08a },
      salawat: { hull: 0x059669, neon: 0xfbbf24, accent: 0xfef9c3 },
      shield: { hull: 0x4338ca, neon: 0x38bdf8, accent: 0xe0f2fe },
      lightning: { hull: 0xc026d3, neon: 0xf472b6, accent: 0xfef08a },
      ilm: { hull: 0x0d9488, neon: 0xfacc15, accent: 0xffffff },
      taqwa: { hull: 0x047857, neon: 0xfde047, accent: 0xd1fae5 },
      isar: { hull: 0xe11d48, neon: 0xfbbf24, accent: 0xfef08a },
    },
    3: {
      torch: { hull: 0xd97706, neon: 0xfef08a, accent: 0xf43f5e },
      salawat: { hull: 0xf59e0b, neon: 0xfef08a, accent: 0x10b981 },
      shield: { hull: 0xf59e0b, neon: 0xfef9c3, accent: 0x0ea5e9 },
      lightning: { hull: 0xd97706, neon: 0xfef08a, accent: 0xa855f7 },
      ilm: { hull: 0xf59e0b, neon: 0xffffff, accent: 0x38bdf8 },
      taqwa: { hull: 0xd97706, neon: 0xfef08a, accent: 0x34d399 },
      isar: { hull: 0xf59e0b, neon: 0xffffff, accent: 0xf43f5e },
    },
  };
  const tierKey = level >= 3 ? 3 : level === 2 ? 2 : 1;
  const pal = tierPalettes[tierKey][type];

  const padGeo = new THREE.CylinderGeometry(0.35, 0.395, 0.045, 8);
  const pad = new THREE.Mesh(padGeo, jewelMat(0x047857, pal.neon, 0.25));
  pad.position.y = 0.022;
  pad.add(goldenEdge(padGeo, 0xfde047, 0.85));
  root.add(pad);

  const groundAura = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.84),
    new THREE.MeshBasicMaterial({
      color: pal.neon,
      map: getRadialGlowTex() || undefined,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  groundAura.rotation.x = -Math.PI / 2;
  groundAura.position.y = 0.008;
  groundAura.name = "groundAura";
  root.add(groundAura);

  const rig = new THREE.Group();
  rig.name = "neonRig";

  if (type === "torch") {
    const baseLeaves = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.33, 0.1, 8),
      jewelMat(0x10b981, 0x34d399, 0.3)
    );
    baseLeaves.position.y = 0.08;
    rig.add(baseLeaves);

    const towerGeo = new THREE.CylinderGeometry(0.17, 0.24, 0.56, 8);
    const tower = new THREE.Mesh(towerGeo, jewelMat(pal.hull, pal.neon, 0.32));
    tower.position.y = 0.38;
    tower.add(goldenEdge(towerGeo, 0xfef08a));
    rig.add(tower);

    const domeGeo = new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const dome = new THREE.Mesh(domeGeo, jewelMat(0x0ea5e9, 0x38bdf8, 0.35));
    dome.position.y = 0.66;
    dome.add(goldenEdge(domeGeo, 0xfde047));
    rig.add(dome);

    const face = createExpressiveFace({
      irisColor: 0x0284c7,
      eyeScale: 0.95,
      spacing: 0.072,
      browStyle: "heroic",
      browColor: 0xfef08a,
    });
    face.rotation.y = Math.PI;
    face.position.set(-0.155, 0.56, 0);
    rig.add(face);

    // لوله پرتابگر خورشیدی با حلقه شتاب‌دهنده درخشان
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(-0.14, 0.36, 0);
    barrelGroup.name = "cannonBarrel";
    const barrelGeo = new THREE.CylinderGeometry(0.065, 0.09, 0.38, 12);
    const barrel = new THREE.Mesh(barrelGeo, jewelMat(0xd97706, 0xfbbf24, 0.45));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.x = -0.15;
    barrel.add(goldenEdge(barrelGeo, 0xfef08a));
    barrelGroup.add(barrel);

    const muzzleRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.016, 8, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    muzzleRing.rotation.y = Math.PI / 2;
    muzzleRing.position.x = -0.33;
    barrelGroup.add(muzzleRing);

    rig.add(barrelGroup);

    const flameGroup = new THREE.Group();
    flameGroup.position.y = 0.85;
    flameGroup.name = "torchFlame";
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.105, 0.28, 10),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    outerFlame.position.y = 0.12;
    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.058, 0.19, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    innerFlame.position.y = 0.09;
    flameGroup.add(outerFlame, innerFlame);
    rig.add(flameGroup);
  } else if (type === "salawat") {
    // 1. گلدان فیروزه‌ای تراش‌خورده ایرانی با نوارهای طلایی
    const potPoints = [
      new THREE.Vector2(0.01, 0.045),
      new THREE.Vector2(0.145, 0.045),
      new THREE.Vector2(0.138, 0.068),
      new THREE.Vector2(0.215, 0.125),
      new THREE.Vector2(0.242, 0.185),
      new THREE.Vector2(0.21, 0.232),
      new THREE.Vector2(0.238, 0.258),
      new THREE.Vector2(0.205, 0.268),
      new THREE.Vector2(0.182, 0.245),
      new THREE.Vector2(0.01, 0.245),
    ];
    const potGeo = new THREE.LatheGeometry(potPoints, 20);
    const potColor = tierKey === 3 ? 0x0f766e : tierKey === 2 ? 0x0e7490 : 0x0891b2;
    const potEmissive = tierKey === 3 ? 0xd97706 : tierKey === 2 ? 0x0d9488 : 0x06b6d4;
    const potMat = new THREE.MeshStandardMaterial({
      color: potColor,
      emissive: potEmissive,
      emissiveIntensity: 0.22,
      roughness: 0.26,
      metalness: 0.22,
    });
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.castShadow = true;
    pot.receiveShadow = true;
    rig.add(pot);

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.72,
    });
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.016, 10, 24), goldTrimMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.258;
    rig.add(rimRing);

    const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.011, 8, 24), goldTrimMat);
    waistBand.rotation.x = Math.PI / 2;
    waistBand.position.y = 0.178;
    rig.add(waistBand);

    if (tierKey >= 2) {
      const lowerBand = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.009, 8, 24), goldTrimMat);
      lowerBand.rotation.x = Math.PI / 2;
      lowerBand.position.y = 0.125;
      rig.add(lowerBand);
    }

    // خاک و خزه سبز نرم داخل گلدان
    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(0.188, 14, 10),
      new THREE.MeshStandardMaterial({
        color: 0x166534,
        emissive: 0x14532d,
        emissiveIntensity: 0.15,
        roughness: 0.92,
      })
    );
    moss.scale.set(1, 0.3, 1);
    moss.position.y = 0.245;
    rig.add(moss);

    // 2. ساقه منحنی و ۳ برگ شاداب برجسته
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.23, 0),
      new THREE.Vector3(0.018, 0.33, 0.012),
      new THREE.Vector3(-0.012, 0.425, 0.004),
      new THREE.Vector3(0, 0.505, 0),
    ]);
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      emissive: 0x16a34a,
      emissiveIntensity: 0.18,
      roughness: 0.55,
    });
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.029, 8, false), stemMat);
    stem.castShadow = true;
    rig.add(stem);

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.068, 0.045, 0.088, 0.14, 0, 0.245);
    leafShape.bezierCurveTo(-0.088, 0.14, -0.068, 0.045, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.006,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.2,
      roughness: 0.42,
    });
    const leafSpecs = [
      { angle: 0.35, y: 0.285, tilt: 1.08, sc: 1.0 },
      { angle: 2.55, y: 0.3, tilt: 1.04, sc: 0.96 },
      { angle: 4.55, y: 0.325, tilt: 0.98, sc: 0.82 },
    ];
    for (const ls of leafSpecs) {
      const lPivot = new THREE.Group();
      lPivot.position.y = ls.y;
      lPivot.rotation.y = ls.angle;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.setScalar(ls.sc);
      leaf.position.set(0, 0, 0.025);
      leaf.rotation.x = ls.tilt;
      lPivot.add(leaf);
      rig.add(lPivot);
    }

    // 3. شکوفه نیلوفر چندلایه صلوات (حفظ نام lotusFlower و coreCrystal برای انیمیشن)
    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 0.505;
    lotusGroup.name = "lotusFlower";

    const calyx = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.042, 0.075, 10),
      stemMat
    );
    calyx.position.y = -0.025;
    lotusGroup.add(calyx);

    const makePetalGeo = (len: number, halfW: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.bezierCurveTo(halfW * 0.95, len * 0.2, halfW * 1.12, len * 0.68, 0, len);
      sh.bezierCurveTo(-halfW * 1.12, len * 0.68, -halfW * 0.95, len * 0.2, 0, 0);
      return new THREE.ExtrudeGeometry(sh, {
        depth: 0.015,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.007,
        bevelThickness: 0.006,
      });
    };

    const outerPetalGeo = makePetalGeo(0.285, 0.094);
    const midPetalGeo = makePetalGeo(0.235, 0.078);
    const innerPetalGeo = makePetalGeo(0.17, 0.056);

    const outerColor = tierKey === 3 ? 0xfb923c : tierKey === 2 ? 0xfbbf24 : 0xfffbeb;
    const outerEmissive = tierKey === 3 ? 0xf59e0b : tierKey === 2 ? 0xf59e0b : 0xfde68a;
    const midColor = tierKey === 3 ? 0xfde047 : tierKey === 2 ? 0xfef08a : 0xfbbf24;
    const innerColor = tierKey === 3 ? 0xffffff : tierKey === 2 ? 0xfffbeb : 0xfef08a;

    const outerPetalMat = new THREE.MeshStandardMaterial({
      color: outerColor,
      emissive: outerEmissive,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.06,
    });
    const midPetalMat = new THREE.MeshStandardMaterial({
      color: midColor,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.36,
      roughness: 0.3,
      metalness: 0.08,
    });
    const innerPetalMat = new THREE.MeshStandardMaterial({
      color: innerColor,
      emissive: 0xfef08a,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.05,
    });

    for (let i = 0; i < 8; i++) {
      const pPivot = new THREE.Group();
      pPivot.rotation.y = (i * Math.PI * 2) / 8;
      const petal = new THREE.Mesh(outerPetalGeo, outerPetalMat);
      petal.position.set(0, -0.01, 0.062);
      petal.rotation.x = 1.06;
      pPivot.add(petal);
      lotusGroup.add(pPivot);
    }
    for (let i = 0; i < 8; i++) {
      const pPivot = new THREE.Group();
      pPivot.rotation.y = (i * Math.PI * 2) / 8 + Math.PI / 8;
      const petal = new THREE.Mesh(midPetalGeo, midPetalMat);
      petal.position.set(0, 0.018, 0.052);
      petal.rotation.x = 0.65;
      pPivot.add(petal);
      lotusGroup.add(pPivot);
    }
    for (let i = 0; i < 6; i++) {
      const pPivot = new THREE.Group();
      pPivot.rotation.y = (i * Math.PI * 2) / 6 + Math.PI / 6;
      const petal = new THREE.Mesh(innerPetalGeo, innerPetalMat);
      petal.position.set(0, 0.036, 0.04);
      petal.rotation.x = 0.28;
      pPivot.add(petal);
      lotusGroup.add(pPivot);
    }

    // پرچم طلایی لطیف و نگین زمردی نورانی در مرکز شکوفه
    const centerCushion = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 14, 10),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    centerCushion.scale.set(1, 0.56, 1);
    centerCushion.position.y = 0.048;
    lotusGroup.add(centerCushion);

    const emeraldGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.076, 1),
      new THREE.MeshStandardMaterial({
        color: tierKey === 3 ? 0xfef08a : 0x34d399,
        emissive: tierKey === 3 ? 0xfbbf24 : 0x10b981,
        emissiveIntensity: 0.78,
        roughness: 0.14,
        metalness: 0.18,
      })
    );
    emeraldGem.position.y = 0.115;
    emeraldGem.name = "coreCrystal";
    lotusGroup.add(emeraldGem);

    const salGlowTex = getRadialGlowTex();
    if (salGlowTex) {
      const heartGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: salGlowTex,
          color: tierKey === 3 ? 0xfef08a : 0x6ee7b7,
          transparent: true,
          opacity: tierKey === 3 ? 0.68 : 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      heartGlow.position.y = 0.105;
      const gScale = tierKey === 3 ? 0.72 : tierKey === 2 ? 0.62 : 0.54;
      heartGlow.scale.set(gScale, gScale, 1);
      lotusGroup.add(heartGlow);
    }

    // دانه‌های نور طلایی معلق دور شکوفه
    const moteGeo = new THREE.SphereGeometry(0.022, 6, 6);
    const moteMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const moteCount = tierKey >= 3 ? 6 : 4;
    for (let i = 0; i < moteCount; i++) {
      const ang = (i * Math.PI * 2) / moteCount;
      const mote = new THREE.Mesh(moteGeo, moteMat);
      mote.position.set(
        Math.cos(ang) * 0.25,
        0.16 + (i % 2) * 0.055,
        Math.sin(ang) * 0.25
      );
      lotusGroup.add(mote);
    }

    rig.add(lotusGroup);
  } else if (type === "shield") {
    const shieldGeo = new THREE.BoxGeometry(0.18, 0.74, 0.64);
    const shieldBody = new THREE.Mesh(shieldGeo, jewelMat(pal.hull, pal.neon, 0.34));
    shieldBody.position.y = 0.42;
    shieldBody.add(goldenEdge(shieldGeo, 0xfde047, 0.95));
    rig.add(shieldBody);

    const crownGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.14, 6);
    const crown = new THREE.Mesh(crownGeo, jewelMat(0xf59e0b, 0xfbbf24, 0.4));
    crown.position.y = 0.85;
    crown.add(goldenEdge(crownGeo, 0xfef08a));
    rig.add(crown);

    const face = createExpressiveFace({
      irisColor: 0x0369a1,
      eyeScale: 1.0,
      spacing: 0.11,
      browStyle: "heroic",
      browColor: 0xfacc15,
    });
    face.rotation.y = Math.PI;
    face.position.set(-0.095, 0.56, 0);
    rig.add(face);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    diamond.position.set(-0.11, 0.34, 0);
    diamond.name = "coreCrystal";
    rig.add(diamond);
  } else if (type === "lightning") {
    const bodyGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.54, 6);
    const body = new THREE.Mesh(bodyGeo, jewelMat(pal.hull, pal.neon, 0.36));
    body.position.y = 0.31;
    body.add(goldenEdge(bodyGeo, pal.accent));
    rig.add(body);

    for (const zOff of [-0.14, 0.14]) {
      const hornGeo = new THREE.ConeGeometry(0.065, 0.36, 6);
      const horn = new THREE.Mesh(hornGeo, jewelMat(0x9333ea, 0xc084fc, 0.45));
      horn.position.set(0, 0.72, zOff);
      horn.rotation.x = zOff > 0 ? 0.18 : -0.18;
      horn.add(goldenEdge(hornGeo, 0xf0abfc));
      rig.add(horn);
    }

    const face = createExpressiveFace({
      irisColor: 0x9333ea,
      eyeScale: 0.95,
      spacing: 0.075,
      browStyle: "heroic",
      browColor: 0xf0abfc,
    });
    face.rotation.y = Math.PI;
    face.position.set(-0.16, 0.4, 0);
    rig.add(face);

    const plasmaOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 1),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    plasmaOrb.position.y = 0.84;
    plasmaOrb.name = "coreCrystal";
    rig.add(plasmaOrb);
  } else if (type === "ilm") {
    const archGeo = new THREE.TorusGeometry(0.3, 0.065, 8, 20, Math.PI);
    const arch = new THREE.Mesh(archGeo, jewelMat(pal.hull, pal.neon, 0.38));
    arch.position.y = 0.38;
    arch.rotation.y = Math.PI / 2;
    arch.add(goldenEdge(archGeo, 0xfde047));
    rig.add(arch);

    for (const zCol of [-0.3, 0.3]) {
      const colGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.38, 8);
      const col = new THREE.Mesh(colGeo, jewelMat(pal.hull, pal.neon, 0.35));
      col.position.set(0, 0.21, zCol);
      col.add(goldenEdge(colGeo, 0xfde047));
      rig.add(col);
    }

    const face = createExpressiveFace({
      irisColor: 0x0e7490,
      eyeScale: 0.88,
      spacing: 0.075,
      browStyle: "wise",
      browColor: 0xfde047,
    });
    face.rotation.y = Math.PI;
    face.position.set(-0.07, 0.64, 0);
    rig.add(face);

    const bookGroup = new THREE.Group();
    bookGroup.position.set(-0.04, 0.32, 0);
    bookGroup.rotation.z = 0.35;
    bookGroup.name = "openBook";
    const leftPage = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.02, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    leftPage.position.z = -0.07;
    leftPage.rotation.x = 0.25;
    leftPage.name = "leftPage";
    const rightPage = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.02, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    rightPage.position.z = 0.07;
    rightPage.rotation.x = -0.25;
    rightPage.name = "rightPage";
    bookGroup.add(leftPage, rightPage);
    rig.add(bookGroup);

    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 0.84;
    orbitGroup.name = "spinRing";
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.055, 0),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      orb.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
      orbitGroup.add(orb);
    }
    rig.add(orbitGroup);
  } else if (type === "taqwa") {
    const specs: Array<[number, number, number, number]> = [
      [0, 0, 0.13, 0.86],
      [-0.06, -0.17, 0.09, 0.58],
      [-0.06, 0.17, 0.09, 0.62],
      [0.08, -0.13, 0.08, 0.5],
      [0.08, 0.13, 0.08, 0.52],
    ];
    for (const [cx, cz, cr, ch] of specs) {
      const cGeo = new THREE.ConeGeometry(cr, ch, 6);
      const prism = new THREE.Mesh(cGeo, jewelMat(pal.hull, pal.neon, 0.4, 0.94));
      prism.position.set(cx, ch * 0.5 + 0.03, cz);
      prism.add(goldenEdge(cGeo, 0x6ee7b7));
      rig.add(prism);
    }

    const face = createExpressiveFace({
      irisColor: 0x059669,
      eyeScale: 0.9,
      spacing: 0.065,
      browStyle: "wise",
      browColor: 0x6ee7b7,
    });
    face.rotation.y = Math.PI;
    face.position.set(-0.11, 0.42, 0);
    rig.add(face);
  } else {
    const bombGeo = new THREE.IcosahedronGeometry(0.28, 1);
    const bomb = new THREE.Mesh(bombGeo, jewelMat(0xea580c, 0xf97316, 0.45));
    bomb.position.y = 0.36;
    bomb.add(goldenEdge(bombGeo, 0xfde047));
    bomb.name = "coreCrystal";
    rig.add(bomb);

    const face = createExpressiveFace({
      irisColor: 0xd97706,
      eyeScale: 0.96,
      spacing: 0.085,
      browStyle: "heroic",
      browColor: 0xfef08a,
    });
    face.rotation.y = Math.PI;
    face.position.set(-0.25, 0.38, 0);
    rig.add(face);

    const fuse = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.025, 0.18, 6),
      jewelMat(0x92400e, 0xf59e0b, 0.4)
    );
    fuse.position.set(0.04, 0.68, 0);
    fuse.rotation.z = -0.35;
    rig.add(fuse);

    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    spark.position.set(0.08, 0.78, 0);
    spark.name = "fuseSpark";
    rig.add(spark);
  }

  root.add(rig);

  if (level > 1) {
    const isMaster = level >= 3;
    const crownColor = isMaster ? 0xfbbf24 : 0x38bdf8;
    const gemColor = isMaster ? 0xf43f5e : 0xfef08a;

    // 1. حلقه نورانی پایه (تک‌حلقه فیروزه‌ای-طلایی در سطح ۲ و دوحلقه سلطنتی در سطح ۳)
    const lvlRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, isMaster ? 0.018 : 0.014, 8, 24),
      new THREE.MeshBasicMaterial({ color: isMaster ? 0xfde047 : 0x38bdf8 })
    );
    lvlRing.rotation.x = Math.PI / 2;
    lvlRing.position.y = 0.032;
    root.add(lvlRing);

    if (isMaster) {
      const outerRoyalRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.418, 0.011, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      outerRoyalRing.rotation.x = Math.PI / 2;
      outerRoyalRing.position.y = 0.026;
      root.add(outerRoyalRing);
    }

    (groundAura.material as THREE.MeshBasicMaterial).opacity = isMaster ? 0.65 : 0.48;
    groundAura.scale.setScalar(1.0);

    // 2. تاج قهرمانی و نقاب/عینک نوری روی چهره کاراکتر
    const crownGroup = new THREE.Group();
    const headCrownY = type === "torch" ? 0.77 : type === "salawat" ? 0.56 : 0.68;
    crownGroup.position.set(-0.04, headCrownY, 0);

    const diadem = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.02, 8, 18),
      jewelMat(crownColor, gemColor, isMaster ? 0.55 : 0.38)
    );
    diadem.rotation.x = Math.PI / 2;
    crownGroup.add(diadem);

    const spikeCount = isMaster ? 3 : 1;
    for (let sp = 0; sp < spikeCount; sp++) {
      const angle = spikeCount === 1 ? 0 : (sp - 1) * 0.55;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(isMaster ? 0.036 : 0.032, isMaster ? 0.13 : 0.095, 6),
        jewelMat(0xfef08a, crownColor, 0.5)
      );
      spike.position.set(-Math.cos(angle) * 0.11, isMaster ? 0.065 : 0.05, Math.sin(angle) * 0.11);
      crownGroup.add(spike);
    }

    const foreheadGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(isMaster ? 0.038 : 0.028, 0),
      new THREE.MeshBasicMaterial({ color: gemColor })
    );
    foreheadGem.position.set(-0.145, 0.025, 0);
    crownGroup.add(foreheadGem);
    rig.add(crownGroup);

    // نقاب نوری قهرمانی جلوی صورت
    const visorGroup = new THREE.Group();
    const visorY = type === "torch" ? 0.56 : type === "salawat" ? 0.36 : 0.48;
    visorGroup.position.set(-0.175, visorY, 0);

    const visorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, isMaster ? 0.055 : 0.042, 0.22),
      new THREE.MeshBasicMaterial({
        color: isMaster ? 0xfef08a : 0x38bdf8,
        transparent: true,
        opacity: 0.85,
      })
    );
    visorGroup.add(visorGlass);

    for (const side of [-1, 1]) {
      const cheekWing = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.04, 0.025),
        jewelMat(crownColor, gemColor, 0.45)
      );
      cheekWing.position.set(0.03, -0.02, side * 0.125);
      cheekWing.rotation.y = side * 0.35;
      visorGroup.add(cheekWing);
    }
    rig.add(visorGroup);

    // 3. باله‌ها و زره شانه‌ای در طرفین نیرو
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, isMaster ? 0.26 : 0.19, 5),
        jewelMat(crownColor, gemColor, isMaster ? 0.5 : 0.35)
      );
      pauldron.position.set(0.02, 0.44, side * 0.24);
      pauldron.rotation.x = side * 0.52;
      rig.add(pauldron);
    }

    // 4. کریستال‌های نورانی چرخان در سطح ۳
    if (isMaster) {
      const orbitGroup = new THREE.Group();
      orbitGroup.name = "spinRing";
      orbitGroup.position.y = 0.62;
      for (const side of [-1, 1]) {
        const sat = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.055, 0),
          new THREE.MeshBasicMaterial({ color: side < 0 ? 0xfef08a : 0x38bdf8 })
        );
        sat.position.set(0, 0, side * 0.31);
        orbitGroup.add(sat);
      }
      rig.add(orbitGroup);
    }
  }

  return root;
}

export function updateDefenderAnim3D(
  mesh: THREE.Group,
  type: Defender3DType,
  recoil: number,
  time: number,
  phaseSeed = 0,
  dt = 0.016
) {
  let refs = mesh.userData._animRefs as {
    rig: THREE.Object3D | undefined;
    cannon: THREE.Object3D | undefined;
    flame: THREE.Object3D | undefined;
    lotus: THREE.Object3D | undefined;
    lp: THREE.Object3D | undefined;
    rp: THREE.Object3D | undefined;
    fuseSpark: THREE.Object3D | undefined;
    core: THREE.Object3D | undefined;
    spinRing: THREE.Object3D | undefined;
  } | undefined;
  if (!refs) {
    const rigObj = mesh.getObjectByName("neonRig");
    const openBookObj = rigObj?.getObjectByName("openBook");
    refs = {
      rig: rigObj,
      cannon: rigObj?.getObjectByName("cannonBarrel"),
      flame: rigObj?.getObjectByName("torchFlame"),
      lotus: rigObj?.getObjectByName("lotusFlower"),
      lp: openBookObj?.getObjectByName("leftPage"),
      rp: openBookObj?.getObjectByName("rightPage"),
      fuseSpark: rigObj?.getObjectByName("fuseSpark"),
      core: rigObj?.getObjectByName("coreCrystal"),
      spinRing: rigObj?.getObjectByName("spinRing"),
    };
    mesh.userData._animRefs = refs;
  }
  const rig = refs.rig;
  if (!rig) return;

  if (recoil > 0) {
    const kick = Math.sin(recoil * Math.PI);
    rig.position.x = kick * 0.12;
    rig.scale.set(1 + kick * 0.16, 1 - kick * 0.12, 1 + kick * 0.16);
  } else {
    rig.position.x = 0;
    const pulse =
      type === "isar"
        ? Math.sin(time * 7.5 + phaseSeed) * 0.055
        : Math.sin(time * 3.2 + phaseSeed) * 0.032;
    rig.scale.set(1 - pulse * 0.4, 1 + pulse, 1 - pulse * 0.4);
  }

  const cannon = refs.cannon;
  if (cannon) {
    cannon.position.x = -0.14 + (recoil > 0 ? Math.sin(recoil * Math.PI) * 0.15 : 0);
  }

  const flame = refs.flame;
  if (flame) {
    const shootBoost = recoil > 0 ? 1 + Math.sin(recoil * Math.PI) * 0.65 : 1;
    flame.scale.set(
      (0.92 + Math.sin(time * 16 + phaseSeed) * 0.14) * shootBoost,
      (0.88 + Math.cos(time * 20 + phaseSeed) * 0.22) * shootBoost,
      (0.92 + Math.sin(time * 16 + phaseSeed) * 0.14) * shootBoost
    );
  }

  const lotus = refs.lotus;
  if (lotus) {
    lotus.rotation.y += dt * 0.8;
    const bloom = 0.94 + Math.sin(time * 2.8 + phaseSeed) * 0.08;
    lotus.scale.set(bloom, 1, bloom);
  }

  if (refs.lp || refs.rp) {
    const lp = refs.lp;
    const rp = refs.rp;
    const flap = Math.sin(time * 4.2 + phaseSeed) * 0.18;
    if (lp) lp.rotation.x = 0.28 + flap;
    if (rp) rp.rotation.x = -0.28 - flap;
  }

  const fuseSpark = refs.fuseSpark;
  if (fuseSpark) {
    fuseSpark.rotation.y += dt * 8;
    fuseSpark.scale.setScalar(0.85 + Math.sin(time * 25) * 0.35);
  }

  const core = refs.core;
  if (core) {
    core.rotation.y += dt * 2.4;
  }
  const spinRing = refs.spinRing;
  if (spinRing) {
    spinRing.rotation.y -= dt * 3.0;
  }
}

interface LegSpec {
  thighLen: number;
  shinLen: number;
  thighRTop: number;
  thighRBot: number;
  shinRTop: number;
  shinRBot: number;
  footLen: number;
  footWidth: number;
  footHeight: number;
  legColor: number;
  emissiveColor: number;
  bootColor: number;
  trimColor: number;
  toeStyle: "curled" | "pointed" | "armored";
}

function buildArticulatedEnemyLeg(legName: string, zOff: number, spec: LegSpec): THREE.Group {
  const hipPivot = new THREE.Group();
  hipPivot.name = legName;
  hipPivot.position.set(0, spec.thighLen + spec.shinLen + spec.footHeight, zOff);

  const limbMat = jewelMat(spec.legColor, spec.emissiveColor, 0.25);
  const bootMat = jewelMat(spec.bootColor, spec.emissiveColor, 0.32);
  const soleMat = jewelMat(0x1e293b, spec.trimColor, 0.2);
  const goldMat = jewelMat(0xd97706, spec.trimColor, 0.45);

  const hipJoint = new THREE.Mesh(
    new THREE.SphereGeometry(spec.thighRTop * 1.04, 10, 10),
    goldMat
  );
  hipPivot.add(hipJoint);

  const thighGeo = new THREE.CylinderGeometry(spec.thighRTop, spec.thighRBot, spec.thighLen, 8);
  const thigh = new THREE.Mesh(thighGeo, limbMat);
  thigh.position.y = -spec.thighLen * 0.5;
  thigh.add(goldenEdge(thighGeo, spec.trimColor, 0.55));
  hipPivot.add(thigh);

  const kneePivot = new THREE.Group();
  kneePivot.name = `${legName}Knee`;
  kneePivot.position.set(0, -spec.thighLen, 0);

  const kneeJoint = new THREE.Mesh(
    new THREE.SphereGeometry(spec.thighRBot * 1.12, 10, 10),
    goldMat
  );
  kneePivot.add(kneeJoint);

  const shinGeo = new THREE.CylinderGeometry(spec.shinRTop, spec.shinRBot, spec.shinLen, 8);
  const shin = new THREE.Mesh(shinGeo, limbMat);
  shin.position.y = -spec.shinLen * 0.5;
  shin.add(goldenEdge(shinGeo, spec.trimColor, 0.65));
  kneePivot.add(shin);

  const anklePivot = new THREE.Group();
  anklePivot.name = `${legName}Ankle`;
  anklePivot.position.set(0, -spec.shinLen, 0);

  const cuffGeo = new THREE.CylinderGeometry(spec.shinRBot * 1.24, spec.shinRBot * 1.28, spec.footHeight * 0.45, 8);
  const cuff = new THREE.Mesh(cuffGeo, goldMat);
  cuff.position.y = -spec.footHeight * 0.22;
  anklePivot.add(cuff);

  const upperGeo = new THREE.BoxGeometry(spec.footLen * 0.68, spec.footHeight * 0.65, spec.footWidth);
  const upper = new THREE.Mesh(upperGeo, bootMat);
  upper.position.set(spec.footLen * 0.14, -spec.footHeight * 0.56, 0);
  upper.add(goldenEdge(upperGeo, spec.trimColor, 0.8));
  anklePivot.add(upper);

  const soleGeo = new THREE.BoxGeometry(spec.footLen * 0.96, spec.footHeight * 0.24, spec.footWidth * 1.08);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(spec.footLen * 0.24, -spec.footHeight * 0.88, 0);
  sole.add(goldenEdge(soleGeo, spec.trimColor, 0.7));
  anklePivot.add(sole);

  if (spec.toeStyle === "curled") {
    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(spec.footWidth * 0.46, 10, 8),
      bootMat
    );
    toeCap.scale.set(1.25, 0.72, 1.0);
    toeCap.position.set(spec.footLen * 0.52, -spec.footHeight * 0.62, 0);
    const curlTip = new THREE.Mesh(
      new THREE.ConeGeometry(spec.footWidth * 0.24, spec.footHeight * 0.75, 8),
      goldMat
    );
    curlTip.position.set(spec.footLen * 0.66, -spec.footHeight * 0.36, 0);
    curlTip.rotation.z = -0.55;
    anklePivot.add(toeCap, curlTip);
  } else if (spec.toeStyle === "pointed") {
    const toeGeo = new THREE.ConeGeometry(spec.footWidth * 0.5, spec.footLen * 0.46, 6);
    const toe = new THREE.Mesh(toeGeo, bootMat);
    toe.rotation.z = -Math.PI / 2;
    toe.scale.set(0.68, 1.0, 1.0);
    toe.position.set(spec.footLen * 0.58, -spec.footHeight * 0.62, 0);
    toe.add(goldenEdge(toeGeo, spec.trimColor, 0.85));
    anklePivot.add(toe);
  } else {
    const guardGeo = new THREE.BoxGeometry(spec.footLen * 0.36, spec.footHeight * 0.55, spec.footWidth * 1.06);
    const guard = new THREE.Mesh(guardGeo, goldMat);
    guard.position.set(spec.footLen * 0.54, -spec.footHeight * 0.62, 0);
    guard.add(goldenEdge(guardGeo, spec.trimColor, 0.9));
    anklePivot.add(guard);
  }

  kneePivot.add(anklePivot);
  hipPivot.add(kneePivot);
  return hipPivot;
}

const ENEMY_LEG_SPECS: Record<Enemy3DType, { zSpacing: number; maxSwing: number; spec: LegSpec }> = {
  ghofl: {
    zSpacing: 0.135,
    maxSwing: 0.48,
    spec: {
      thighLen: 0.11,
      shinLen: 0.11,
      thighRTop: 0.072,
      thighRBot: 0.058,
      shinRTop: 0.056,
      shinRBot: 0.048,
      footLen: 0.22,
      footWidth: 0.11,
      footHeight: 0.075,
      legColor: 0x7e22ce,
      emissiveColor: 0xa855f7,
      bootColor: 0x581c87,
      trimColor: 0xfde047,
      toeStyle: "curled",
    },
  },
  tardid: {
    zSpacing: 0.105,
    maxSwing: 0.36,
    spec: {
      thighLen: 0.14,
      shinLen: 0.14,
      thighRTop: 0.048,
      thighRBot: 0.038,
      shinRTop: 0.036,
      shinRBot: 0.03,
      footLen: 0.22,
      footWidth: 0.085,
      footHeight: 0.065,
      legColor: 0x4338ca,
      emissiveColor: 0x6366f1,
      bootColor: 0x312e81,
      trimColor: 0x38bdf8,
      toeStyle: "pointed",
    },
  },
  naomidi: {
    zSpacing: 0.175,
    maxSwing: 0.44,
    spec: {
      thighLen: 0.15,
      shinLen: 0.15,
      thighRTop: 0.095,
      thighRBot: 0.078,
      shinRTop: 0.076,
      shinRBot: 0.068,
      footLen: 0.28,
      footWidth: 0.145,
      footHeight: 0.095,
      legColor: 0x475569,
      emissiveColor: 0xf97316,
      bootColor: 0x334155,
      trimColor: 0xfdba74,
      toeStyle: "armored",
    },
  },
  boss: {
    zSpacing: 0.145,
    maxSwing: 0.52,
    spec: {
      thighLen: 0.17,
      shinLen: 0.17,
      thighRTop: 0.075,
      thighRBot: 0.058,
      shinRTop: 0.056,
      shinRBot: 0.046,
      footLen: 0.27,
      footWidth: 0.115,
      footHeight: 0.085,
      legColor: 0xbe123c,
      emissiveColor: 0xf43f5e,
      bootColor: 0x881337,
      trimColor: 0xfacc15,
      toeStyle: "pointed",
    },
  },
};

export function buildEnemy3DMesh(kind: Enemy3DType): THREE.Group {
  const root = new THREE.Group();
  const isHeavy = kind === "boss" || kind === "naomidi";

  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(isHeavy ? 0.32 : 0.24, isHeavy ? 0.4 : 0.31, 20),
    new THREE.MeshBasicMaterial({
      color:
        kind === "boss"
          ? 0xf43f5e
          : kind === "naomidi"
          ? 0xf97316
          : kind === "tardid"
          ? 0x38bdf8
          : 0xc084fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    })
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.012;
  hoverRing.name = "hoverRing";
  root.add(hoverRing);

  const legCfg = ENEMY_LEG_SPECS[kind];
  const hipBaseY = legCfg.spec.thighLen + legCfg.spec.shinLen + legCfg.spec.footHeight;
  root.userData.hipBaseY = hipBaseY;

  const leftLeg = buildArticulatedEnemyLeg("leftLeg", legCfg.zSpacing, legCfg.spec);
  const rightLeg = buildArticulatedEnemyLeg("rightLeg", -legCfg.zSpacing, legCfg.spec);
  root.add(leftLeg, rightLeg);

  const body = new THREE.Group();
  body.name = "body";
  body.position.y = hipBaseY - 0.03;

  if (kind === "ghofl") {
    // دیو غفلت: پیکره تنومند با پوست ارغوانی-خاکستری، جلیقه چرمی، گوش‌های تیز و کلاه خواب پارچه‌ای
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x7c5dfa,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.14,
      roughness: 0.62,
      metalness: 0.06,
    });
    const vestMat = new THREE.MeshStandardMaterial({
      color: 0x581c87,
      roughness: 0.78,
      metalness: 0.08,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.72,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.7,
    });

    // شکم و تنه عضلانی-تپل طبیعی (بدون خطوط توری)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
    torso.scale.set(0.96, 1.05, 1.06);
    torso.position.y = 0.25;
    torso.name = "enemyCoreMesh";
    body.add(torso);

    // جلیقه چرمی و کمربند با سگک برنجی
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.28, 16), vestMat);
    vest.position.y = 0.26;
    body.add(vest);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.055, 16), leatherMat);
    belt.position.y = 0.14;
    body.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.09), brassMat);
    buckle.position.set(0.27, 0.14, 0);
    body.add(buckle);

    // سر مجزا با فک و گوش‌های نوک‌تیز
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
    head.scale.set(1.04, 0.96, 1.02);
    head.position.set(0.03, 0.56, 0);
    body.add(head);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 8), skinMat);
      ear.position.set(0.01, 0.58, side * 0.22);
      ear.rotation.x = side * 1.15;
      ear.rotation.z = -0.25;
      body.add(ear);

      // گونه‌های سرخ و خواب‌آلود
      const cheek = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 })
      );
      cheek.position.set(0.19, 0.52, side * 0.105);
      body.add(cheek);
    }

    const face = createExpressiveFace({
      irisColor: 0x6d28d9,
      eyeScale: 1.04,
      spacing: 0.082,
      browStyle: "sleepy",
      browColor: 0x3b0764,
      hasEyelids: true,
      skinColor: 0x7c5dfa,
      mouthStyle: "yawn",
    });
    face.position.set(0.205, 0.57, 0);
    body.add(face);

    // کلاه خواب پارچه‌ای نرم و چین‌دار
    const capGroup = new THREE.Group();
    capGroup.position.set(0.01, 0.72, 0);
    capGroup.name = "sleepCap";
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.032, 10, 22),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 })
    );
    rim.rotation.x = Math.PI / 2;
    const cone1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.34, 14),
      new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.72 })
    );
    cone1.position.set(-0.06, 0.14, 0);
    cone1.rotation.z = 0.45;
    const pom = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
    );
    pom.position.set(-0.21, 0.25, 0);
    pom.name = "capPom";
    capGroup.add(rim, cone1, pom);
    body.add(capGroup);

    // دست‌های کامل (بازو + ساعد + مشت)
    const backArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.18, 6, 8), skinMat);
    backArm.position.set(0.04, 0.3, -0.27);
    backArm.rotation.z = 0.35;
    body.add(backArm);

    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.08, 0.34, 0.26);
    const armSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), skinMat);
    armSeg.position.set(0.08, -0.06, 0);
    armSeg.rotation.z = -0.85;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
    hand.position.set(0.18, -0.11, 0);
    frontArm.add(armSeg, hand);
    body.add(frontArm);
  } else if (kind === "tardid") {
    // شبح تردید: جادوگر سایه با ردای لایه‌لایه مخملی، یقه ایستاده، صورت مرموز و عصای فانوس‌دار
    const robeMat = new THREE.MeshStandardMaterial({
      color: 0x312e81,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.2,
      roughness: 0.68,
      metalness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });
    const faceSkinMat = new THREE.MeshStandardMaterial({
      color: 0xc4b5fd,
      roughness: 0.58,
    });

    // ردای بلند و خوش‌فرم جادوگر
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.66, 16), robeMat);
    robe.position.y = 0.33;
    robe.name = "enemyCoreMesh";
    body.add(robe);

    // شال و یقه ایستاده دور گردن
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 8, 18), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.57;
    body.add(collar);

    // سر و صورت سایه‌دار جادوگر
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), faceSkinMat);
    head.scale.set(0.98, 1.06, 0.94);
    head.position.set(0.02, 0.68, 0);
    body.add(head);

    const face = createExpressiveFace({
      irisColor: 0x06b6d4,
      eyeScale: 0.96,
      spacing: 0.072,
      browStyle: "sly",
      browColor: 0x1e1b4b,
      skinColor: 0xc4b5fd,
      mouthStyle: "smirk",
    });
    face.position.set(0.165, 0.69, 0);
    body.add(face);

    // کلاه جادوگری با لبه منحنی و نوار طلایی
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.024, 20), robeMat);
    brim.position.set(0.01, 0.81, 0);
    const hatBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.185, 0.045, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 })
    );
    hatBand.position.set(0.01, 0.84, 0);
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.38, 14), robeMat);
    hatCone.position.set(-0.03, 1.01, 0);
    hatCone.rotation.z = 0.22;
    body.add(brim, hatBand, hatCone);

    // عصای چوبی گره‌دار با فانوس کریستالی
    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.1, 0.42, 0.22);
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.026, 0.62, 10),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
    );
    staff.position.set(0.18, -0.04, 0);
    staff.rotation.z = -0.24;
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.078, 1),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      })
    );
    lantern.position.set(0.28, 0.21, 0);
    lantern.name = "lanternOrb";
    frontArm.add(staff, lantern);
    body.add(frontArm);
  } else if (kind === "naomidi") {
    // غول ناامیدی: جنگجوی زره‌پوش سنگین‌وزن با شانه‌بند فولادی، فک قدرتمند، دندان نیش و گرز آهنی
    const armorDarkMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x9a3412,
      emissiveIntensity: 0.16,
      roughness: 0.48,
      metalness: 0.55,
    });
    const ironPlateMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.42,
      metalness: 0.65,
    });
    const bruteSkinMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.65,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.38,
      metalness: 0.72,
    });

    // بالاتنه عضلانی و سینه‌بند زره‌پوش
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.56, 12), armorDarkMat);
    torso.scale.set(0.95, 1.0, 1.24);
    torso.position.y = 0.36;
    torso.name = "enemyCoreMesh";
    body.add(torso);

    // صفحه سینه برنزی
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.42), bronzeMat);
    chestPlate.position.set(0.26, 0.4, 0);
    body.add(chestPlate);

    // شانه‌بندهای چندلایه فولادی
    for (const zSide of [-0.38, 0.38]) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        ironPlateMat
      );
      pauldron.position.set(0.02, 0.56, zSide);
      pauldron.rotation.x = zSide > 0 ? 0.28 : -0.28;
      body.add(pauldron);

      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), bronzeMat);
      spike.position.set(0.02, 0.72, zSide * 1.12);
      spike.rotation.x = zSide > 0 ? 0.35 : -0.35;
      body.add(spike);
    }

    // سر و فک پهن غول با کلاه‌خود شاخ‌دار
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.27, 0.3), bruteSkinMat);
    head.position.set(0.07, 0.77, 0);
    body.add(head);

    const browHelm = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.09, 0.33), ironPlateMat);
    browHelm.position.set(0.07, 0.88, 0);
    body.add(browHelm);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 8), bronzeMat);
      horn.position.set(0.08, 0.96, side * 0.17);
      horn.rotation.x = side * 0.45;
      horn.rotation.z = -0.25;
      body.add(horn);
    }

    const face = createExpressiveFace({
      irisColor: 0xf97316,
      eyeScale: 0.95,
      spacing: 0.086,
      browStyle: "angry",
      browColor: 0x1e293b,
      skinColor: 0x64748b,
      mouthStyle: "snarl",
    });
    face.position.set(0.21, 0.77, 0);
    body.add(face);

    // دست راست و گرز سنگین آهنی
    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.12, 0.48, 0.38);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 8), bruteSkinMat);
    forearm.position.set(0.1, -0.05, 0);
    forearm.rotation.z = -0.95;
    const clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.34, 8), bronzeMat);
    clubShaft.position.set(0.24, -0.08, 0);
    clubShaft.rotation.z = -1.15;
    const clubHead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.28, 8), ironPlateMat);
    clubHead.position.set(0.42, -0.14, 0);
    clubHead.rotation.z = -1.15;
    frontArm.add(forearm, clubShaft, clubHead);
    body.add(frontArm);
  } else {
    // فرمانده تاریکی (Boss): سردار زره‌پوش زرشکی و طلایی با شنل، کلاه‌خود جنگی، تاج و شمشیر پهن
    const crimsonArmorMat = new THREE.MeshStandardMaterial({
      color: 0x9f1239,
      emissive: 0x881337,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.55,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.8,
    });
    const warlordSkinMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.55,
    });

    const armor = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.64, 14), crimsonArmorMat);
    armor.position.y = 0.34;
    armor.name = "enemyCoreMesh";
    body.add(armor);

    // کمربند و حمایل طلایی روی زره
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.12), goldTrimMat);
    sash.position.set(0.26, 0.35, 0);
    sash.rotation.x = 0.45;
    body.add(sash);

    // شنل مواج فرمانده
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.64, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.72 })
    );
    cape.position.set(-0.28, 0.34, 0);
    cape.rotation.z = 0.26;
    cape.name = "royalCape";
    body.add(cape);

    // سر، کلاه‌خود باز و تاج سلطنتی طلایی
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), warlordSkinMat);
    head.position.set(0.02, 0.78, 0);
    body.add(head);

    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35, metalness: 0.7 })
    );
    helm.position.set(0, 0.8, 0);
    body.add(helm);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.175, 0.13, 8), goldTrimMat);
    crown.position.set(0, 0.98, 0);
    body.add(crown);

    const face = createExpressiveFace({
      irisColor: 0xf59e0b,
      eyeScale: 1.0,
      spacing: 0.08,
      browStyle: "angry",
      browColor: 0x1e1b4b,
      skinColor: 0xcbd5e1,
      mouthStyle: "stern",
    });
    face.position.set(0.185, 0.78, 0);
    body.add(face);

    // شمشیر پهن فرمانده با قبضه طلایی
    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.14, 0.46, 0.28);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), goldTrimMat);
    guard.position.set(0.14, 0.0, 0);
    guard.rotation.z = 0.35;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.075, 0.028),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.85,
      })
    );
    blade.position.set(0.42, 0.1, 0);
    blade.rotation.z = 0.35;
    frontArm.add(guard, blade);
    body.add(frontArm);
  }

  root.add(body);
  return root;
}

export function updateEnemyGait3D(
  mesh: THREE.Group,
  kind: Enemy3DType,
  walkPhase: number,
  isAttacking: boolean,
  time: number,
  hitFlash: number,
  dt = 0.016,
  hitColor = 0xfde047
) {
  mesh.position.y = 0.015;
  mesh.rotation.z = hitFlash > 0 ? Math.sin(time * 65) * 0.12 : 0;

  const legCfg = ENEMY_LEG_SPECS[kind];
  const hipBaseY = (mesh.userData.hipBaseY as number) || (legCfg.spec.thighLen + legCfg.spec.shinLen + legCfg.spec.footHeight);

  const leftHip = mesh.getObjectByName("leftLeg");
  const leftKnee = mesh.getObjectByName("leftLegKnee");
  const leftAnkle = mesh.getObjectByName("leftLegAnkle");

  const rightHip = mesh.getObjectByName("rightLeg");
  const rightKnee = mesh.getObjectByName("rightLegKnee");
  const rightAnkle = mesh.getObjectByName("rightLegAnkle");

  const body = mesh.getObjectByName("body");
  const frontArm = mesh.getObjectByName("frontArm");
  const hoverRing = mesh.getObjectByName("hoverRing");
  const coreMesh = mesh.getObjectByName("enemyCoreMesh") as THREE.Mesh | undefined;

  if (hoverRing) {
    hoverRing.rotation.z += dt * 2.0;
  }

  const twoPi = Math.PI * 2;
  const pLeft = ((walkPhase % twoPi) + twoPi) % twoPi;
  const pRight = (pLeft + Math.PI) % twoPi;

  const solveLegKinematics = (
    hip: THREE.Object3D | undefined,
    knee: THREE.Object3D | undefined,
    ankle: THREE.Object3D | undefined,
    phase: number
  ): number => {
    if (!hip || !knee || !ankle) return hipBaseY;

    if (isAttacking) {
      const isLead = hip === leftHip;
      const hipA = isLead ? 0.22 : -0.24;
      const kneeA = isLead ? -0.24 : -0.14;
      hip.rotation.z = THREE.MathUtils.lerp(hip.rotation.z, hipA, 0.22);
      knee.rotation.z = THREE.MathUtils.lerp(knee.rotation.z, kneeA, 0.22);
      ankle.rotation.z = -(hip.rotation.z + knee.rotation.z);
      return hipBaseY - 0.015;
    }

    const alphaMax = legCfg.maxSwing;
    let hipAngle = 0;
    let kneeAngle = 0;
    let ankleAngle = 0;

    if (phase < Math.PI) {
      const t = phase / Math.PI;
      hipAngle = alphaMax * (1 - 2 * t);
      kneeAngle = -0.05 - 0.24 * t * t;
      ankleAngle = -(hipAngle + kneeAngle) * (1 - 0.35 * t * t * t);
    } else {
      const u = (phase - Math.PI) / Math.PI;
      hipAngle = -alphaMax * Math.cos(u * Math.PI);
      const liftArc = Math.sin(u * Math.PI);
      kneeAngle = -0.29 * (1 - u) - 0.92 * liftArc;
      ankleAngle = 0.32 * liftArc - 0.2 * (hipAngle + kneeAngle);
    }

    hip.rotation.z = hipAngle;
    knee.rotation.z = kneeAngle;
    ankle.rotation.z = ankleAngle;

    const verticalReach =
      legCfg.spec.thighLen * Math.cos(hipAngle) +
      legCfg.spec.shinLen * Math.cos(hipAngle + kneeAngle) +
      legCfg.spec.footHeight;

    return phase < Math.PI ? verticalReach : hipBaseY;
  };

  const leftReachY = solveLegKinematics(leftHip, leftKnee, leftAnkle, pLeft);
  const rightReachY = solveLegKinematics(rightHip, rightKnee, rightAnkle, pRight);

  const currentHipY = isAttacking ? hipBaseY - 0.015 : Math.min(leftReachY, rightReachY);
  if (leftHip) leftHip.position.y = currentHipY;
  if (rightHip) rightHip.position.y = currentHipY;

  if (body) {
    body.position.y = currentHipY - 0.03;
    if (isAttacking) {
      const strike = Math.max(0, Math.sin(time * 8.2));
      body.position.x = strike * 0.16;
      body.rotation.z = -strike * 0.2;
      body.rotation.x = 0;
    } else if (kind === "ghofl") {
      body.position.x = 0;
      body.rotation.z = -0.06 + Math.cos(walkPhase * 2) * 0.03;
      body.rotation.x = Math.sin(walkPhase) * 0.09;
      const cap = body.getObjectByName("sleepCap");
      if (cap) cap.rotation.z = Math.sin(walkPhase * 2) * 0.14;
      const blink = Math.sin(time * 2.4) > 0.75 ? 1.15 : 0.65;
      const lLid = body.getObjectByName("leftLid");
      const rLid = body.getObjectByName("rightLid");
      if (lLid) lLid.scale.y = blink;
      if (rLid) rLid.scale.y = blink;
    } else if (kind === "tardid") {
      body.position.x = 0;
      body.rotation.z = -0.09;
      body.rotation.x = Math.sin(walkPhase) * 0.05;
      body.rotation.y = Math.sin(time * 2.6) * 0.14;
    } else {
      body.position.x = 0;
      body.rotation.z = -0.04 + Math.cos(walkPhase * 2) * 0.03;
      body.rotation.x = Math.sin(walkPhase) * 0.055;
      const cape = body.getObjectByName("royalCape");
      if (cape) cape.rotation.z = 0.28 + Math.sin(time * 6) * 0.1;
    }
  }

  if (frontArm) {
    if (isAttacking) {
      frontArm.rotation.z = -Math.abs(Math.sin(time * 8.2)) * 0.95;
    } else {
      frontArm.rotation.z = Math.cos(walkPhase) * 0.32;
    }
  }

  if (coreMesh) {
    const m = coreMesh.material as THREE.MeshStandardMaterial;
    if (m && m.emissive) {
      if (hitFlash > 0) {
        m.emissive.setHex(hitColor);
        m.emissiveIntensity = 1.25;
      } else {
        m.emissive.setHex(
          kind === "boss"
            ? 0xf43f5e
            : kind === "naomidi"
            ? 0xf97316
            : kind === "tardid"
            ? 0x6366f1
            : 0xa855f7
        );
        m.emissiveIntensity = 0.34;
      }
    }
  }

}

export function buildSeveredArm3DMesh(kind: Enemy3DType): THREE.Group {
  const g = new THREE.Group();

  if (kind === "ghofl") {
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x7c5dfa,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.14,
      roughness: 0.62,
    });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), jointMat);
    shoulder.position.set(-0.08, 0.04, 0);
    const armSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.19, 6, 8), skinMat);
    armSeg.rotation.z = -1.1;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skinMat);
    hand.position.set(0.13, -0.05, 0);
    g.add(shoulder, armSeg, hand);
  } else if (kind === "tardid") {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.68 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.15, 6, 8), sleeveMat);
    sleeve.position.set(-0.06, 0.02, 0);
    sleeve.rotation.z = -1.2;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.56, 8), woodMat);
    staff.rotation.z = -1.35;
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 1), lanternMat);
    lantern.position.set(0.25, 0.05, 0);
    g.add(sleeve, staff, lantern);
  } else if (kind === "naomidi") {
    const bruteSkinMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.72 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.65 });
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 8), bruteSkinMat);
    forearm.position.set(-0.1, 0, 0);
    forearm.rotation.z = -1.35;
    const clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.32, 8), bronzeMat);
    clubShaft.position.set(0.06, 0, 0);
    clubShaft.rotation.z = -1.45;
    const clubHead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.26, 8), ironMat);
    clubHead.position.set(0.24, 0, 0);
    clubHead.rotation.z = -1.45;
    g.add(forearm, clubShaft, clubHead);
  } else {
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.8 });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.85,
    });
    const armPart = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.16, 6, 8),
      new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.4 })
    );
    armPart.position.set(-0.14, 0, 0);
    armPart.rotation.z = -1.45;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), goldTrimMat);
    guard.position.set(-0.02, 0, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.075, 0.028), bladeMat);
    blade.position.set(0.26, 0, 0);
    g.add(armPart, guard, blade);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return g;
}

export function buildTawbahArrow3DMesh(): THREE.Group {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.78, 10),
    new THREE.MeshBasicMaterial({ color: 0x0284c7 })
  );
  beam.rotation.z = Math.PI / 2;
  g.add(beam);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.26, 6),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  tip.rotation.z = Math.PI / 2;
  tip.position.x = -0.42;
  g.add(tip);
  return g;
}

export function buildTentCitadel3DMesh(lanesCount: number): THREE.Group {
  const citadel = new THREE.Group();
  citadel.name = "utopiaLivingCitadel";

  // سکوی مرمرین و فیروزه‌ای پلکانی آرمان‌شهر (لبه جلو دقیقاً روی -1.05 می‌ماند تا با تیرهای توبه تداخل نداشته باشد)
  const baseGeo = new THREE.BoxGeometry(2.34, 0.22, lanesCount + 1.18);
  const basePlat = new THREE.Mesh(baseGeo, jewelMat(0xf8fafc, 0xe0f2fe, 0.22));
  basePlat.position.set(0.12, 0.11, 0);
  basePlat.add(goldenEdge(baseGeo, 0xfacc15, 0.92));
  citadel.add(basePlat);

  // پله‌های ورودی مرمرین با لبه طلایی در جلوی دروازه
  for (let st = 0; st < 2; st++) {
    const stGeo = new THREE.BoxGeometry(0.16, 0.08 + st * 0.07, 1.38 - st * 0.16);
    const step = new THREE.Mesh(stGeo, jewelMat(0xfefce8, 0xfde68a, 0.26));
    step.position.set(-1.0 + st * 0.14, 0.04 + st * 0.035, 0);
    step.add(goldenEdge(stGeo, 0xf59e0b, 0.85));
    citadel.add(step);
  }

  // طبقه دوم فیروزه‌ای با حاشیه آب‌نمای درخشان
  const midGeo = new THREE.BoxGeometry(1.72, 0.24, lanesCount + 0.48);
  const midPlat = new THREE.Mesh(midGeo, jewelMat(0x0ea5e9, 0x38bdf8, 0.28));
  midPlat.position.set(0.28, 0.33, 0);
  midPlat.add(goldenEdge(midGeo, 0xfde047, 0.9));
  citadel.add(midPlat);

  // نوار آب‌نمای روشن روی سکو در دو طرف ورودی
  const channelMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
  });
  for (const side of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, lanesCount * 0.32), channelMat);
    ch.position.set(-0.58, 0.24, side * (lanesCount * 0.34));
    citadel.add(ch);
  }

  // باغچه‌های سرسبز معلق + فواره‌های فیروزه‌ای پویا + سروهای زنده در دو طرف دروازه
  const foliageMats = [
    jewelMat(0x059669, 0x34d399, 0.26),
    jewelMat(0x10b981, 0x6ee7b7, 0.24),
  ];
  const flowerColors = [0xf472b6, 0xfbbf24, 0x38bdf8, 0xfb7185, 0xfef08a];

  for (const [gIdx, side] of [-1, 1].entries()) {
    const zGarden = side * (lanesCount * 0.36);

    const gardenGeo = new THREE.BoxGeometry(0.76, 0.14, 0.98);
    const garden = new THREE.Mesh(gardenGeo, jewelMat(0x10b981, 0x34d399, 0.28));
    garden.position.set(-0.18, 0.5, zGarden);
    garden.add(goldenEdge(gardenGeo, 0xfef08a, 0.88));
    citadel.add(garden);

    // حوض هشت‌ضلعی و فواره زنده
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.1, 8),
      jewelMat(0xf8fafc, 0xbae6fd, 0.22)
    );
    basin.position.set(-0.18, 0.61, zGarden);
    citadel.add(basin);

    const basinWaterMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
    });
    const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 8), basinWaterMat);
    basinWater.position.set(-0.18, 0.655, zGarden);
    citadel.add(basinWater);

    const jetGeo = new THREE.CylinderGeometry(0.018, 0.042, 0.32, 6);
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.85,
    });
    const jet = new THREE.Mesh(jetGeo, jetMat);
    jet.position.set(-0.18, 0.8, zGarden);
    jet.name = `citadelJet_${gIdx}`;
    jet.userData = { phase: gIdx * 1.9, baseY: 0.8 };
    citadel.add(jet);

    for (let dp = 0; dp < 4; dp++) {
      const dropMat = new THREE.MeshBasicMaterial({
        color: dp % 2 === 0 ? 0xe0f2fe : 0x7dd3fc,
        transparent: true,
        opacity: 0.9,
      });
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), dropMat);
      drop.name = `citadelDrop_${gIdx}_${dp}`;
      drop.userData = {
        cx: -0.18,
        cz: zGarden,
        baseY: 0.66,
        angle: (dp / 4) * Math.PI * 2 + gIdx * 0.7,
        phase: dp * 0.25 + gIdx * 0.35,
      };
      citadel.add(drop);
    }

    // درخت سرو مینیاتوری زنده کنار باغچه
    const treeGroup = new THREE.Group();
    treeGroup.position.set(-0.42, 0.56, zGarden + side * 0.32);
    treeGroup.name = `citadelTree_${gIdx}`;
    treeGroup.userData = { phase: gIdx * 2.1 };
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.035, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    trunk.position.y = 0.08;
    treeGroup.add(trunk);
    const crown1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 7), foliageMats[0]);
    crown1.position.y = 0.28;
    treeGroup.add(crown1);
    const crown2 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 7), foliageMats[1]);
    crown2.position.y = 0.44;
    treeGroup.add(crown2);
    citadel.add(treeGroup);

    // خوشه‌های گل رنگارنگ اطراف حوضچه
    for (let fl = 0; fl < 4; fl++) {
      const fAngle = fl * 1.55 + gIdx * 0.6;
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 6, 6),
        new THREE.MeshBasicMaterial({ color: flowerColors[(fl + gIdx) % flowerColors.length] })
      );
      flower.position.set(
        -0.18 + Math.cos(fAngle) * 0.3,
        0.59,
        zGarden + Math.sin(fAngle) * 0.34
      );
      citadel.add(flower);
    }
  }

  // طاق دروازه باشکوه ورود به آرمان‌شهر با ستون‌های طلایی و فانوس‌های معلق
  for (const [aIdx, zSide] of [-0.46, 0.46].entries()) {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.0, 0.22),
      jewelMat(0xffffff, 0xfef9c3, 0.22)
    );
    pillar.position.set(-0.48, 0.72, zSide);
    citadel.add(pillar);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.09, 0.26),
      jewelMat(0xf59e0b, 0xfbbf24, 0.3)
    );
    cap.position.set(-0.48, 1.24, zSide);
    citadel.add(cap);

    // فانوس آویزان طلایی با نوسان ملایم
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(-0.66, 1.04, zSide * 1.02);
    lanternGroup.name = `citadelLantern_${aIdx}`;
    lanternGroup.userData = { phase: aIdx * 2.4 };
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    cord.position.y = -0.08;
    lanternGroup.add(cord);
    const bulbMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
    });
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), bulbMat);
    bulb.position.y = -0.2;
    bulb.name = "bulb";
    lanternGroup.add(bulb);
    const glowHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.24 })
    );
    glowHalo.position.y = -0.2;
    lanternGroup.add(glowHalo);
    citadel.add(lanternGroup);
  }

  const archCrownGeo = new THREE.BoxGeometry(0.36, 0.22, 1.22);
  const archCrown = new THREE.Mesh(archCrownGeo, jewelMat(0xf59e0b, 0xfbbf24, 0.34));
  archCrown.position.set(-0.48, 1.32, 0);
  archCrown.add(goldenEdge(archCrownGeo, 0xfef08a, 0.96));
  citadel.add(archCrown);

  // قوس تزئینی فیروزه‌ای بالای سردر
  const archCrest = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.36, 4),
    jewelMat(0x0ea5e9, 0x38bdf8, 0.32)
  );
  archCrest.rotation.y = Math.PI / 4;
  archCrest.scale.set(0.55, 1, 1.2);
  archCrest.position.set(-0.48, 1.56, 0);
  citadel.add(archCrest);

  // درگاه نورانی زنده با هاله تپنده و حلقه چرخان
  const portalMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const portalGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.88), portalMat);
  portalGlow.rotation.y = Math.PI / 2;
  portalGlow.position.set(-0.44, 0.69, 0);
  portalGlow.name = "citadelPortal";
  citadel.add(portalGlow);

  const portalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.82 })
  );
  portalRing.rotation.y = Math.PI / 2;
  portalRing.position.set(-0.47, 0.72, 0);
  portalRing.name = "citadelPortalRing";
  citadel.add(portalRing);

  // برج‌های بلورین اطراف و برج مرکزی با پنجره‌های روشن
  const towerSpecs: Array<[number, number, number, number, number]> = [
    [0.32, 0, 0.44, 1.38, 0xffffff],
    [0.14, -1.16, 0.25, 1.46, 0xe0f2fe],
    [0.14, 1.16, 0.25, 1.46, 0xe0f2fe],
    [0.64, -0.66, 0.24, 1.72, 0xfef3c7],
    [0.64, 0.66, 0.24, 1.72, 0xfef3c7],
  ];

  let winIdx = 0;
  for (const [idx, [tx, tz, tr, th, col]] of towerSpecs.entries()) {
    const tGeo = new THREE.CylinderGeometry(tr * 0.78, tr, th, 8);
    const tower = new THREE.Mesh(tGeo, jewelMat(col, 0xbae6fd, 0.26));
    tower.position.set(tx, 0.42 + th * 0.5, tz);
    tower.add(goldenEdge(tGeo, 0xfacc15, 0.88));
    citadel.add(tower);

    // پنجره‌های نورانی گرم روی نمای روبه‌رو و کناری برج‌ها (حس زندگی داخل شهر)
    const winRows = idx === 0 ? [0.42, 0.82, 1.18] : [0.48, 0.96];
    const winAngles = idx === 0 ? [Math.PI, Math.PI * 0.75, -Math.PI * 0.75, Math.PI * 0.5] : [Math.PI, Math.PI * 0.65];
    for (const wy of winRows) {
      for (const ang of winAngles) {
        const wMat = new THREE.MeshBasicMaterial({
          color: winIdx % 3 === 0 ? 0xfef08a : 0xfbbf24,
          transparent: true,
          opacity: 0.92,
        });
        const winMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(idx === 0 ? 0.1 : 0.075, idx === 0 ? 0.18 : 0.14),
          wMat
        );
        const radAtY = tr * (1 - 0.22 * (wy / th)) + 0.014;
        winMesh.position.set(tx + Math.cos(ang) * radAtY, 0.42 + wy, tz + Math.sin(ang) * radAtY);
        winMesh.lookAt(tx + Math.cos(ang) * (radAtY + 1), 0.42 + wy, tz + Math.sin(ang) * (radAtY + 1));
        winMesh.name = `citadelWin_${winIdx}`;
        winMesh.userData = { phase: winIdx * 0.9 };
        citadel.add(winMesh);
        winIdx++;
      }
    }

    if (idx === 0) {
      // گنبد فیروزه‌ای و زرین خیمه عهد بر فراز برج مرکزی
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.38, 0.22, 12),
        jewelMat(0xf8fafc, 0xfde68a, 0.25)
      );
      drum.position.set(tx, 0.42 + th + 0.1, tz);
      citadel.add(drum);

      const domeGeo = new THREE.SphereGeometry(0.42, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
      const dome = new THREE.Mesh(domeGeo, jewelMat(0x0ea5e9, 0x10b981, 0.34));
      dome.scale.set(1, 1.18, 1);
      dome.position.set(tx, 0.42 + th + 0.12, tz);
      dome.add(goldenEdge(domeGeo, 0xfde047, 0.72));
      citadel.add(dome);

      // کمربند طلایی پایه گنبد
      const domeCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.385, 0.025, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      domeCollar.rotation.x = Math.PI / 2;
      domeCollar.position.set(tx, 0.42 + th + 0.2, tz);
      citadel.add(domeCollar);
    } else {
      // گنبدک فیروزه‌ای و الماس چرخان بالای مناره‌های کناری
      const cupola = new THREE.Mesh(
        new THREE.SphereGeometry(tr * 0.8, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        jewelMat(idx <= 2 ? 0x10b981 : 0x0ea5e9, 0x38bdf8, 0.3)
      );
      cupola.position.set(tx, 0.42 + th, tz);
      citadel.add(cupola);

      const crystalTop = new THREE.Mesh(
        new THREE.OctahedronGeometry(tr * 0.52, 0),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      crystalTop.position.set(tx, 0.42 + th + 0.34, tz);
      crystalTop.name = `citadelCrystal_${idx}`;
      crystalTop.userData = { baseY: 0.42 + th + 0.34, phase: idx * 1.4 };
      citadel.add(crystalTop);
    }
  }

  // حلقه‌های نورانی دوگانه چرخان بر فراز گنبد مرکزی
  const haloRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.024, 8, 30),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 })
  );
  haloRing1.rotation.x = Math.PI / 2;
  haloRing1.position.set(0.32, 2.52, 0);
  haloRing1.name = "citadelHalo_0";
  citadel.add(haloRing1);

  const haloRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.016, 6, 26),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.82 })
  );
  haloRing2.rotation.x = Math.PI / 2.6;
  haloRing2.position.set(0.32, 2.52, 0);
  haloRing2.name = "citadelHalo_1";
  citadel.add(haloRing2);

  // الماس اوج (حفظ نام flag برای سازگاری با انیمیشن موجود در SafiranBattleField)
  const spire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  spire.position.set(0.32, 2.8, 0);
  spire.name = "flag";
  citadel.add(spire);

  // پرچم‌های مواج پارچه‌ای سه‌بندی بر فراز برج‌های کناری و جلو
  const bannerPositions: Array<[number, number, number, number, number]> = [
    [-0.48, 1.38, -0.52, 0x10b981, 0.56],
    [-0.48, 1.38, 0.52, 0x10b981, 0.56],
    [0.14, 1.92, -1.16, 0xf59e0b, 0.52],
    [0.14, 1.92, 1.16, 0xf59e0b, 0.52],
  ];
  for (const [bIdx, [bx, by, bz, bColor, poleH]] of bannerPositions.entries()) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, by, bz);
    bGroup.name = `citadelBanner_${bIdx}`;
    bGroup.userData = { phase: bIdx * 1.3 };

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.018, poleH, 5),
      new THREE.MeshBasicMaterial({ color: 0xfde68a })
    );
    pole.position.y = poleH * 0.5;
    bGroup.add(pole);

    const clothMat = new THREE.MeshBasicMaterial({
      color: bColor,
      side: THREE.DoubleSide,
    });
    const segW = 0.13;
    const seg1 = new THREE.Group();
    seg1.name = "seg1";
    seg1.position.set(0, poleH - 0.11, 0);
    const s1Mesh = new THREE.Mesh(new THREE.PlaneGeometry(segW, 0.17), clothMat);
    s1Mesh.position.x = -segW * 0.5;
    seg1.add(s1Mesh);

    const seg2 = new THREE.Group();
    seg2.name = "seg2";
    seg2.position.set(-segW, 0, 0);
    const s2Mesh = new THREE.Mesh(new THREE.PlaneGeometry(segW, 0.145), clothMat);
    s2Mesh.position.x = -segW * 0.5;
    seg2.add(s2Mesh);

    const seg3 = new THREE.Group();
    seg3.name = "seg3";
    seg3.position.set(-segW, 0, 0);
    const s3Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(segW * 0.9, 0.11),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
    );
    s3Mesh.position.x = -segW * 0.45;
    seg3.add(s3Mesh);

    seg2.add(seg3);
    seg1.add(seg2);
    bGroup.add(seg1);
    citadel.add(bGroup);
  }

  // ۱۴ ذره نورانی شناور و رو به بالا اطراف آرمان‌شهر
  for (let m = 0; m < 14; m++) {
    const moteMat = new THREE.MeshBasicMaterial({
      color: m % 3 === 0 ? 0xfef08a : m % 3 === 1 ? 0x6ee7b7 : 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
    });
    const mote = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), moteMat);
    const angle = (m / 14) * Math.PI * 2;
    const radius = 0.72 + (m % 3) * 0.28;
    mote.name = `citadelMote_${m}`;
    mote.userData = {
      angle,
      radius,
      baseX: 0.24,
      minY: 0.45,
      spanY: 2.35,
      speed: 0.22 + (m % 4) * 0.06,
      phase: m * 0.7,
    };
    citadel.add(mote);
  }

  // ۳ کبوتر سفید بال‌زنان در حال طواف بر فراز گنبد آرمان‌شهر
  const doveBodyMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const doveWingMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  for (let d = 0; d < 3; d++) {
    const dove = new THREE.Group();
    dove.name = `citadelDove_${d}`;
    dove.userData = {
      radiusX: 0.92 + d * 0.22,
      radiusZ: 1.08 + d * 0.25,
      height: 2.28 + d * 0.24,
      speed: 0.58 + d * 0.14,
      phase: d * ((Math.PI * 2) / 3),
    };
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), doveBodyMat);
    body.scale.set(1.5, 0.75, 0.8);
    dove.add(body);

    const lw = new THREE.Group();
    lw.name = "leftWing";
    const lwMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.18), doveWingMat);
    lwMesh.rotation.x = Math.PI / 2;
    lwMesh.position.z = -0.09;
    lw.add(lwMesh);
    dove.add(lw);

    const rw = new THREE.Group();
    rw.name = "rightWing";
    const rwMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.18), doveWingMat);
    rwMesh.rotation.x = Math.PI / 2;
    rwMesh.position.z = 0.09;
    rw.add(rwMesh);
    dove.add(rw);

    citadel.add(dove);
  }

  return citadel;
}

export function updateTentCitadel3D(citadel: THREE.Group | undefined, time: number, _dt: number) {
  if (!citadel) return;

  type CitadelAnimCache = {
    jets: THREE.Object3D[];
    drops: THREE.Object3D[];
    trees: THREE.Object3D[];
    lanterns: Array<{ obj: THREE.Object3D; bulbMat?: THREE.MeshBasicMaterial }>;
    portalMat?: THREE.MeshBasicMaterial;
    portalRing?: THREE.Object3D;
    wins: Array<{ mat: THREE.MeshBasicMaterial; phase: number }>;
    crystals: THREE.Object3D[];
    halos: THREE.Object3D[];
    banners: Array<{ s1?: THREE.Object3D; s2?: THREE.Object3D; s3?: THREE.Object3D; phase: number }>;
    motes: Array<{ obj: THREE.Object3D; mat: THREE.MeshBasicMaterial }>;
    doves: Array<{ obj: THREE.Object3D; lw?: THREE.Object3D; rw?: THREE.Object3D }>;
  };

  let cache = citadel.userData._citadelAnim as CitadelAnimCache | undefined;
  if (!cache) {
    cache = {
      jets: [],
      drops: [],
      trees: [],
      lanterns: [],
      wins: [],
      crystals: [],
      halos: [],
      banners: [],
      motes: [],
      doves: [],
    };
    for (const child of citadel.children) {
      const n = child.name;
      if (n.startsWith("citadelJet_")) cache.jets.push(child);
      else if (n.startsWith("citadelDrop_")) cache.drops.push(child);
      else if (n.startsWith("citadelTree_")) cache.trees.push(child);
      else if (n.startsWith("citadelLantern_")) {
        const bulb = child.getObjectByName("bulb") as THREE.Mesh | undefined;
        cache.lanterns.push({ obj: child, bulbMat: bulb?.material as THREE.MeshBasicMaterial | undefined });
      } else if (n === "citadelPortal") {
        cache.portalMat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      } else if (n === "citadelPortalRing") {
        cache.portalRing = child;
      } else if (n.startsWith("citadelWin_")) {
        cache.wins.push({
          mat: (child as THREE.Mesh).material as THREE.MeshBasicMaterial,
          phase: (child.userData.phase as number) || 0,
        });
      } else if (n.startsWith("citadelCrystal_")) {
        cache.crystals.push(child);
      } else if (n.startsWith("citadelHalo_")) {
        cache.halos.push(child);
      } else if (n.startsWith("citadelBanner_")) {
        const s1 = child.getObjectByName("seg1");
        const s2 = s1?.getObjectByName("seg2");
        const s3 = s2?.getObjectByName("seg3");
        cache.banners.push({ s1, s2, s3, phase: (child.userData.phase as number) || 0 });
      } else if (n.startsWith("citadelMote_")) {
        cache.motes.push({
          obj: child,
          mat: (child as THREE.Mesh).material as THREE.MeshBasicMaterial,
        });
      } else if (n.startsWith("citadelDove_")) {
        cache.doves.push({
          obj: child,
          lw: child.getObjectByName("leftWing"),
          rw: child.getObjectByName("rightWing"),
        });
      }
    }
    citadel.userData._citadelAnim = cache;
  }

  // فواره‌های زنده
  for (const jet of cache.jets) {
    const ph = (jet.userData.phase as number) || 0;
    const baseY = (jet.userData.baseY as number) || 0.8;
    const sy = 0.85 + Math.sin(time * 7.2 + ph) * 0.22;
    jet.scale.set(1, sy, 1);
    jet.position.y = baseY - (1 - sy) * 0.14;
  }
  for (const drop of cache.drops) {
    const u = drop.userData as { cx: number; cz: number; baseY: number; angle: number; phase: number };
    const prog = (time * 1.15 + u.phase) % 1;
    const rad = prog * 0.19;
    const arcY = u.baseY + 0.34 * Math.sin(prog * Math.PI);
    drop.position.set(u.cx + Math.cos(u.angle + time * 0.4) * rad, arcY, u.cz + Math.sin(u.angle + time * 0.4) * rad);
    const mat = (drop as THREE.Mesh).material as THREE.MeshBasicMaterial;
    if (mat) mat.opacity = Math.sin(prog * Math.PI) * 0.92;
  }

  // تاب خوردن آرام درختان سرو در نسیم
  for (const tree of cache.trees) {
    const ph = (tree.userData.phase as number) || 0;
    tree.rotation.z = Math.sin(time * 1.6 + ph) * 0.055;
    tree.rotation.x = Math.cos(time * 1.2 + ph) * 0.04;
  }

  // نوسان و درخشش فانوس‌های دروازه
  for (const ln of cache.lanterns) {
    const ph = (ln.obj.userData.phase as number) || 0;
    ln.obj.rotation.z = Math.sin(time * 2.1 + ph) * 0.1;
    ln.obj.rotation.x = Math.cos(time * 1.7 + ph) * 0.06;
    if (ln.bulbMat) {
      ln.bulbMat.opacity = 0.78 + Math.sin(time * 3.8 + ph) * 0.2;
    }
  }

  // تپش نورانی درگاه خیمه عهد
  if (cache.portalMat) {
    cache.portalMat.opacity = 0.76 + Math.sin(time * 2.6) * 0.18;
  }
  if (cache.portalRing) {
    cache.portalRing.rotation.z = time * 1.4;
    const ps = 0.92 + Math.sin(time * 3.1) * 0.1;
    cache.portalRing.scale.set(ps, ps, 1);
  }

  // تنفس نورانی پنجره‌ها
  for (const w of cache.wins) {
    w.mat.opacity = 0.62 + 0.34 * (0.5 + 0.5 * Math.sin(time * 1.5 + w.phase));
  }

  // چرخش و شناوری الماس‌های برج‌ها
  for (const cr of cache.crystals) {
    const u = cr.userData as { baseY: number; phase: number };
    cr.rotation.y = time * 1.6 + u.phase;
    cr.position.y = u.baseY + Math.sin(time * 2.4 + u.phase) * 0.055;
  }

  // حلقه‌های نورانی چرخان خلاف جهت
  if (cache.halos[0]) {
    cache.halos[0].rotation.z = time * 0.85;
    cache.halos[0].rotation.y = Math.sin(time * 0.7) * 0.18;
  }
  if (cache.halos[1]) {
    cache.halos[1].rotation.z = -time * 1.25;
    cache.halos[1].rotation.y = Math.cos(time * 0.9) * 0.28;
  }

  // موج پارچه پرچم‌ها در باد
  for (const b of cache.banners) {
    if (b.s1) b.s1.rotation.y = Math.sin(time * 4.2 + b.phase) * 0.22;
    if (b.s2) b.s2.rotation.y = Math.sin(time * 4.2 + b.phase - 0.8) * 0.32;
    if (b.s3) b.s3.rotation.y = Math.sin(time * 4.2 + b.phase - 1.6) * 0.42;
  }

  // ذرات نورانی صعودکننده
  for (const m of cache.motes) {
    const u = m.obj.userData as {
      angle: number;
      radius: number;
      baseX: number;
      minY: number;
      spanY: number;
      speed: number;
      phase: number;
    };
    const prog = (time * u.speed + u.phase) % 1;
    const ang = u.angle + time * 0.45;
    m.obj.position.set(
      u.baseX + Math.cos(ang) * u.radius,
      u.minY + prog * u.spanY,
      Math.sin(ang) * (u.radius * 1.15)
    );
    m.mat.opacity = Math.sin(prog * Math.PI) * 0.88;
  }

  // پرواز کبوتران سفید دور گنبد
  for (const d of cache.doves) {
    const u = d.obj.userData as {
      radiusX: number;
      radiusZ: number;
      height: number;
      speed: number;
      phase: number;
    };
    const theta = time * u.speed + u.phase;
    const x = 0.28 + Math.cos(theta) * u.radiusX;
    const z = Math.sin(theta) * u.radiusZ;
    const y = u.height + Math.sin(theta * 2 + u.phase) * 0.14;
    const dx = -Math.sin(theta) * u.radiusX;
    const dz = Math.cos(theta) * u.radiusZ;
    d.obj.position.set(x, y, z);
    d.obj.rotation.y = -Math.atan2(dz, dx);
    d.obj.rotation.z = Math.sin(theta) * 0.12;
    const flap = Math.sin(time * 9.5 + u.phase * 3) * 0.58;
    if (d.lw) d.lw.rotation.x = flap;
    if (d.rw) d.rw.rotation.x = -flap;
  }
}

// باغ بهاری شاد و آفتابی با ابرهای سفید، جویبار فیروزه‌ای، سروهای سرسبز و شمسه خورشید
export function buildSacredSanctuaryEnvironment3D(lanesCount: number): THREE.Group {
  const env = new THREE.Group();
  env.name = "sacredSanctuaryEnv";

  const zHalf = lanesCount * 0.58;

  // چمنزار شاداب و آفتابی بهاری
  const courtGeo = new THREE.BoxGeometry(28, 0.12, 22);
  const courtMesh = new THREE.Mesh(courtGeo, jewelMat(0x22c55e, 0x4ade80, 0.22));
  courtMesh.position.set(0.5, -0.07, 0);
  env.add(courtMesh);

      // رودخانه‌های آرام با سنگ‌چینی منظم دو طرف ساحل
  const createFlowingWaterTexture = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, "#075985");
      grad.addColorStop(0.28, "#0284c7");
      grad.addColorStop(0.5, "#38bdf8");
      grad.addColorStop(0.72, "#0284c7");
      grad.addColorStop(1, "#075985");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 128);

      ctx.strokeStyle = "rgba(224, 242, 254, 0.32)";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 18; i++) {
        const rx = (i * 73) % 512;
        const ry = 20 + ((i * 31) % 86);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.bezierCurveTo(rx + 16, ry - 2, rx + 32, ry + 2, rx + 48, ry);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const flowingWaterTex = createFlowingWaterTexture();
  env.userData.waterTexture = flowingWaterTex;

  const stonePalette = [
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.04 }),
    new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88, metalness: 0.03 }),
    new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.82, metalness: 0.04 }),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86, metalness: 0.05 }),
  ];
  const curbBaseMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  const stoneGeo = new THREE.DodecahedronGeometry(0.16, 1);

  for (const [sIdx, zStream] of [-(zHalf + 1.15), zHalf + 1.15].entries()) {
    // بستر سنگی زیر آب
    const bedMesh = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.03, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.92 })
    );
    bedMesh.position.set(0.5, 0.002, zStream);
    env.add(bedMesh);

    // سطح آب آرام و شفاف
    const waterGeo = new THREE.PlaneGeometry(20, 0.62, 24, 2);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      map: flowingWaterTex,
      roughness: 0.34,
      metalness: 0.08,
      transparent: true,
      opacity: 0.92,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.name = `flowingStream_${sIdx}`;
    waterMesh.position.set(0.5, 0.024, zStream);
    env.add(waterMesh);

    // سنگ‌چینی منظم و پیوسته در هر دو لبه رودخانه
    for (const [bIdx, bankOffset] of [-0.36, 0.36].entries()) {
      const bankZ = zStream + bankOffset;

      // پایه ملات و سنگ زیرین برای پیوستگی دیواره
      const curbBase = new THREE.Mesh(
        new THREE.BoxGeometry(20, 0.045, 0.22),
        curbBaseMat
      );
      curbBase.position.set(0.5, 0.022, bankZ);
      env.add(curbBase);

      // چیدمان سنگ‌های رودخانه‌ای کنار هم
      let idx = 0;
      for (let sx = -9.3; sx <= 9.6; sx += 0.35) {
        const seed = idx * 7 + bIdx * 13 + sIdx * 19;
        const stone = new THREE.Mesh(stoneGeo, stonePalette[seed % stonePalette.length]);
        const scaleX = 1.05 + ((seed % 4) * 0.08);
        const scaleY = 0.46 + ((seed % 3) * 0.06);
        const scaleZ = 0.82 + ((seed % 5) * 0.05);
        stone.scale.set(scaleX, scaleY, scaleZ);
        stone.rotation.set(
          ((seed % 3) - 1) * 0.08,
          (seed * 0.65) % (Math.PI * 2),
          ((seed % 5) - 2) * 0.06
        );
        stone.position.set(
          sx + ((seed % 3) - 1) * 0.02,
          0.052,
          bankZ + ((seed % 3) - 1) * 0.015
        );
        env.add(stone);
        idx++;
      }
    }

    // موج‌های ملایم و آرام روی سطح آب
    for (let r = 0; r < 5; r++) {
      const ripple = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.045),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          roughness: 0.45,
          transparent: true,
          opacity: 0.38,
        })
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.name = `streamRipple_${sIdx}_${r}`;
      ripple.userData = {
        startX: -8.5 + r * 3.8 + sIdx * 1.4,
        z: zStream + ((r % 3) - 1) * 0.13,
        speed: 0.38 + (r % 2) * 0.08,
      };
      ripple.position.set(ripple.userData.startX, 0.028, ripple.userData.z);
      env.add(ripple);
    }
  }
// سروهای سرسبز باغ با میوه‌های طلایی
  const treePositions: Array<[number, number, number]> = [
    [-4.6, -(zHalf + 2.1), 1.15],
    [-1.4, -(zHalf + 2.3), 1.32],
    [2.2, -(zHalf + 2.15), 1.1],
    [5.4, -(zHalf + 2.25), 1.28],
    [-4.2, zHalf + 2.05, 1.05],
    [3.8, zHalf + 2.1, 1.12],
  ];

  for (const [tx, tz, sc] of treePositions) {
    const cypress = new THREE.Group();
    cypress.position.set(tx, 0, tz);
    cypress.scale.setScalar(sc);

    const baseGeo = new THREE.CylinderGeometry(0.26, 0.32, 0.12, 8);
    const base = new THREE.Mesh(baseGeo, jewelMat(0xf59e0b, 0xfbbf24, 0.3));
    base.position.y = 0.06;
    base.add(goldenEdge(baseGeo, 0xfef08a, 0.85));
    cypress.add(base);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.42, 8),
      jewelMat(0xd97706, 0xf59e0b, 0.3)
    );
    trunk.position.y = 0.28;
    cypress.add(trunk);

    const tiers = [
      { r: 0.36, h: 0.85, y: 0.78 },
      { r: 0.28, h: 0.78, y: 1.28 },
      { r: 0.19, h: 0.68, y: 1.72 },
    ];
    for (const tier of tiers) {
      const cGeo = new THREE.ConeGeometry(tier.r, tier.h, 8);
      const crystal = new THREE.Mesh(cGeo, jewelMat(0x10b981, 0x34d399, 0.32, 0.96));
      crystal.position.y = tier.y;
      crystal.add(goldenEdge(cGeo, 0xa7f3d0, 0.85));
      cypress.add(crystal);
    }

    const starTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    starTip.position.y = 2.15;
    cypress.add(starTip);

    env.add(cypress);
  }

  // رشته‌کوه‌های صخره‌ای و برفی واقعی با هندسه شیاردار، بافت سنگی و عمق اتمسفریک
  const rockBumpTex = (() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    const img = ctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const idx = i / 4;
      const x = idx % 128;
      const y = Math.floor(idx / 128);
      const n =
        Math.sin(x * 0.37 + y * 0.21) * 28 +
        Math.cos(x * 0.83 - y * 0.64) * 22 +
        Math.sin((x + y) * 1.45) * 16;
      const v = Math.max(0, Math.min(255, Math.round(128 + n)));
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    return tex;
  })();

  const createRealisticMountainMesh = (
    radius: number,
    height: number,
    seed: number,
    hazeBlend: number
  ) => {
    const geo = new THREE.ConeGeometry(radius, height, 64, 30, true);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);

      const hNorm = Math.max(0, Math.min(1, (vy + height * 0.5) / height));
      const baseFade = Math.sin(hNorm * Math.PI);
      const summitFade = Math.pow(1 - hNorm, 0.45);

      // یال‌های اصلی و دره‌های فرسایشی طبیعی بر اساس مختصات سه‌بعدی (بدون درز)
      const ridge1 = 1 - Math.abs(Math.sin(vx * 1.15 + vz * 0.95 + seed));
      const ridge2 = 1 - Math.abs(Math.cos(vx * 2.35 - vz * 2.05 + seed * 1.7));
      const gully = Math.sin(vx * 4.2 + vz * 3.9 - seed * 0.8);
      const crag = Math.cos(vx * 7.5 - vz * 6.8 + seed * 2.3);

      const radialDisp =
        (ridge1 * 0.34 + ridge2 * 0.18 + gully * 0.08 + crag * 0.035) *
        radius *
        (0.25 + 0.75 * summitFade);

      const rLen = Math.hypot(vx, vz) || 1;
      const nx = vx / rLen;
      const nz = vz / rLen;

      // تغییر شکل نامتقارن قله و دامنه
      const asymX = Math.sin(hNorm * 2.6 + seed) * radius * 0.12 * hNorm;
      const asymZ = Math.cos(hNorm * 2.2 + seed * 1.3) * radius * 0.1 * hNorm;

      pos.setXYZ(
        i,
        vx + nx * radialDisp + asymX,
        vy + (ridge1 - 0.45) * height * 0.09 * baseFade,
        vz + nz * radialDisp + asymZ
      );
    }

    geo.computeVertexNormals();

    const norm = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);

    const colFoothill = new THREE.Color(0x3f6236); // دامنه سبز-خاکی طبیعی
    const colGranite = new THREE.Color(0x57534e);  // صخره گرانیتی گرم
    const colBasalt = new THREE.Color(0x334155);   // سنگ تیره دره‌های سایه‌دار
    const colSnow = new THREE.Color(0xf8fafc);     // برف طبیعی قله
    const colHaze = new THREE.Color(0x93c5fd);     // مه افق برای کوه‌های دوردست
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const ny = Math.max(0, norm.getY(i)); // میزان ملایمت شیب (کم = دیواره عمودی)

      const hNorm = Math.max(0, Math.min(1, (vy + height * 0.5) / height));
      const detailNoise =
        Math.sin(vx * 2.9 + vz * 2.4 + seed) * 0.06 +
        Math.cos(vx * 6.1 - vz * 5.7) * 0.03;

      // ترکیب صخره گرانیتی و بازالت بر اساس جهت نور و شکاف‌ها
      const rockMix = Math.max(0, Math.min(1, 0.45 + norm.getX(i) * 0.35 + detailNoise * 3));
      tmp.copy(colBasalt).lerp(colGranite, rockMix);

      // ادغام طبیعی پایه کوه با چمن‌زار و دامنه
      if (hNorm < 0.32) {
        const grassFactor = Math.pow(1 - hNorm / 0.32, 1.4);
        tmp.lerp(colFoothill, grassFactor * 0.85);
      }

      // خط برف طبیعی: وابسته به ارتفاع و شیب (روی دیواره‌های عمودی برف نمی‌نشیند)
      const snowThreshold = 0.62 + detailNoise - (ny - 0.55) * 0.28;
      if (hNorm > snowThreshold && ny > 0.42) {
        const snowBlend = Math.max(
          0,
          Math.min(1, ((hNorm - snowThreshold) / 0.14) * ((ny - 0.4) / 0.3))
        );
        tmp.lerp(colSnow, snowBlend);
      }

      if (hazeBlend > 0) {
        tmp.lerp(colHaze, hazeBlend);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const sharedMtnMat = (env.userData.sharedMtnMat as THREE.MeshStandardMaterial) || new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.03,
      bumpMap: rockBumpTex,
      bumpScale: 0.055,
    });
    env.userData.sharedMtnMat = sharedMtnMat;

    const mesh = new THREE.Mesh(geo, sharedMtnMat);
    mesh.receiveShadow = true;
    return mesh;
  };

    // لایه ۱: رشته‌کوه دوردست در افق با مه ملایم (تنظیم‌شده برای کادر دوربین موبایل)
  const distantMountains: Array<[number, number, number, number, number]> = [
    [-8.6, -11.4, 3.8, 4.3, 1.1],
    [-4.1, -11.8, 4.4, 4.9, 2.4],
    [0.6, -12.0, 4.7, 5.2, 3.7],
    [5.2, -11.6, 4.2, 4.7, 5.0],
    [9.2, -11.1, 3.6, 4.1, 6.2],
  ];
  for (const [mx, mz, mr, mh, seed] of distantMountains) {
    const mtn = createRealisticMountainMesh(mr, mh, seed, 0.32);
    mtn.position.set(mx, mh * 0.45 - 0.15, mz);
    env.add(mtn);
  }

  // لایه ۲: قله‌های صخره‌ای و برفی اصلی در پشت آرمان‌شهر
  const mainMountains: Array<[number, number, number, number, number]> = [
    [-7.2, -9.2, 2.9, 3.3, 0.7],
    [-3.1, -9.6, 3.4, 4.1, 1.9],
    [1.1, -9.8, 3.7, 4.4, 3.1],
    [5.0, -9.4, 3.2, 3.8, 4.4],
    [8.4, -8.9, 2.8, 3.2, 5.8],
  ];
  for (const [mx, mz, mr, mh, seed] of mainMountains) {
    const mtn = createRealisticMountainMesh(mr, mh, seed, 0.08);
    mtn.position.set(mx, mh * 0.46 - 0.12, mz);
    env.add(mtn);
  }

  // لایه ۳: تپه‌های سبز-سنگی پایه برای پیوند طبیعی کوهستان به آرمان‌شهر
  const foothillSpecs: Array<[number, number, number, number, number]> = [
    [-5.6, -7.6, 2.4, 1.45, 2.1],
    [-1.2, -7.9, 2.7, 1.65, 4.2],
    [3.2, -7.7, 2.5, 1.55, 6.3],
    [7.0, -7.4, 2.3, 1.4, 8.4],
  ];
  for (const [fx, fz, fr, fh, seed] of foothillSpecs) {
    const hill = createRealisticMountainMesh(fr, fh, seed, 0.0);
    hill.position.set(fx, fh * 0.44 - 0.1, fz);
    env.add(hill);
  }

  // =========================================================================
  // بازطراحی اساسی «آرمان‌شهر نور»: مجموعه معماری ایرانی-اسلامی باشکوه در افق
  // =========================================================================
  const armanshahr = new THREE.Group();
  armanshahr.position.set(0.15, 0, -5.65);

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.45,
    metalness: 0.08,
  });
  const creamStoneMat = new THREE.MeshStandardMaterial({
    color: 0xf5deb3,
    roughness: 0.55,
    metalness: 0.06,
  });
  const turquoiseTileMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0e7490,
    emissiveIntensity: 0.22,
    roughness: 0.25,
    metalness: 0.35,
  });
  const royalBlueTileMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.2,
    roughness: 0.3,
    metalness: 0.3,
  });
  const goldOrnamentMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.82,
  });
  const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // ۱. سکوی مرمرین و صحن پلکانی آرمان‌شهر
  const lowerTerrace = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 2.5), creamStoneMat);
  lowerTerrace.position.set(0, 0.11, 0.1);
  lowerTerrace.receiveShadow = true;
  armanshahr.add(lowerTerrace);

  const upperTerrace = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.2, 1.9), marbleMat);
  upperTerrace.position.set(0, 0.3, 0);
  upperTerrace.receiveShadow = true;
  armanshahr.add(upperTerrace);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(9.46, 0.05, 1.94), goldOrnamentMat);
  goldTrim.position.set(0, 0.41, 0);
  armanshahr.add(goldTrim);

  // پل سنگی اتصال آرمان‌شهر به جوی آب شمال
  const northBridge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.9), marbleMat);
  northBridge.position.set(0, 0.14, 1.65);
  armanshahr.add(northBridge);
  for (const bx of [-0.64, 0.64]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 1.9), goldOrnamentMat);
    rail.position.set(bx, 0.28, 1.65);
    armanshahr.add(rail);
  }

  // ۲. بارگاه و مسجد جامع مرکزی (ایوان طلایی، گنبد فیروزه‌ای پیازی‌شکل و دو مناره)
  const centralSanctuary = new THREE.Group();
  centralSanctuary.position.set(0, 0.42, -0.1);

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.15, 1.45), marbleMat);
  mainHall.position.y = 0.575;
  mainHall.castShadow = true;
  centralSanctuary.add(mainHall);

  // قاب و ایوان طلایی رفیع مرکزی
  const iwanFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.45, 1.54), turquoiseTileMat);
  iwanFrame.position.y = 0.725;
  centralSanctuary.add(iwanFrame);

  const iwanArch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.18, 1.58), goldOrnamentMat);
  iwanArch.position.y = 0.62;
  centralSanctuary.add(iwanArch);

  const iwanInner = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 1.61), warmWindowMat);
  iwanInner.position.y = 0.52;
  centralSanctuary.add(iwanInner);

  // ساقه گنبد (گریو) با کتیبه فیروزه‌ای و پنجره‌های نورانی
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.46, 20), royalBlueTileMat);
  domeDrum.position.y = 1.38;
  centralSanctuary.add(domeDrum);

  const drumGoldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.83, 0.83, 0.08, 20), goldOrnamentMat);
  drumGoldBand.position.y = 1.58;
  centralSanctuary.add(drumGoldBand);

  // گنبد فیروزه‌ای بزرگ با انحنای معماری ایرانی
  const mainDomeGeo = new THREE.SphereGeometry(0.88, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62);
  mainDomeGeo.scale(1, 1.18, 1);
  const mainDome = new THREE.Mesh(mainDomeGeo, turquoiseTileMat);
  mainDome.position.y = 1.62;
  centralSanctuary.add(mainDome);

  // گلدسته/علم طلایی بر فراز گنبد
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.55, 10), goldOrnamentMat);
  spireBase.position.y = 2.78;
  centralSanctuary.add(spireBase);
  const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), goldOrnamentMat);
  spireOrb.position.y = 2.95;
  centralSanctuary.add(spireOrb);

  // دو مناره بلند با شرفه طلایی در طرفین ایوان اصلی
  for (const mx of [-1.72, 1.72]) {
    const minaret = new THREE.Group();
    minaret.position.set(mx, 0, 0.22);

    const mBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.42), royalBlueTileMat);
    mBase.position.y = 0.275;
    minaret.add(mBase);

    const mShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 1.85, 16), marbleMat);
    mShaft.position.y = 1.45;
    minaret.add(mShaft);

    const mRing = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.12, 16), turquoiseTileMat);
    mRing.position.y = 1.65;
    minaret.add(mRing);

    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.21, 0.18, 16), goldOrnamentMat);
    balcony.position.y = 2.38;
    minaret.add(balcony);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 12), warmWindowMat);
    lantern.position.y = 2.58;
    minaret.add(lantern);

    const mCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), turquoiseTileMat);
    mCap.scale.set(1, 1.35, 1);
    mCap.position.y = 2.76;
    minaret.add(mCap);

    const mTip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.26, 8), goldOrnamentMat);
    mTip.position.y = 3.0;
    minaret.add(mTip);

    centralSanctuary.add(minaret);
  }
  armanshahr.add(centralSanctuary);

  // ۳. رواق‌های طاق‌دار و عمارت‌های علمی و فرهنگی در جناحین آرمان‌شهر
  for (const side of [-1, 1]) {
    // رواق اتصال‌دهنده
    const arcade = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.78, 0.95), creamStoneMat);
    arcade.position.set(side * 2.55, 0.8, -0.05);
    armanshahr.add(arcade);

    for (let a = -1; a <= 1; a++) {
      const archWin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.99), warmWindowMat);
      archWin.position.set(side * 2.55 + a * 0.48, 0.76, -0.05);
      armanshahr.add(archWin);
    }

    // عمارت گنبددار جناحین (دارالحکمه و کتابخانه نور)
    const wing = new THREE.Group();
    wing.position.set(side * 4.15, 0.24, 0.05);

    const wBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 1.25), marbleMat);
    wBody.position.y = 0.475;
    wing.add(wBody);

    const wPortal = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 1.3), turquoiseTileMat);
    wPortal.position.y = 0.45;
    wing.add(wPortal);

    const wDoor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 1.33), warmWindowMat);
    wDoor.position.y = 0.36;
    wing.add(wDoor);

    const wDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      side === -1 ? goldOrnamentMat : turquoiseTileMat
    );
    wDome.position.y = 0.95;
    wing.add(wDome);

    const wFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.32, 8), goldOrnamentMat);
    wFinial.position.y = 1.56;
    wing.add(wFinial);

    armanshahr.add(wing);

    // سروهای باغ و چراغ‌های نورانی صحن آرمان‌شهر
    for (const gx of [side * 2.2, side * 5.35]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 8), goldOrnamentMat);
      post.position.set(gx, 0.48, 0.92);
      armanshahr.add(post);

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), warmWindowMat);
      lamp.position.set(gx, 0.78, 0.92);
      armanshahr.add(lamp);
    }
  }

  env.add(armanshahr);

  // ابرهای سفید و پنبه‌ای شاد در آسمان
  const cloudsGroup = new THREE.Group();
  cloudsGroup.name = "joyfulClouds";
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  const cloudPositions: Array<[number, number, number, number]> = [
    [-6.5, 4.4, -10.5, 1.0],
    [-1.8, 5.1, -11.8, 1.25],
    [4.2, 4.6, -11.0, 1.1],
    [7.8, 3.9, -9.8, 0.9],
  ];
  for (const [cx, cy, cz, csc] of cloudPositions) {
    const cloud = new THREE.Group();
    cloud.position.set(cx, cy, cz);
    cloud.scale.setScalar(csc);
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), cloudMat);
    p2.position.set(-0.48, -0.08, 0.05);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), cloudMat);
    p3.position.set(0.48, -0.06, 0.05);
    cloud.add(p1, p2, p3);
    cloudsGroup.add(cloud);
  }
  env.add(cloudsGroup);

  // خورشید مهربان و شمسه طلایی در آسمان
  const sunGroup = new THREE.Group();
  sunGroup.position.set(1.2, 4.9, -13.8);
  sunGroup.name = "dawnShamsaSun";

  const sunCore = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  sunGroup.add(sunCore);

  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getRadialGlowTex() || undefined,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sunHalo.scale.set(7.2, 7.2, 1);
  sunGroup.add(sunHalo);

  const shamsaRing1 = new THREE.Mesh(
    new THREE.RingGeometry(1.38, 1.48, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
  );
  shamsaRing1.name = "shamsaRing1";
  sunGroup.add(shamsaRing1);

  env.add(sunGroup);

  // ذرات نور طلایی صعودکننده
  const motesGroup = new THREE.Group();
  motesGroup.name = "ascendingLightMotes";
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 24; i++) {
    const mote = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), moteMat);
    mote.position.set(
      (Math.sin(i * 19.3) * 0.5) * 13,
      0.3 + (i % 7) * 0.55,
      (Math.cos(i * 13.7) * 0.5) * 9 - 1.2
    );
    mote.userData.speed = 0.25 + (i % 5) * 0.08;
    mote.userData.phase = i * 0.9;
    motesGroup.add(mote);
  }
  env.add(motesGroup);

    // گل‌های رنگارنگ بهاری در حاشیه زمین و کنار جویبارها
  const flowerPalette = [0xf43f5e, 0xfacc15, 0xec4899, 0xa855f7, 0xf97316];
  const flowerCoords: Array<[number, number, number]> = [
    [-4.3, -(zHalf + 0.58), 0],
    [-3.1, -(zHalf + 0.65), 1],
    [-1.8, -(zHalf + 0.55), 2],
    [-0.4, -(zHalf + 0.62), 3],
    [1.1, -(zHalf + 0.56), 4],
    [2.6, -(zHalf + 0.64), 0],
    [3.9, -(zHalf + 0.58), 1],
    [-4.1, zHalf + 0.58, 2],
    [-2.5, zHalf + 0.64, 1],
    [-0.9, zHalf + 0.56, 0],
    [0.8, zHalf + 0.62, 4],
    [2.3, zHalf + 0.57, 3],
    [3.7, zHalf + 0.63, 1],
    [-4.8, -1.4, 1],
    [-4.9, 1.3, 2],
  ];

  const sharedLeafGeo = new THREE.ConeGeometry(0.14, 0.06, 5);
  const sharedStemGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.28, 5);
  const sharedPetalGeo = new THREE.SphereGeometry(0.065, 5, 4);
  const sharedCenterGeo = new THREE.SphereGeometry(0.052, 5, 5);
  const sharedLeafMat = new THREE.MeshBasicMaterial({ color: 0x16a34a });
  const sharedCenterMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const sharedPetalMats = flowerPalette.map((c) => new THREE.MeshBasicMaterial({ color: c }));

  flowerCoords.forEach(([fx, fz, cIdx], idx) => {
    const fGroup = new THREE.Group();
    fGroup.position.set(fx, 0.02, fz);
    fGroup.rotation.y = idx * 0.9;

    const leaf = new THREE.Mesh(sharedLeafGeo, sharedLeafMat);
    leaf.position.y = 0.03;
    fGroup.add(leaf);

    const stem = new THREE.Mesh(sharedStemGeo, sharedLeafMat);
    stem.position.y = 0.14;
    fGroup.add(stem);

    const petalMat = sharedPetalMats[cIdx % sharedPetalMats.length];
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(sharedPetalGeo, petalMat);
      petal.scale.set(1.2, 0.45, 0.9);
      petal.position.set(Math.cos(ang) * 0.085, 0.29, Math.sin(ang) * 0.085);
      petal.rotation.y = -ang;
      fGroup.add(petal);
    }

    const center = new THREE.Mesh(sharedCenterGeo, sharedCenterMat);
    center.position.y = 0.305;
    fGroup.add(center);

    env.add(fGroup);
  });

      // پرنده‌های طبیعی که هر چند ثانیه یک‌بار در آسمان دوردست (بالای افق) عبور می‌کنند
  const birdConfigs = [
    {
      zBase: -6.4,
      zWave: 0.45,
      height: 3.85,
      cycleDuration: 19.0,
      passDuration: 7.5,
      timeOffset: 3.0,
      direction: 1,
      scale: 0.95,
      bodyColor: 0xcbd5e1,
      wingColor: 0x64748b,
      bellyColor: 0xe2e8f0,
      beakColor: 0xd97706,
    },
    {
      zBase: -6.9,
      zWave: 0.4,
      height: 4.15,
      cycleDuration: 19.0,
      passDuration: 7.5,
      timeOffset: 3.65,
      direction: 1,
      scale: 0.85,
      bodyColor: 0xa16207,
      wingColor: 0x451a03,
      bellyColor: 0xd97706,
      beakColor: 0xf59e0b,
    },
    {
      zBase: -5.9,
      zWave: 0.35,
      height: 3.65,
      cycleDuration: 24.0,
      passDuration: 8.0,
      timeOffset: 13.5,
      direction: -1,
      scale: 0.9,
      bodyColor: 0x334155,
      wingColor: 0x1e293b,
      bellyColor: 0xdbeafe,
      beakColor: 0x92400e,
    },
  ];

  birdConfigs.forEach((cfg, bIdx) => {
    const bird = new THREE.Group();
    bird.name = `gardenBird_${bIdx}`;
    bird.userData = cfg;
    bird.scale.setScalar(cfg.scale);
    bird.visible = false;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: cfg.bodyColor,
      roughness: 0.8,
      metalness: 0.04,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: cfg.wingColor,
      roughness: 0.78,
      metalness: 0.05,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: cfg.bellyColor,
      roughness: 0.82,
      metalness: 0.02,
    });
    const beakMat = new THREE.MeshStandardMaterial({
      color: cfg.beakColor,
      roughness: 0.5,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.25,
    });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bodyMat);
    torso.scale.set(1.75, 0.82, 0.85);
    bird.add(torso);

    const breast = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), bellyMat);
    breast.scale.set(1.45, 0.72, 0.78);
    breast.position.set(0.03, -0.025, 0);
    bird.add(breast);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 9, 8), bodyMat);
    head.position.set(0.19, 0.055, 0);
    bird.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.085, 6), beakMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.28, 0.048, 0);
    bird.add(beak);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), eyeMat);
      eye.position.set(0.215, 0.068, side * 0.052);
      bird.add(eye);
    }

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.09), wingMat);
    tail.position.set(-0.22, 0.025, 0);
    tail.rotation.z = 0.14;
    bird.add(tail);

    for (const side of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.name = side < 0 ? "leftWing" : "rightWing";
      wingPivot.position.set(0.02, 0.03, side * 0.075);

      const innerWing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.17), bodyMat);
      innerWing.position.set(-0.01, 0, side * 0.085);
      wingPivot.add(innerWing);

      const outerPivot = new THREE.Group();
      outerPivot.name = "wingTip";
      outerPivot.position.set(-0.01, 0, side * 0.165);

      const outerFeather = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.16), wingMat);
      outerFeather.position.set(-0.02, 0, side * 0.08);
      outerFeather.rotation.y = side * -0.18;
      outerPivot.add(outerFeather);

      wingPivot.add(outerPivot);
      bird.add(wingPivot);
    }

    env.add(bird);
  });
// پروانه‌های نورانی کوچک بالای گل‌ها
  const butterflySpecs = [
    { baseX: -2.8, baseZ: -(zHalf + 0.6), color: 0xfde047, phase: 0.4 },
    { baseX: 1.5, baseZ: -(zHalf + 0.58), color: 0xf472b6, phase: 2.1 },
    { baseX: -1.2, baseZ: zHalf + 0.6, color: 0x38bdf8, phase: 3.8 },
    { baseX: 2.7, baseZ: zHalf + 0.58, color: 0xfde047, phase: 5.0 },
  ];

  butterflySpecs.forEach((bf, idx) => {
    const bGroup = new THREE.Group();
    bGroup.name = `gardenButterfly_${idx}`;
    bGroup.userData = bf;
    bGroup.position.set(bf.baseX, 0.55, bf.baseZ);

    const wMat = new THREE.MeshBasicMaterial({ color: bf.color, side: THREE.DoubleSide });
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), wMat);
    lw.name = "leftWing";
    lw.position.z = -0.045;
    bGroup.add(lw);

    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), wMat);
    rw.name = "rightWing";
    rw.position.z = 0.045;
    bGroup.add(rw);

    env.add(bGroup);
  });

  return env;
}

export function updateSanctuaryEnv3D(env: THREE.Group | undefined, time: number, dt: number) {
  if (!env) return;

  const waterTex = env.userData.waterTexture as THREE.CanvasTexture | undefined;
  if (waterTex) {
    waterTex.offset.x = -(time * 0.11) % 1;
  }

  let animList = env.userData._cachedAnimNodes as Array<{
    kind: "ripple" | "bird" | "butterfly";
    obj: THREE.Object3D;
    lw?: THREE.Object3D;
    rw?: THREE.Object3D;
    lTip?: THREE.Object3D;
    rTip?: THREE.Object3D;
  }> | undefined;

  if (!animList) {
    animList = [];
    for (const child of env.children) {
      if (child.name.startsWith("streamRipple_")) {
        animList.push({ kind: "ripple", obj: child });
      } else if (child.name.startsWith("gardenBird_")) {
        const lw = child.getObjectByName("leftWing");
        const rw = child.getObjectByName("rightWing");
        animList.push({
          kind: "bird",
          obj: child,
          lw,
          rw,
          lTip: lw?.getObjectByName("wingTip"),
          rTip: rw?.getObjectByName("wingTip"),
        });
      } else if (child.name.startsWith("gardenButterfly_")) {
        animList.push({
          kind: "butterfly",
          obj: child,
          lw: child.getObjectByName("leftWing"),
          rw: child.getObjectByName("rightWing"),
        });
      }
    }
    env.userData._cachedAnimNodes = animList;
  }

  for (const item of animList) {
    const child = item.obj;
    if (child.name.startsWith("streamRipple_")) {
      const rip = child.userData as { startX: number; z: number; speed: number };
      const span = 19;
      const curX = ((rip.startX + time * rip.speed + 9.5) % span) - 9.5;
      child.position.set(curX, 0.028 + Math.sin(time * 2.2 + curX) * 0.002, rip.z);
    } else if (child.name.startsWith("gardenBird_")) {
      const cfg = child.userData as {
        zBase: number;
        zWave: number;
        height: number;
        cycleDuration: number;
        passDuration: number;
        timeOffset: number;
        direction: number;
      };

      const cyclePos = (time + cfg.timeOffset) % cfg.cycleDuration;
      if (cyclePos > cfg.passDuration) {
        child.visible = false;
        continue;
      }

      child.visible = true;
      const progress = cyclePos / cfg.passDuration; // 0..1
      const spanX = 11.5;
      const nx = cfg.direction > 0
        ? -spanX + progress * (spanX * 2)
        : spanX - progress * (spanX * 2);
      const nz = cfg.zBase + Math.sin(progress * Math.PI * 2) * cfg.zWave;
      const ny = cfg.height + Math.sin(time * 2.0 + cfg.timeOffset) * 0.14;

      child.position.set(nx, ny, nz);
      child.rotation.y = cfg.direction > 0 ? 0 : Math.PI;
      child.rotation.z = Math.sin(time * 1.8 + cfg.timeOffset) * 0.08;

      const flap = Math.sin(time * 8.2 + cfg.timeOffset * 2) * 0.44;
      const tipLag = Math.sin(time * 8.2 + cfg.timeOffset * 2 - 0.65) * 0.32;

      if (item.lw) {
        item.lw.rotation.x = flap;
        if (item.lTip) item.lTip.rotation.x = tipLag;
      }
      if (item.rw) {
        item.rw.rotation.x = -flap;
        if (item.rTip) item.rTip.rotation.x = -tipLag;
      }
    } else if (child.name.startsWith("gardenButterfly_")) {
      const bf = child.userData as { baseX: number; baseZ: number; phase: number };
      child.position.set(
        bf.baseX + Math.sin(time * 1.9 + bf.phase) * 0.45,
        0.52 + Math.abs(Math.sin(time * 3.4 + bf.phase)) * 0.25,
        bf.baseZ + Math.cos(time * 1.6 + bf.phase) * 0.28
      );
      child.rotation.y = Math.sin(time * 2 + bf.phase) * 1.2;
      const flap = Math.sin(time * 18 + bf.phase) * 0.75;
      if (item.lw) item.lw.rotation.x = flap;
      if (item.rw) item.rw.rotation.x = -flap;
    }
  }
}

let sharedProjCoreGeo: THREE.SphereGeometry | null = null;
let sharedProjAuraGeo: THREE.SphereGeometry | null = null;
let sharedProjTailGeo: THREE.ConeGeometry | null = null;
let sharedProjWaveGeo: THREE.TorusGeometry | null = null;
let sharedProjWhiteMat: THREE.MeshBasicMaterial | null = null;
const projAuraMatCache = new Map<number, THREE.MeshBasicMaterial>();
const projTailMatCache = new Map<number, THREE.MeshBasicMaterial>();
const projRingMatCache = new Map<number, THREE.MeshBasicMaterial>();

let sharedFlashStarGeo: THREE.OctahedronGeometry | null = null;
let sharedFlashRingGeo: THREE.RingGeometry | null = null;
const flashStarMatCache = new Map<number, THREE.MeshBasicMaterial>();
let sharedFlashWhiteMat: THREE.MeshBasicMaterial | null = null;

export function buildProjectile3DMesh(
  colorOrKind: number | "ilm" | "amber" | "cyan" | "super" | string = 0xfde047,
  kind?: string | boolean,
  level: number = 1
): THREE.Group {
  const colorMap: Record<string, number> = {
    amber: 0xfde047,
    cyan: 0x38bdf8,
    ilm: 0x8b5cf6,
    super: 0xf97316,
  };

  const resolvedColor =
    typeof colorOrKind === "number"
      ? colorOrKind
      : (colorMap[colorOrKind] ?? 0xfde047);

  const isIlm = colorOrKind === "ilm" || kind === "ilm" || kind === true;
  const isSuper = colorOrKind === "super";

  if (!sharedProjCoreGeo) sharedProjCoreGeo = new THREE.SphereGeometry(0.11, 8, 6);
  if (!sharedProjAuraGeo) sharedProjAuraGeo = new THREE.SphereGeometry(0.16, 8, 6);
  if (!sharedProjTailGeo) sharedProjTailGeo = new THREE.ConeGeometry(0.11, 0.34, 7);
  if (!sharedProjWhiteMat) sharedProjWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  let auraMat = projAuraMatCache.get(resolvedColor);
  if (!auraMat) {
    auraMat = new THREE.MeshBasicMaterial({ color: resolvedColor, transparent: true, opacity: 0.78 });
    projAuraMatCache.set(resolvedColor, auraMat);
  }

  let tailMat = projTailMatCache.get(resolvedColor);
  if (!tailMat) {
    tailMat = new THREE.MeshBasicMaterial({ color: resolvedColor, transparent: true, opacity: 0.55 });
    projTailMatCache.set(resolvedColor, tailMat);
  }

  const group = new THREE.Group();
  const scale = (isSuper ? 1.25 : 1) + Math.max(0, level - 1) * 0.12;
  group.scale.setScalar(scale);

  group.add(new THREE.Mesh(sharedProjCoreGeo, sharedProjWhiteMat));
  group.add(new THREE.Mesh(sharedProjAuraGeo, auraMat));

  const tail = new THREE.Mesh(sharedProjTailGeo, tailMat);
  tail.rotation.z = -Math.PI / 2;
  tail.position.x = 0.18;
  group.add(tail);

  if (isIlm || isSuper) {
    if (!sharedProjWaveGeo) sharedProjWaveGeo = new THREE.TorusGeometry(0.2, 0.025, 6, 12);
    let ringMat = projRingMatCache.get(resolvedColor);
    if (!ringMat) {
      ringMat = new THREE.MeshBasicMaterial({ color: resolvedColor });
      projRingMatCache.set(resolvedColor, ringMat);
    }
    const waveRing = new THREE.Mesh(sharedProjWaveGeo, ringMat);
    waveRing.rotation.y = Math.PI / 2;
    group.add(waveRing);
  }

  return group;
}

export function buildMuzzleFlash3DMesh(
  color: number = 0xfef08a,
  scale: number = 1
): THREE.Group {
  if (!sharedFlashStarGeo) sharedFlashStarGeo = new THREE.OctahedronGeometry(0.18, 0);
  if (!sharedFlashRingGeo) sharedFlashRingGeo = new THREE.RingGeometry(0.12, 0.26, 12);
  if (!sharedFlashWhiteMat) {
    sharedFlashWhiteMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    });
  }

  let starMat = flashStarMatCache.get(color);
  if (!starMat) {
    starMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
    });
    flashStarMatCache.set(color, starMat);
  }

  const flash = new THREE.Group();
  flash.scale.setScalar(scale);
  flash.add(new THREE.Mesh(sharedFlashStarGeo, starMat));

  const ring = new THREE.Mesh(sharedFlashRingGeo, sharedFlashWhiteMat);
  ring.rotation.y = Math.PI / 2;
  flash.add(ring);

  return flash;
}
export function buildNoorSkyBeam3DMesh(): THREE.Group {
  const group = new THREE.Group();
  const radialTex = getRadialGlowTex();

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  core.name = "orbCore";
  group.add(core);

  const innerHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex || undefined,
      color: 0xfde047,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  innerHalo.scale.set(0.58, 0.58, 1);
  innerHalo.name = "innerHalo";
  group.add(innerHalo);

  const outerHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex || undefined,
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  outerHalo.scale.set(0.92, 0.92, 1);
  outerHalo.name = "outerHalo";
  group.add(outerHalo);

  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.64, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.001,
      depthWrite: false,
    })
  );
  hitSphere.name = "orbHitSphere";
  group.add(hitSphere);

  return group;
}