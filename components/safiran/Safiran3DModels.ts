import * as THREE from "three";

export type Defender3DType = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";
export type Enemy3DType = "ghofl" | "tardid" | "naomidi" | "boss";

// ساخت متریال استاندارد با سایه‌روشن نرم
const mat = (color: number, roughness = 0.45, metalness = 0.1, emissive = 0x000000, emissiveIntensity = 0) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });

export function buildDefender3DMesh(type: Defender3DType, level = 1): THREE.Group {
  const root = new THREE.Group();

  // پایه برگ‌دار سبز چهارپر زیر هر نیرو (الهام از گیاهان PvZ)
  const leafMat = mat(0x16a34a, 0.55);
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), leafMat);
    leaf.scale.set(1.4, 0.22, 0.75);
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    leaf.position.set(Math.cos(ang) * 0.26, 0.05, Math.sin(ang) * 0.26);
    leaf.rotation.y = -ang;
    leaf.receiveShadow = true;
    root.add(leaf);
  }

  if (type === "torch") {
    // پایه سنگی پله‌ای
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 16), mat(0xb45309, 0.6, 0.2));
    plinth.position.y = 0.12;
    plinth.castShadow = true;
    root.add(plinth);

    // بدنه استوانه‌ای مناره
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 16), mat(0xfef3c7, 0.4));
    shaft.position.y = 0.52;
    shaft.castShadow = true;
    root.add(shaft);

    // نوار کاشی فیروزه‌ای
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.12, 16), mat(0x0284c7, 0.3, 0.3));
    band.position.y = 0.72;
    root.add(band);

    // بالکن طلایی
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.12, 16), mat(0xf59e0b, 0.3, 0.6));
    rim.position.y = 0.86;
    rim.castShadow = true;
    root.add(rim);

    // لوله پرتاب نور رو به چپ (-X)
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.28, 12), mat(0xd97706, 0.35, 0.5));
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(-0.26, 0.68, 0);
    nozzle.castShadow = true;
    root.add(nozzle);

    // چشم‌های زنده
    const eyeMat = mat(0xffffff, 0.2);
    const pupilMat = mat(0x0f172a, 0.2);
    for (const zOff of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), eyeMat);
      eye.position.set(-0.22, 0.54, zOff);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), pupilMat);
      pupil.position.set(-0.27, 0.54, zOff);
      root.add(eye, pupil);
    }

    // شعله نورانی درخشان بالای مناره
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.42, 14),
      mat(0xfacc15, 0.2, 0, 0xf97316, 0.95)
    );
    flame.position.y = 1.12;
    flame.name = "flame";
    root.add(flame);
  } else if (type === "salawat") {
    // حوضچه مرمرین فیروزه‌ای
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.2, 20), mat(0x0d9488, 0.35, 0.2));
    basin.position.y = 0.12;
    basin.castShadow = true;
    root.add(basin);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20),
      mat(0x38bdf8, 0.15, 0.1, 0x0284c7, 0.4)
    );
    water.position.y = 0.21;
    root.add(water);

    // گل نیلوفر خورشیدی و گوی زمردی
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 10), mat(0x15803d, 0.6));
    stem.position.y = 0.44;
    root.add(stem);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.75;
    headGroup.name = "orb";

    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 16),
      mat(0x10b981, 0.25, 0.1, 0x059669, 0.55)
    );
    headGroup.add(center);

    const petalMat = mat(0xfacc15, 0.35, 0.2, 0xf59e0b, 0.3);
    for (let p = 0; p < 10; p++) {
      const ang = (p * Math.PI * 2) / 10;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), petalMat);
      petal.position.set(0, Math.sin(ang) * 0.26, Math.cos(ang) * 0.26);
      headGroup.add(petal);
    }
    root.add(headGroup);
  } else if (type === "shield") {
    // سپر سلطنتی سه‌بعدی ضخیم
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.92, 0.72),
      mat(0xf59e0b, 0.3, 0.65)
    );
    frame.position.y = 0.5;
    frame.castShadow = true;
    root.add(frame);

    const face = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.74, 0.56),
      mat(0x0284c7, 0.25, 0.3)
    );
    face.position.y = 0.5;
    root.add(face);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      mat(0xfef08a, 0.15, 0.4, 0xfacc15, 0.6)
    );
    gem.position.set(-0.15, 0.52, 0);
    root.add(gem);
  } else if (type === "lightning") {
    // برج کریستالی دوشاخه صاعقه امید
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.75, 8), mat(0x6b21a8, 0.3, 0.4));
    base.position.y = 0.4;
    base.castShadow = true;
    root.add(base);

    for (const zOff of [-0.14, 0.14]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 8), mat(0x9333ea, 0.3, 0.4));
      horn.position.set(0, 0.88, zOff);
      root.add(horn);
    }

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 16),
      mat(0xf0abfc, 0.1, 0, 0xc084fc, 1.1)
    );
    orb.position.y = 1.05;
    orb.name = "orb";
    root.add(orb);
  } else if (type === "ilm") {
    // محراب علم با ۳ گوی دانش
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 0.68), mat(0x0369a1, 0.35, 0.3));
    arch.position.y = 0.46;
    arch.castShadow = true;
    root.add(arch);

    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.1, 0.42),
      mat(0xfef9c3, 0.3, 0, 0xfde047, 0.4)
    );
    book.position.set(-0.14, 0.56, 0);
    book.rotation.z = 0.35;
    root.add(book);

    for (const zOff of [-0.24, 0, 0.24]) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 12),
        mat(0xfde047, 0.2, 0, 0xf59e0b, 0.85)
      );
      orb.position.set(-0.08, 1.02, zOff);
      root.add(orb);
    }
  } else if (type === "taqwa") {
    // حصار تقوا: منشورهای کریستالی زمردی
    const specs = [
      { z: -0.22, h: 0.62, r: 0.11 },
      { z: 0.22, h: 0.62, r: 0.11 },
      { z: 0, h: 0.88, r: 0.15 },
    ];
    for (const sp of specs) {
      const crystal = new THREE.Mesh(
        new THREE.ConeGeometry(sp.r, sp.h, 6),
        mat(0x10b981, 0.2, 0.2, 0x059669, 0.6)
      );
      crystal.position.set(0, sp.h * 0.5 + 0.05, sp.z);
      crystal.castShadow = true;
      root.add(crystal);
    }
  } else {
    // نخل ایثار: گوی خورشیدی آماده انفجار
    const bomb = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 18, 18),
      mat(0xf97316, 0.25, 0.2, 0xea580c, 0.9)
    );
    bomb.position.y = 0.42;
    bomb.name = "orb";
    bomb.castShadow = true;
    root.add(bomb);
  }

  // نشانگر ستاره ارتقا برای سطوح بالاتر
  if (level > 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.03, 8, 24),
      mat(0xfacc15, 0.2, 0.8, 0xf59e0b, 0.5)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);
  }

  return root;
}

