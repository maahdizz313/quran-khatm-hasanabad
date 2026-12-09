import * as THREE from "three";

export type Defender3DType = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";
export type Enemy3DType = "ghofl" | "tardid" | "naomidi" | "boss";

const texCache: Record<string, THREE.CanvasTexture> = {};

function getRadialGlowTex(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (texCache["radial_glow"]) return texCache["radial_glow"];
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  grad.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
  grad.addColorStop(0.75, "rgba(255, 255, 255, 0.12)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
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
  canvas.width = 280;
  canvas.height = 84;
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
  sprite.position.y = isEnemy ? 1.24 : 1.12;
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
  maxHp: number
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
  };

  if (data.lastName === name && data.lastHp === safeHp && data.lastMaxHp === safeMax) {
    return;
  }
  data.lastName = name;
  data.lastHp = safeHp;
  data.lastMaxHp = safeMax;

  const ctx = data.canvas.getContext("2d");
  if (!ctx) return;
  const w = data.canvas.width;
  const h = data.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // ۱. پلاک اسم شخصیت با پس‌زمینه شاد و خوانا
  const pillW = 248;
  const pillH = 38;
  const pillX = (w - pillW) / 2;
  const pillY = 4;

  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 16);
  ctx.fillStyle = data.isEnemy ? "rgba(136, 19, 55, 0.9)" : "rgba(6, 95, 70, 0.9)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = data.isEnemy ? "#fda4af" : "#fde047";
  ctx.stroke();

  ctx.font = "bold 21px Tahoma, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(name, w / 2, pillY + pillH / 2 + 1);

  // ۲. نوار جان رنگی زیر پلاک اسم
  const barW = 210;
  const barH = 22;
  const barX = (w - barW) / 2;
  const barY = 48;
  const ratio = Math.max(0, Math.min(1, safeHp / safeMax));

  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 11);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  if (ratio > 0) {
    const innerPad = 3;
    const fillW = Math.max(8, (barW - innerPad * 2) * ratio);
    ctx.beginPath();
    ctx.roundRect(barX + innerPad, barY + innerPad, fillW, barH - innerPad * 2, 8);
    ctx.fillStyle =
      ratio > 0.55 ? "#22c55e" : ratio > 0.25 ? "#facc15" : "#fb7185";
    ctx.fill();
  }

  ctx.font = "bold 15px Tahoma, Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
  ctx.lineWidth = 3;
  const hpText = `${toFaNum(safeHp)}/${toFaNum(safeMax)}`;
  ctx.strokeText(hpText, w / 2, barY + barH / 2 + 1);
  ctx.fillText(hpText, w / 2, barY + barH / 2 + 1);

  data.texture.needsUpdate = true;
}

// متریال روشن، شاد و جواهرگونه برای فضای نونهال‌پسند
function jewelMat(baseHex: number, emissiveHex: number, intensity = 0.28, opacity = 1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: baseHex,
    emissive: emissiveHex,
    emissiveIntensity: intensity,
    roughness: 0.34,
    metalness: 0.35,
    transparent: opacity < 1,
    opacity,
  });
}

function goldenEdge(geo: THREE.BufferGeometry, colorHex: number, opacity = 0.85): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(geo);
  return new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity })
  );
}