export function buildEnemy3DMesh(kind: Enemy3DType): THREE.Group {
  const root = new THREE.Group();

  // پاها
  const footMat = mat(kind === "boss" ? 0x4c0519 : kind === "naomidi" ? 0x1e293b : 0xe11d48, 0.5);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.15), footMat);
  leftLeg.position.set(0, 0.14, 0.13);
  leftLeg.name = "leftLeg";
  leftLeg.castShadow = true;

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.15), footMat);
  rightLeg.position.set(0, 0.14, -0.13);
  rightLeg.name = "rightLeg";
  rightLeg.castShadow = true;
  root.add(leftLeg, rightLeg);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.3;
  bodyGroup.name = "body";

  if (kind === "ghofl") {
    // تنه با لباس‌خواب بنفش
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 8, 14), mat(0x7e22ce, 0.55));
    torso.position.y = 0.24;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // سر
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), mat(0xd8b4fe, 0.45));
    head.position.y = 0.62;
    head.castShadow = true;
    bodyGroup.add(head);

    // شب‌کلاه خواب‌آلود
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 12), mat(0x4c1d95, 0.5));
    hat.position.set(-0.14, 0.84, 0);
    hat.rotation.z = 0.55;
    bodyGroup.add(hat);

    // چشم‌ها (نگاه به راست +X)
    for (const zOff of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat(0xffffff, 0.2));
      eye.position.set(0.2, 0.64, zOff);
      bodyGroup.add(eye);
    }

    // دست عقب و دست جلو (دست جلو در ۵۰٪ جان قطع می‌شود)
    const backArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 8), mat(0x9333ea, 0.5));
    backArm.rotation.z = -Math.PI / 2.2;
    backArm.position.set(0.18, 0.36, -0.25);
    bodyGroup.add(backArm);

    const frontArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 6, 8), mat(0xc084fc, 0.5));
    frontArm.rotation.z = -Math.PI / 2.2;
    frontArm.position.set(0.2, 0.36, 0.25);
    frontArm.name = "frontArm";
    bodyGroup.add(frontArm);
  } else if (kind === "tardid") {
    // قبای جادوگری چابک
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 14), mat(0x6d28d9, 0.45));
    robe.position.y = 0.32;
    robe.castShadow = true;
    bodyGroup.add(robe);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), mat(0xede9fe, 0.4));
    head.position.y = 0.72;
    bodyGroup.add(head);

    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 12), mat(0x1e1b4b, 0.4));
    hat.position.y = 0.98;
    bodyGroup.add(hat);

    // دست جلو و فانوس بنفش
    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.22, 0.45, 0.22);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      mat(0xf0abfc, 0.2, 0, 0xd946ef, 0.95)
    );
    frontArm.add(lantern);
    bodyGroup.add(frontArm);
  } else if (kind === "naomidi") {
    // غول سنگی چهارشانه با گرز سنگی
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.66), mat(0x475569, 0.75, 0.2));
    chest.position.y = 0.35;
    chest.castShadow = true;
    bodyGroup.add(chest);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.34), mat(0x64748b, 0.7));
    head.position.set(0.08, 0.76, 0);
    bodyGroup.add(head);

    // بازوی سنگی و گرز
    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.24, 0.36, 0.38);
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.58, 10), mat(0x1e293b, 0.6));
    club.rotation.z = -0.35;
    frontArm.add(club);
    bodyGroup.add(frontArm);
  } else {
    // فرمانده سپاه تاریکی با زره سلطنتی، تاج طلایی و شمشیر
    const armor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.75, 0.72), mat(0xbe123c, 0.35, 0.55));
    armor.position.y = 0.4;
    armor.castShadow = true;
    bodyGroup.add(armor);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), mat(0x881337, 0.4, 0.4));
    head.position.y = 0.88;
    bodyGroup.add(head);

    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.16, 8),
      mat(0xfacc15, 0.2, 0.85, 0xf59e0b, 0.4)
    );
    crown.position.y = 1.12;
    bodyGroup.add(crown);

    const frontArm = new THREE.Group();
    frontArm.name = "frontArm";
    frontArm.position.set(0.28, 0.45, 0.4);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.12), mat(0xf8fafc, 0.15, 0.9));
    sword.rotation.z = -0.45;
    frontArm.add(sword);
    bodyGroup.add(frontArm);
  }

  root.add(bodyGroup);
  return root;
}

export function buildTawbahArrow3DMesh(): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.62, 10),
    mat(0xfde047, 0.25, 0.7, 0xf59e0b, 0.5)
  );
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.24, 8),
    mat(0x38bdf8, 0.15, 0.5, 0x0284c7, 0.8)
  );
  tip.rotation.z = Math.PI / 2;
  tip.position.x = -0.36;
  g.add(tip);

  return g;
}

export function buildTentCitadel3DMesh(lanesCount: number): THREE.Group {
  const citadel = new THREE.Group();

  // سکوی مرمرین فیروزه‌ای-طلایی
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.28, lanesCount + 0.5),
    mat(0x059669, 0.35, 0.2)
  );
  platform.position.y = 0.14;
  platform.receiveShadow = true;
  citadel.add(platform);

  // پله‌های دایره‌ای طلایی
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.12, 24), mat(0xfef3c7, 0.3));
  step1.position.y = 0.32;
  citadel.add(step1);

  // بدنه مخروطی خیمه نور با نوار طلایی
  const tentBody = new THREE.Mesh(
    new THREE.ConeGeometry(0.78, 1.55, 16),
    mat(0x10b981, 0.3, 0.15, 0x059669, 0.25)
  );
  tentBody.position.y = 1.12;
  tentBody.castShadow = true;
  citadel.add(tentBody);

  const goldBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.045, 10, 24),
    mat(0xfacc15, 0.2, 0.8, 0xf59e0b, 0.45)
  );
  goldBand.rotation.x = Math.PI / 2;
  goldBand.position.y = 1.02;
  citadel.add(goldBand);

  // درگاه نورانی رو به میدان نبرد (-X)
  const doorway = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.44, 0.3),
    mat(0xfffbeb, 0.1, 0, 0xfde047, 1.2)
  );
  doorway.position.set(-0.56, 0.56, 0);
  citadel.add(doorway);

  // دو ستون مشعل‌دار در دو طرف خیمه
  for (const zSide of [-0.68, 0.68]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.72, 12), mat(0x0284c7, 0.3, 0.4));
    pillar.position.set(-0.45, 0.62, zSide);
    citadel.add(pillar);

    const torchFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      mat(0xfef08a, 0.1, 0, 0xf59e0b, 1.2)
    );
    torchFlame.position.set(-0.45, 1.04, zSide);
    citadel.add(torchFlame);
  }

  // علم و پرچم طلایی بر فراز خیمه
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), mat(0xfde047, 0.2, 0.8));
  pole.position.y = 2.1;
  citadel.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.22, 0.03),
    mat(0xf59e0b, 0.3, 0.4, 0xfbbf24, 0.4)
  );
  flag.position.set(0.2, 2.24, 0);
  flag.name = "flag";
  citadel.add(flag);

  return citadel;
}