function createExpressiveFace(opts: {
  irisColor: number;
  eyeScale?: number;
  spacing?: number;
  browStyle: "heroic" | "cheerful" | "wise" | "sleepy" | "sly" | "angry";
  browColor?: number;
  hasEyelids?: boolean;
}): THREE.Group {
  const face = new THREE.Group();
  face.name = "expressiveFace";
  const sc = opts.eyeScale ?? 1.0;
  const sp = opts.spacing ?? 0.085;

  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: opts.irisColor });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  const browMat = new THREE.MeshStandardMaterial({
    color: opts.browColor ?? 0xfef08a,
    emissive: opts.browColor ?? 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });

  for (const side of [-1, 1]) {
    const eyeUnit = new THREE.Group();
    eyeUnit.position.set(0, 0, side * sp);
    eyeUnit.scale.setScalar(sc);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), scleraMat);
    eyeUnit.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), irisMat);
    iris.position.set(0.034, 0, 0);
    eyeUnit.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), pupilMat);
    pupil.position.set(0.05, 0, 0);
    eyeUnit.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), scleraMat);
    glint.position.set(0.056, 0.014, side * 0.01);
    eyeUnit.add(glint);

    if (opts.hasEyelids) {
      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        jewelMat(0x7e22ce, 0x9333ea, 0.25)
      );
      lid.rotation.z = -0.25;
      lid.name = side === -1 ? "leftLid" : "rightLid";
      eyeUnit.add(lid);
    }

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.088), browMat);
    brow.position.set(0.044, 0.066, 0);
    if (opts.browStyle === "angry") {
      brow.rotation.x = side * 0.36;
      brow.position.y = 0.056;
    } else if (opts.browStyle === "sly") {
      brow.rotation.x = side * 0.28;
    } else if (opts.browStyle === "heroic") {
      brow.rotation.x = side * 0.18;
    } else if (opts.browStyle === "sleepy") {
      brow.rotation.x = -side * 0.16;
      brow.position.y = 0.058;
    } else if (opts.browStyle === "cheerful") {
      brow.rotation.x = -side * 0.14;
      brow.position.y = 0.072;
    }
    eyeUnit.add(brow);

    face.add(eyeUnit);
  }

  return face;
}

export function buildDefender3DMesh(type: Defender3DType, level = 1): THREE.Group {
  const root = new THREE.Group();

  const palette: Record<Defender3DType, { hull: number; neon: number; accent: number }> = {
    torch: { hull: 0xf59e0b, neon: 0xfbbf24, accent: 0xfef08a },
    salawat: { hull: 0x10b981, neon: 0x34d399, accent: 0xa7f3d0 },
    shield: { hull: 0x0ea5e9, neon: 0x38bdf8, accent: 0xbae6fd },
    lightning: { hull: 0x8b5cf6, neon: 0xa78bfa, accent: 0xf0abfc },
    ilm: { hull: 0x06b6d4, neon: 0x22d3ee, accent: 0xfde047 },
    taqwa: { hull: 0x059669, neon: 0x10b981, accent: 0x6ee7b7 },
    isar: { hull: 0xf97316, neon: 0xfb923c, accent: 0xfde047 },
  };
  const pal = palette[type];

  const padGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.045, 8);
  const pad = new THREE.Mesh(padGeo, jewelMat(0x047857, pal.neon, 0.25));
  pad.position.y = 0.022;
  pad.add(goldenEdge(padGeo, 0xfde047, 0.85));
  root.add(pad);

  const groundAura = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 1.06),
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
    const bowlGeo = new THREE.CylinderGeometry(0.32, 0.2, 0.24, 10);
    const bowl = new THREE.Mesh(bowlGeo, jewelMat(0x0ea5e9, 0x38bdf8, 0.32));
    bowl.position.y = 0.16;
    bowl.add(goldenEdge(bowlGeo, 0xfde047));
    rig.add(bowl);

    const face = createExpressiveFace({
      irisColor: 0x059669,
      eyeScale: 0.92,
      spacing: 0.095,
      browStyle: "cheerful",
      browColor: 0xfef08a,
    });
    face.rotation.y = Math.PI;
    face.position.set(-0.27, 0.18, 0);
    rig.add(face);

    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 0.3;
    lotusGroup.name = "lotusFlower";
    const petalMat = jewelMat(0xfbbf24, 0xfde047, 0.45);
    for (let i = 0; i < 8; i++) {
      const pPivot = new THREE.Group();
      pPivot.rotation.y = (i * Math.PI * 2) / 8;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 6), petalMat);
      petal.position.set(0.11, 0.08, 0);
      petal.rotation.z = -0.65;
      pPivot.add(petal);
      lotusGroup.add(pPivot);
    }
    const emeraldGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
    );
    emeraldGem.position.y = 0.14;
    emeraldGem.name = "coreCrystal";
    lotusGroup.add(emeraldGem);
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
    const lvlRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.016, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    lvlRing.rotation.x = Math.PI / 2;
    lvlRing.position.y = 0.03;
    root.add(lvlRing);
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
  const rig = mesh.getObjectByName("neonRig");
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

  const cannon = rig.getObjectByName("cannonBarrel");
  if (cannon) {
    cannon.position.x = -0.14 + (recoil > 0 ? Math.sin(recoil * Math.PI) * 0.15 : 0);
  }

  const flame = rig.getObjectByName("torchFlame");
  if (flame) {
    const shootBoost = recoil > 0 ? 1 + Math.sin(recoil * Math.PI) * 0.65 : 1;
    flame.scale.set(
      (0.92 + Math.sin(time * 16 + phaseSeed) * 0.14) * shootBoost,
      (0.88 + Math.cos(time * 20 + phaseSeed) * 0.22) * shootBoost,
      (0.92 + Math.sin(time * 16 + phaseSeed) * 0.14) * shootBoost
    );
  }

  const lotus = rig.getObjectByName("lotusFlower");
  if (lotus) {
    lotus.rotation.y += dt * 0.8;
    const bloom = 0.94 + Math.sin(time * 2.8 + phaseSeed) * 0.08;
    lotus.scale.set(bloom, 1, bloom);
  }

  const openBook = rig.getObjectByName("openBook");
  if (openBook) {
    const lp = openBook.getObjectByName("leftPage");
    const rp = openBook.getObjectByName("rightPage");
    const flap = Math.sin(time * 4.2 + phaseSeed) * 0.18;
    if (lp) lp.rotation.x = 0.28 + flap;
    if (rp) rp.rotation.x = -0.28 - flap;
  }

  const fuseSpark = rig.getObjectByName("fuseSpark");
  if (fuseSpark) {
    fuseSpark.rotation.y += dt * 8;
    fuseSpark.scale.setScalar(0.85 + Math.sin(time * 25) * 0.35);
  }

  const core = rig.getObjectByName("coreCrystal");
  if (core) {
    core.rotation.y += dt * 2.4;
  }
  const spinRing = rig.getObjectByName("spinRing");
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
    new THREE.RingGeometry(isHeavy ? 0.32 : 0.24, isHeavy ? 0.4 : 0.31, 16),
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
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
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
    const chubbyGeo = new THREE.SphereGeometry(0.29, 14, 12);
    const chubby = new THREE.Mesh(chubbyGeo, jewelMat(0x8b5cf6, 0xa855f7, 0.32));
    chubby.scale.set(0.95, 1.08, 1.05);
    chubby.position.y = 0.28;
    chubby.add(goldenEdge(chubbyGeo, 0xfde047, 0.65));
    chubby.name = "enemyCoreMesh";
    body.add(chubby);

    const face = createExpressiveFace({
      irisColor: 0x7e22ce,
      eyeScale: 1.08,
      spacing: 0.088,
      browStyle: "sleepy",
      browColor: 0xfde047,
      hasEyelids: true,
    });
    face.position.set(0.24, 0.32, 0);
    body.add(face);

    const capGroup = new THREE.Group();
    capGroup.position.set(-0.02, 0.54, 0);
    capGroup.name = "sleepCap";
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.032, 8, 20),
      jewelMat(0xd97706, 0xf59e0b, 0.35)
    );
    rim.rotation.x = Math.PI / 2;
    const cone1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.21, 0.34, 12),
      jewelMat(0x7e22ce, 0x9333ea, 0.35)
    );
    cone1.position.set(-0.06, 0.14, 0);
    cone1.rotation.z = 0.42;
    const pom = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    pom.position.set(-0.22, 0.24, 0);
    pom.name = "capPom";
    capGroup.add(rim, cone1, pom);
    body.add(capGroup);

    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.14, 0.24, 0.24);
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 10),
      jewelMat(0x9333ea, 0xa855f7, 0.35)
    );
    hand.position.x = 0.12;
    frontArm.add(hand);
    body.add(frontArm);
  } else if (kind === "tardid") {
    const cloakGeo = new THREE.ConeGeometry(0.27, 0.64, 8);
    const cloak = new THREE.Mesh(cloakGeo, jewelMat(0x4f46e5, 0x6366f1, 0.35));
    cloak.position.y = 0.32;
    cloak.add(goldenEdge(cloakGeo, 0x38bdf8, 0.85));
    cloak.name = "enemyCoreMesh";
    body.add(cloak);

    const headGeo = new THREE.SphereGeometry(0.19, 12, 12);
    const head = new THREE.Mesh(headGeo, jewelMat(0x6d28d9, 0x8b5cf6, 0.35));
    head.position.y = 0.66;
    body.add(head);

    const face = createExpressiveFace({
      irisColor: 0x06b6d4,
      eyeScale: 0.96,
      spacing: 0.075,
      browStyle: "sly",
      browColor: 0x67e8f9,
    });
    face.position.set(0.16, 0.66, 0);
    body.add(face);

    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.025, 16),
      jewelMat(0x312e81, 0x4f46e5, 0.35)
    );
    brim.position.y = 0.8;
    const hatCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.36, 10),
      jewelMat(0x4338ca, 0x6366f1, 0.4)
    );
    hatCone.position.set(-0.03, 0.97, 0);
    hatCone.rotation.z = 0.18;
    body.add(brim, hatCone);

    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.12, 0.4, 0.22);
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.025, 0.56, 8),
      jewelMat(0x92400e, 0xd97706, 0.35)
    );
    staff.position.set(0.18, -0.05, 0);
    staff.rotation.z = -0.25;
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xf0abfc })
    );
    lantern.position.set(0.28, 0.16, 0);
    lantern.name = "lanternOrb";
    frontArm.add(staff, lantern);
    body.add(frontArm);
  } else if (kind === "naomidi") {
    const torsoGeo = new THREE.DodecahedronGeometry(0.36, 0);
    const torso = new THREE.Mesh(torsoGeo, jewelMat(0x475569, 0xf97316, 0.38));
    torso.scale.set(0.95, 1.15, 1.18);
    torso.position.y = 0.38;
    torso.add(goldenEdge(torsoGeo, 0xfdba74, 0.9));
    torso.name = "enemyCoreMesh";
    body.add(torso);

    for (const zSide of [-0.36, 0.36]) {
      const pauldronGeo = new THREE.SphereGeometry(0.18, 10, 8);
      const pauldron = new THREE.Mesh(pauldronGeo, jewelMat(0x64748b, 0xd97706, 0.35));
      pauldron.position.set(0, 0.6, zSide);
      pauldron.add(goldenEdge(pauldronGeo, 0xfacc15));
      body.add(pauldron);
    }

    const headGeo = new THREE.BoxGeometry(0.28, 0.26, 0.3);
    const head = new THREE.Mesh(headGeo, jewelMat(0x334155, 0xea580c, 0.35));
    head.position.set(0.08, 0.76, 0);
    head.add(goldenEdge(headGeo, 0xfdba74));
    body.add(head);

    const face = createExpressiveFace({
      irisColor: 0xf97316,
      eyeScale: 0.96,
      spacing: 0.085,
      browStyle: "angry",
      browColor: 0xfdba74,
    });
    face.position.set(0.21, 0.77, 0);
    body.add(face);

    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.14, 0.46, 0.36);
    const clubGeo = new THREE.CylinderGeometry(0.1, 0.045, 0.56, 7);
    const club = new THREE.Mesh(clubGeo, jewelMat(0x334155, 0xf97316, 0.4));
    club.position.set(0.24, -0.05, 0);
    club.rotation.z = -1.1;
    club.add(goldenEdge(clubGeo, 0xfdba74));
    frontArm.add(club);
    body.add(frontArm);
  } else {
    const armorGeo = new THREE.CylinderGeometry(0.24, 0.32, 0.64, 8);
    const armor = new THREE.Mesh(armorGeo, jewelMat(0xe11d48, 0xf43f5e, 0.38));
    armor.position.y = 0.34;
    armor.add(goldenEdge(armorGeo, 0xfacc15, 0.95));
    armor.name = "enemyCoreMesh";
    body.add(armor);

    const capeGeo = new THREE.BoxGeometry(0.05, 0.62, 0.46);
    const cape = new THREE.Mesh(capeGeo, jewelMat(0xbe123c, 0xe11d48, 0.35));
    cape.position.set(-0.28, 0.34, 0);
    cape.rotation.z = 0.28;
    cape.name = "royalCape";
    body.add(cape);

    const helmGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.28, 10);
    const helm = new THREE.Mesh(helmGeo, jewelMat(0x312e81, 0xf43f5e, 0.35));
    helm.position.y = 0.78;
    helm.add(goldenEdge(helmGeo, 0xfacc15));
    body.add(helm);

    const crownGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.14, 8);
    const crown = new THREE.Mesh(crownGeo, jewelMat(0xf59e0b, 0xfacc15, 0.52));
    crown.position.y = 0.97;
    crown.add(goldenEdge(crownGeo, 0xfef9c3));
    body.add(crown);

    const face = createExpressiveFace({
      irisColor: 0xf59e0b,
      eyeScale: 1.0,
      spacing: 0.08,
      browStyle: "angry",
      browColor: 0xfde047,
    });
    face.position.set(0.19, 0.78, 0);
    body.add(face);

    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.14, 0.44, 0.28);
    const bladeGeo = new THREE.BoxGeometry(0.62, 0.08, 0.04);
    const blade = new THREE.Mesh(bladeGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    blade.position.set(0.32, 0.06, 0);
    blade.rotation.z = 0.35;
    frontArm.add(blade);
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
  const color = kind === "boss" ? 0x38bdf8 : kind === "naomidi" ? 0xfdba74 : 0xf0abfc;
  const shard = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshBasicMaterial({ color })
  );
  g.add(shard);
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

  const platformGeo = new THREE.BoxGeometry(1.75, 0.24, lanesCount + 0.85);
  const platform = new THREE.Mesh(platformGeo, jewelMat(0x10b981, 0x34d399, 0.32));
  platform.position.y = 0.12;
  platform.add(goldenEdge(platformGeo, 0xfde047, 0.92));
  citadel.add(platform);

  const stepGeo = new THREE.CylinderGeometry(0.92, 1.05, 0.14, 8);
  const step = new THREE.Mesh(stepGeo, jewelMat(0x0ea5e9, 0x38bdf8, 0.35));
  step.position.y = 0.3;
  step.add(goldenEdge(stepGeo, 0xfacc15, 0.9));
  citadel.add(step);

  const domeGeo = new THREE.SphereGeometry(0.76, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const dome = new THREE.Mesh(domeGeo, jewelMat(0x38bdf8, 0x7dd3fc, 0.42));
  dome.position.y = 0.78;
  dome.add(goldenEdge(domeGeo, 0xfde047, 0.85));
  citadel.add(dome);

  const drumGeo = new THREE.CylinderGeometry(0.74, 0.78, 0.46, 8);
  const drum = new THREE.Mesh(drumGeo, jewelMat(0x059669, 0x10b981, 0.35));
  drum.position.y = 0.58;
  drum.add(goldenEdge(drumGeo, 0xfacc15, 0.85));
  citadel.add(drum);

  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.022, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 1.15;
  citadel.add(haloRing);

  const doorway = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.52, 0.38),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  doorway.position.set(-0.68, 0.54, 0);
  citadel.add(doorway);

  for (const zSide of [-0.95, 0.95]) {
    const minGeo = new THREE.CylinderGeometry(0.09, 0.13, 1.65, 8);
    const minaret = new THREE.Mesh(minGeo, jewelMat(0x0284c7, 0x38bdf8, 0.38));
    minaret.position.set(-0.15, 0.95, zSide);
    minaret.add(goldenEdge(minGeo, 0xfde047, 0.9));
    citadel.add(minaret);

    const finial = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    finial.position.set(-0.15, 1.92, zSide);
    citadel.add(finial);
  }

  const spire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  spire.position.y = 1.78;
  spire.name = "flag";
  citadel.add(spire);

  return citadel;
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

  // جویبار آبی زلال و شاد در حاشیه باغ
  for (const zStream of [-(zHalf + 1.15), zHalf + 1.15]) {
    const streamGeo = new THREE.BoxGeometry(18, 0.04, 0.62);
    const stream = new THREE.Mesh(streamGeo, jewelMat(0x38bdf8, 0x7dd3fc, 0.42, 0.94));
    stream.position.set(0.5, 0.01, zStream);
    stream.add(goldenEdge(streamGeo, 0xfef08a, 0.75));
    env.add(stream);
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

  // کوه‌های فیروزه‌ای و آبی روشن با قله‌های برفی سفید
  const mountainSpecs: Array<[number, number, number, number]> = [
    [-7.5, -10.5, 2.4, 3.8],
    [-3.6, -11.8, 2.9, 4.9],
    [0.8, -12.4, 3.2, 5.4],
    [5.2, -11.5, 2.7, 4.5],
    [8.8, -10.2, 2.3, 3.6],
  ];
  for (const [mx, mz, mr, mh] of mountainSpecs) {
    const mGeo = new THREE.ConeGeometry(mr, mh, 6);
    const mountain = new THREE.Mesh(mGeo, jewelMat(0x3b82f6, 0x60a5fa, 0.24));
    mountain.position.set(mx, mh * 0.45, mz);
    mountain.rotation.y = mx * 0.3;
    mountain.add(goldenEdge(mGeo, 0xbae6fd, 0.75));
    env.add(mountain);

    const snowGeo = new THREE.ConeGeometry(mr * 0.35, mh * 0.35, 6);
    const snowCap = new THREE.Mesh(snowGeo, new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    snowCap.position.set(mx, mh * 0.77, mz);
    snowCap.rotation.y = mx * 0.3;
    env.add(snowCap);
  }

  // گنبدها و رواق‌های فیروزه‌ای روشن افق
  for (const [dx, dz, sc] of [
    [-5.8, -7.8, 0.9],
    [0.4, -8.4, 1.15],
    [6.2, -7.8, 0.9],
  ]) {
    const shrine = new THREE.Group();
    shrine.position.set(dx, 0, dz);
    shrine.scale.setScalar(sc);

    const hallGeo = new THREE.BoxGeometry(1.8, 0.9, 1.1);
    const hall = new THREE.Mesh(hallGeo, jewelMat(0x0ea5e9, 0x38bdf8, 0.3));
    hall.position.y = 0.45;
    hall.add(goldenEdge(hallGeo, 0xfde047, 0.8));
    shrine.add(hall);

    const sDomeGeo = new THREE.SphereGeometry(0.65, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const sDome = new THREE.Mesh(sDomeGeo, jewelMat(0x38bdf8, 0x7dd3fc, 0.4));
    sDome.position.y = 0.9;
    sDome.add(goldenEdge(sDomeGeo, 0xfacc15, 0.85));
    shrine.add(sDome);

    env.add(shrine);
  }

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

  return env;
}

export function updateSanctuaryEnv3D(env: THREE.Group | undefined, time: number, dt: number) {
  if (!env) return;

  const sun = env.getObjectByName("dawnShamsaSun");
  if (sun) {
    const r1 = sun.getObjectByName("shamsaRing1");
    if (r1) r1.rotation.z += dt * 0.32;
  }

  const clouds = env.getObjectByName("joyfulClouds");
  if (clouds) {
    for (const c of clouds.children) {
      c.position.x += dt * 0.14;
      if (c.position.x > 10.5) c.position.x = -10.5;
    }
  }

  const motes = env.getObjectByName("ascendingLightMotes");
  if (motes) {
    for (const child of motes.children) {
      const spd = (child.userData.speed as number) || 0.3;
      const ph = (child.userData.phase as number) || 0;
      child.position.y += dt * spd;
      child.position.x += Math.sin(time * 1.5 + ph) * dt * 0.15;
      child.rotation.y += dt * 2.0;
      if (child.position.y > 4.4) {
        child.position.y = 0.2;
      }
    }
  }
}

// پرتابه نیزه نور خورشیدی پرقدرت و جذاب برای مناره نور و برج‌ها
export function buildProjectile3DMesh(
  variant: "amber" | "cyan" | "super" | "ilm"
): THREE.Group {
  const group = new THREE.Group();
  const radialTex = getRadialGlowTex();

  const mainColor =
    variant === "super"
      ? 0x38bdf8
      : variant === "ilm"
      ? 0x06b6d4
      : variant === "cyan"
      ? 0xc084fc
      : 0xf59e0b;

  const coreColor =
    variant === "amber" || variant === "super" ? 0xfef08a : 0xffffff;

  // ۱. بدنه کشیده نیزه لیزری نورانی (رو به چپ -X)
  const beamLen = variant === "super" ? 0.72 : 0.54;
  const beamRadius = variant === "super" ? 0.065 : 0.045;
  const lanceShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(beamRadius * 0.45, beamRadius, beamLen, 10),
    new THREE.MeshBasicMaterial({ color: coreColor })
  );
  lanceShaft.rotation.z = Math.PI / 2;
  group.add(lanceShaft);

  // ۲. نوک الماسی درخشان نیزه نور
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(beamRadius * 1.85, 0.24, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  tip.rotation.z = Math.PI / 2;
  tip.position.x = -beamLen * 0.5 - 0.08;
  group.add(tip);

  // ۳. هاله درخشش اطراف نوک نیزه
  const headGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex || undefined,
      color: mainColor,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  headGlow.scale.set(variant === "super" ? 0.78 : 0.56, variant === "super" ? 0.78 : 0.56, 1);
  headGlow.position.x = -beamLen * 0.35;
  group.add(headGlow);

  // ۴. حلقه انرژی چرخان دور نیزه نور
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(variant === "super" ? 0.22 : 0.16, 0.02, 8, 20),
    new THREE.MeshBasicMaterial({
      color: mainColor,
      transparent: true,
      opacity: 0.92,
    })
  );
  ring.rotation.y = Math.PI / 2;
  ring.name = "energyRing";
  group.add(ring);

  // ۵. دنباله ستاره‌ای درخشان پشت پرتابه
  for (let t = 1; t <= 5; t++) {
    const trail = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085 - t * 0.013, 0),
      new THREE.MeshBasicMaterial({
        color: t % 2 === 0 ? coreColor : mainColor,
        transparent: true,
        opacity: 0.78 - t * 0.13,
      })
    );
    trail.position.x = beamLen * 0.4 + t * 0.13;
    group.add(trail);
  }

  return group;
}

// جرقه انفجار نور در دهانه لوله مناره نور هنگام شلیک (Muzzle Flash)
export function buildMuzzleFlash3DMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const radialTex = getRadialGlowTex();

  const flashSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex || undefined,
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flashSprite.scale.set(0.68, 0.68, 1);
  g.add(flashSprite);

  const starCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  g.add(starCore);

  return g;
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
    new THREE.SphereGeometry(0.45, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  group.add(hitSphere);

  return group;
}