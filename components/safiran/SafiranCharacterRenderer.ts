export type RenderPoint = { x: number; y: number; scale: number };
export type DefenderKind = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";

const DEFENDER_NAMES: Record<DefenderKind, string> = {
  torch: "مناره نور",
  salawat: "چشمه صلوات",
  shield: "دژ صبر",
  lightning: "صاعقه امید",
  ilm: "محراب علم",
  taqwa: "حصار تقوا",
  isar: "نخل ایثار",
};

const ENEMY_DEFAULT_NAMES: Record<"ghofl" | "tardid" | "naomidi" | "boss", string> = {
  ghofl: "سایه غفلت",
  tardid: "شبح تردید",
  naomidi: "غول ناامیدی",
  boss: "فرمانده تاریکی",
};

function drawNamePill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  sc: number,
  accentColor: string,
  textColor = "#f8fafc"
) {
  const uiFont =
    typeof document !== "undefined"
      ? getComputedStyle(document.body).fontFamily || "sans-serif"
      : "sans-serif";
  const fontSize = Math.max(8, Math.round(8.5 * sc));
  ctx.font = `700 ${fontSize}px ${uiFont}`;
  const textW = ctx.measureText(text).width;
  const padX = 5 * sc;
  const boxW = textW + padX * 2;
  const boxH = fontSize + 4 * sc;

  ctx.fillStyle = "rgba(10, 15, 30, 0.84)";
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 4 * sc);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
  ctx.textBaseline = "alphabetic";
}

function drawGroundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  const grad = ctx.createRadialGradient(x + 2, y + 1, 1, x + 2, y + 1, rx * 1.15);
  grad.addColorStop(0, "rgba(4, 24, 14, 0.55)");
  grad.addColorStop(0.65, "rgba(4, 24, 14, 0.25)");
  grad.addColorStop(1, "rgba(4, 24, 14, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 1, rx * 1.15, ry * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
}

// پایه برگ‌دار چهارپر با رگبرگ و خط دور ظریف (الهام از گیاهان PvZ)
function drawLeafyRosette(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number, time: number, seed = 0) {
  const sway = Math.sin(time * 2.5 + seed) * 0.06;
  const leaves = [
    { ang: -0.35 + sway, rx: 13, ry: 5.5, ox: -10, oy: 1 },
    { ang: 0.35 - sway, rx: 13, ry: 5.5, ox: 10, oy: 1 },
    { ang: -0.75 + sway, rx: 10, ry: 4.5, ox: -7, oy: -2 },
    { ang: 0.75 - sway, rx: 10, ry: 4.5, ox: 7, oy: -2 },
  ];

  for (const lf of leaves) {
    ctx.save();
    ctx.translate(x + lf.ox * sc, y + lf.oy * sc);
    ctx.rotate(lf.ang);

    const g = ctx.createLinearGradient(-lf.rx * sc, 0, lf.rx * sc, 0);
    g.addColorStop(0, "#15803d");
    g.addColorStop(0.5, "#22c55e");
    g.addColorStop(1, "#14532d");
    ctx.fillStyle = g;
    ctx.strokeStyle = "#052e16";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.rx * sc, lf.ry * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // رگبرگ مرکزی
    ctx.strokeStyle = "rgba(187, 247, 208, 0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-lf.rx * 0.6 * sc, 0);
    ctx.lineTo(lf.rx * 0.6 * sc, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawExpressiveEyes(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  y: number,
  rLeft: number,
  rRight: number,
  lookDirX = -1,
  angry = false
) {
  const eyes = [
    { cx: leftX, r: rLeft },
    { cx: rightX, r: rRight },
  ];
  for (const e of eyes) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(e.cx, y, e.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(e.cx + lookDirX * e.r * 0.28, y + 0.3, e.r * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // بازتاب نور سفید در مردمک
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(e.cx + lookDirX * e.r * 0.1 - e.r * 0.18, y - e.r * 0.25, e.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  if (angry) {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(leftX - rLeft * 0.8, y - rLeft * 1.15);
    ctx.lineTo(leftX + rLeft * 0.7, y - rLeft * 0.75);
    ctx.moveTo(rightX + rRight * 0.8, y - rRight * 1.15);
    ctx.lineTo(rightX - rRight * 0.7, y - rRight * 0.75);
    ctx.stroke();
  }
}

export function drawDetailedDefender(
  ctx: CanvasRenderingContext2D,
  type: DefenderKind,
  level: number,
  time: number,
  col: number,
  lane: number,
  hp: number,
  maxHp: number,
  base: RenderPoint,
  top: RenderPoint,
  recoil = 0
) {
  const sc = Math.max(0.42, base.scale);
  const hpRatio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const idleBob = Math.sin(time * 3.2 + col * 1.3 + lane) * 1.5 * sc;

  drawGroundShadow(ctx, base.x, base.y + 2 * sc, 21 * sc, 8 * sc);

  if (type === "torch") {
    drawLeafyRosette(ctx, base.x, base.y, sc, time, col + lane);
    const squash = recoil * 3 * sc;
    const headY = top.y + squash + idleBob;

    // پایه سنگی تراش‌خورده
    ctx.fillStyle = "#b45309";
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(base.x - 13 * sc, base.y - 7 * sc, 26 * sc, 8 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    // بدنه آجری کرم-طلایی مناره
    const bodyGrad = ctx.createLinearGradient(base.x - 10 * sc, 0, base.x + 10 * sc, 0);
    bodyGrad.addColorStop(0, "#fef3c7");
    bodyGrad.addColorStop(0.55, "#fde68a");
    bodyGrad.addColorStop(1, "#d97706");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(top.x - 8.5 * sc, headY);
    ctx.lineTo(top.x + 8.5 * sc, headY);
    ctx.lineTo(base.x + 10.5 * sc, base.y - 6 * sc);
    ctx.lineTo(base.x - 10.5 * sc, base.y - 6 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // بندکشی آجر و نوار کاشی فیروزه‌ای
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(top.x - 8.5 * sc, headY + 4 * sc, 17 * sc, 4 * sc);
    ctx.strokeStyle = "rgba(120, 53, 15, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(base.x - 9.5 * sc, base.y - 13 * sc);
    ctx.lineTo(base.x + 9.5 * sc, base.y - 13 * sc);
    ctx.stroke();

    // بالکن طلایی
    ctx.fillStyle = "#f59e0b";
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(top.x - 11.5 * sc, headY - 4 * sc, 23 * sc, 6 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    // دهانه شلیک شیپوری رو به چپ (مشابه Peashooter در PvZ)
    const muzzleX = top.x - 16 * sc - recoil * 2.5 * sc;
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.roundRect(muzzleX, headY - 12 * sc, 11 * sc, 9 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#451a03";
    ctx.beginPath();
    ctx.ellipse(muzzleX + 1.5 * sc, headY - 7.5 * sc, 2 * sc, 3.6 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // چشم‌های بزرگ و زنده
    drawExpressiveEyes(ctx, top.x - 4.2 * sc, top.x + 3.4 * sc, headY + 13.5 * sc, 3.8 * sc, 3.3 * sc, -1, false);

    // شعله سه‌زبانه زنده
    const flicker = Math.sin(time * 15 + col) * 2.5 * sc;
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = "#7c2d12";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(top.x, headY - 22 * sc + flicker);
    ctx.quadraticCurveTo(top.x + 10 * sc, headY - 10 * sc, top.x, headY - 3.5 * sc);
    ctx.quadraticCurveTo(top.x - 10 * sc, headY - 10 * sc, top.x, headY - 22 * sc + flicker);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.moveTo(top.x, headY - 16 * sc + flicker * 0.6);
    ctx.quadraticCurveTo(top.x + 5 * sc, headY - 9 * sc, top.x, headY - 4.5 * sc);
    ctx.quadraticCurveTo(top.x - 5 * sc, headY - 9 * sc, top.x, headY - 16 * sc + flicker * 0.6);
    ctx.fill();
  } else if (type === "salawat") {
    drawLeafyRosette(ctx, base.x, base.y, sc, time, col + 3);

    // حوضچه فیروزه‌ای تراش‌خورده
    ctx.fillStyle = "#0f766e";
    ctx.strokeStyle = "#042f2e";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - 2 * sc, 18 * sc, 7.5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#67e8f9";
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - 3 * sc, 13.5 * sc, 4.8 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // ساقه سبز ظریف به سمت گل خورشیدی
    const flowerY = top.y + 10 * sc + idleBob;
    ctx.strokeStyle = "#15803d";
    ctx.lineWidth = 3.5 * sc;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - 4 * sc);
    ctx.quadraticCurveTo(base.x + 2 * sc, (base.y + flowerY) * 0.5, base.x, flowerY);
    ctx.stroke();

    // گلبرگ‌های طلایی پرپشت (مشابه آفتابگردان PvZ)
    const petalCount = 12;
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#854d0e";
    ctx.lineWidth = 1.3;
    for (let p = 0; p < petalCount; p++) {
      const ang = time * 0.5 + (p * Math.PI * 2) / petalCount;
      const px = base.x + Math.cos(ang) * 11.5 * sc;
      const py = flowerY + Math.sin(ang) * 11.5 * sc;
      ctx.beginPath();
      ctx.arc(px, py, 4.2 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // چهره مهربان مرکز گل
    const faceGrad = ctx.createRadialGradient(base.x - 3 * sc, flowerY - 3 * sc, 1, base.x, flowerY, 10 * sc);
    faceGrad.addColorStop(0, "#6ee7b7");
    faceGrad.addColorStop(1, "#059669");
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = "#064e3b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(base.x, flowerY, 9.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawExpressiveEyes(ctx, base.x - 3.3 * sc, base.x + 3.3 * sc, flowerY - 1.5 * sc, 2.5 * sc, 2.5 * sc, 0, false);

    // لبخند گرم
    ctx.strokeStyle = "#064e3b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(base.x, flowerY + 1.2 * sc, 4.2 * sc, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (type === "shield") {
    drawLeafyRosette(ctx, base.x, base.y, sc, time, col + 7);

    // سپر سلطنتی چندلایه (مشابه Wall-nut با بافت چوب/فلز و چهره مقاوم)
    const shieldGrad = ctx.createLinearGradient(top.x - 16 * sc, top.y, base.x + 16 * sc, base.y);
    shieldGrad.addColorStop(0, "#fde047");
    shieldGrad.addColorStop(0.5, "#d97706");
    shieldGrad.addColorStop(1, "#78350f");
    ctx.fillStyle = shieldGrad;
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - 3 * sc + idleBob * 0.5);
    ctx.lineTo(top.x + 16 * sc, top.y + 6 * sc);
    ctx.lineTo(base.x + 15 * sc, base.y - 1 * sc);
    ctx.lineTo(base.x, base.y + 5 * sc);
    ctx.lineTo(base.x - 15 * sc, base.y - 1 * sc);
    ctx.lineTo(top.x - 16 * sc, top.y + 6 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const innerGrad = ctx.createLinearGradient(top.x - 11 * sc, top.y, base.x + 11 * sc, base.y);
    innerGrad.addColorStop(0, "#38bdf8");
    innerGrad.addColorStop(1, "#0369a1");
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y + 2 * sc);
    ctx.lineTo(top.x + 11.5 * sc, top.y + 9 * sc);
    ctx.lineTo(base.x + 10.5 * sc, base.y - 3 * sc);
    ctx.lineTo(base.x, base.y + 1 * sc);
    ctx.lineTo(base.x - 10.5 * sc, base.y - 3 * sc);
    ctx.lineTo(top.x - 11.5 * sc, top.y + 9 * sc);
    ctx.closePath();
    ctx.fill();

    // میخ‌پرچ‌های طلایی روی قاب سپر
    ctx.fillStyle = "#fef08a";
    for (const [rx, ry] of [
      [-12, 9],
      [12, 9],
      [-11, 21],
      [11, 21],
    ]) {
      ctx.beginPath();
      ctx.arc(top.x + rx * sc, top.y + ry * sc, 1.5 * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    const faceY = (base.y + top.y) * 0.52;
    drawExpressiveEyes(ctx, base.x - 4.5 * sc, base.x + 4.5 * sc, faceY, 3.8 * sc, 3.2 * sc, -1, false);

    // دهان مصمم و ترک‌خوردگی هنگام آسیب
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(base.x - 4 * sc, faceY + 6.5 * sc);
    ctx.quadraticCurveTo(base.x, faceY + 5 * sc, base.x + 4 * sc, faceY + 6.5 * sc);
    ctx.stroke();

    if (hpRatio < 0.65) {
      ctx.strokeStyle = "#082f49";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(top.x + 4 * sc, top.y + 8 * sc);
      ctx.lineTo(base.x + 1 * sc, faceY + 5 * sc);
      ctx.lineTo(base.x + 5 * sc, base.y - 5 * sc);
      ctx.stroke();
    }
  } else if (type === "ilm") {
    drawLeafyRosette(ctx, base.x, base.y, sc, time, col + 11);

    const archGrad = ctx.createLinearGradient(base.x - 16 * sc, 0, base.x + 16 * sc, 0);
    archGrad.addColorStop(0, "#0c4a6e");
    archGrad.addColorStop(0.5, "#0284c7");
    archGrad.addColorStop(1, "#082f49");
    ctx.fillStyle = archGrad;
    ctx.strokeStyle = "#082f49";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(base.x - 16 * sc, base.y);
    ctx.lineTo(base.x - 16 * sc, top.y + 8 * sc);
    ctx.quadraticCurveTo(top.x, top.y - 10 * sc, base.x + 16 * sc, top.y + 8 * sc);
    ctx.lineTo(base.x + 16 * sc, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(base.x - 10 * sc, base.y - 2 * sc);
    ctx.lineTo(base.x - 10 * sc, top.y + 12 * sc);
    ctx.quadraticCurveTo(top.x, top.y - 1 * sc, base.x + 10 * sc, top.y + 12 * sc);
    ctx.lineTo(base.x + 10 * sc, base.y - 2 * sc);
    ctx.closePath();
    ctx.fill();

    // کتاب دانش نورانی
    const bookY = (base.y + top.y) * 0.56;
    ctx.fillStyle = "#fef9c3";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(base.x - 11 * sc, bookY - 2 * sc);
    ctx.quadraticCurveTo(base.x - 5 * sc, bookY - 5 * sc, base.x, bookY - 2 * sc);
    ctx.quadraticCurveTo(base.x + 5 * sc, bookY - 5 * sc, base.x + 11 * sc, bookY - 2 * sc);
    ctx.lineTo(base.x + 11 * sc, bookY + 5 * sc);
    ctx.quadraticCurveTo(base.x + 5 * sc, bookY + 2 * sc, base.x, bookY + 5 * sc);
    ctx.quadraticCurveTo(base.x - 5 * sc, bookY + 2 * sc, base.x - 11 * sc, bookY + 5 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let k = -1; k <= 1; k++) {
      const gx = top.x + k * 9 * sc;
      const gy = top.y - 8 * sc + Math.sin(time * 6 + k) * 2 * sc;
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, gy, 4.2 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (type === "taqwa") {
    const pulseR = (26 + Math.sin(time * 7) * 3) * sc;
    const auraGrad = ctx.createRadialGradient(base.x, base.y - 4 * sc, 2, base.x, base.y - 4 * sc, pulseR);
    auraGrad.addColorStop(0, "rgba(52, 211, 153, 0.45)");
    auraGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - 2 * sc, pulseR * 1.2, pulseR * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    const pillars = [
      { dx: -10, h: 22, c1: "#6ee7b7", c2: "#047857" },
      { dx: 10, h: 22, c1: "#6ee7b7", c2: "#047857" },
      { dx: 0, h: 32, c1: "#fef08a", c2: "#059669" },
    ];
    for (const pl of pillars) {
      const px = base.x + pl.dx * sc;
      const py = base.y - pl.h * sc;
      const pGrad = ctx.createLinearGradient(px - 6 * sc, py, px + 6 * sc, base.y);
      pGrad.addColorStop(0, pl.c1);
      pGrad.addColorStop(1, pl.c2);
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = "#064e3b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 6 * sc, base.y - 2 * sc);
      ctx.lineTo(px - 6 * sc, base.y - 2 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (type === "isar") {
    drawLeafyRosette(ctx, base.x, base.y, sc, time, col + 19);
    const swell = 1 + Math.sin(time * 24) * 0.16;
    const r = 15 * sc * swell;
    const cy = base.y - 14 * sc;

    const bombGrad = ctx.createRadialGradient(base.x - 4 * sc, cy - 4 * sc, 2, base.x, cy, r * 1.2);
    bombGrad.addColorStop(0, "#ffffff");
    bombGrad.addColorStop(0.35, "#fde047");
    bombGrad.addColorStop(0.75, "#f97316");
    bombGrad.addColorStop(1, "#9a3412");
    ctx.fillStyle = bombGrad;
    ctx.strokeStyle = "#7c2d12";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(base.x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawExpressiveEyes(ctx, base.x - 4.5 * sc, base.x + 4.5 * sc, cy - 1 * sc, 3.2 * sc, 3.2 * sc, -1, true);
  } else {
    drawLeafyRosette(ctx, base.x, base.y, sc, time, col + 23);

    ctx.fillStyle = "#7e22ce";
    ctx.strokeStyle = "#2e1065";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(top.x - 10 * sc, top.y + 4 * sc);
    ctx.lineTo(top.x - 5 * sc, top.y - 7 * sc);
    ctx.lineTo(top.x, top.y + 2 * sc);
    ctx.lineTo(top.x + 5 * sc, top.y - 7 * sc);
    ctx.lineTo(top.x + 10 * sc, top.y + 4 * sc);
    ctx.lineTo(base.x + 14 * sc, base.y);
    ctx.lineTo(base.x - 14 * sc, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawExpressiveEyes(ctx, top.x - 3.8 * sc, top.x + 3.8 * sc, top.y + 13 * sc, 3 * sc, 3 * sc, -1, true);

    const pulse = (5.5 + Math.sin(time * 12) * 1.5) * sc;
    ctx.fillStyle = "#f0abfc";
    ctx.beginPath();
    ctx.arc(top.x, top.y - 6 * sc, pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(top.x, top.y - 6 * sc, pulse * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // نوار سلامت
  ctx.fillStyle = "rgba(9, 14, 28, 0.85)";
  ctx.beginPath();
  ctx.roundRect(base.x - 15 * sc, base.y + 5 * sc, 30 * sc, 4, 2);
  ctx.fill();
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.roundRect(base.x - 14 * sc, base.y + 5.6 * sc, 28 * sc * hpRatio, 2.8, 1.4);
  ctx.fill();

  drawNamePill(ctx, base.x, base.y + 16 * sc, DEFENDER_NAMES[type], sc * 0.9, "rgba(251, 191, 36, 0.55)", "#fef3c7");

  if (level > 1) {
    ctx.fillStyle = "#fde047";
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 2.4;
    ctx.font = `700 10px ${typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily || "sans-serif" : "sans-serif"}`;
    ctx.textAlign = "center";
    ctx.strokeText(`★${level}`, top.x, top.y - 22 * sc);
    ctx.fillText(`★${level}`, top.x, top.y - 22 * sc);
  }
}
export function drawDetachedArmPart(
  ctx: CanvasRenderingContext2D,
  kind: "ghofl" | "tardid" | "naomidi" | "boss",
  rot: number,
  alpha: number,
  pos: RenderPoint
) {
  const sc = Math.max(0.4, pos.scale);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(pos.x, pos.y);
  ctx.rotate(rot);

  ctx.strokeStyle = "#1e1b4b";
  ctx.lineWidth = 1.6;

  if (kind === "ghofl") {
    ctx.fillStyle = "#7e22ce";
    ctx.beginPath();
    ctx.roundRect(-8 * sc, -3 * sc, 16 * sc, 6 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e9d5ff";
    ctx.beginPath();
    ctx.arc(8 * sc, 0, 3.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === "tardid") {
    ctx.fillStyle = "#5b21b6";
    ctx.beginPath();
    ctx.roundRect(-7 * sc, -3 * sc, 14 * sc, 5.5 * sc, 2.5 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f0abfc";
    ctx.beginPath();
    ctx.arc(8 * sc, 2 * sc, 4.2 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === "naomidi") {
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.roundRect(-9 * sc, -4 * sc, 14 * sc, 9 * sc, 4 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(4 * sc, -12 * sc, 7 * sc, 20 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = "#be123c";
    ctx.beginPath();
    ctx.roundRect(-8 * sc, -4 * sc, 14 * sc, 8 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(6 * sc, 0);
    ctx.lineTo(22 * sc, -12 * sc);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawDetailedEnemy(
  ctx: CanvasRenderingContext2D,
  kind: "ghofl" | "tardid" | "naomidi" | "boss",
  hp: number,
  maxHp: number,
  slowTimer: number,
  hitFlash: number,
  walkPhase: number,
  time: number,
  groundPos: RenderPoint,
  bodyPos: RenderPoint,
  name?: string,
  burnTimer = 0
) {
  const sc = Math.max(0.42, groundPos.scale);
  const isBoss = kind === "boss";
  const hpRatio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const armSevered = hpRatio <= 0.5;

  const strideSin = Math.sin(walkPhase);
  const strideCos = Math.cos(walkPhase);
  const bounceNorm = Math.abs(strideSin);
  const squashX = 1 + (0.5 - bounceNorm) * 0.08;
  const stretchY = 1 - (0.5 - bounceNorm) * 0.08;

  const leftFootX = strideSin * 6 * sc;
  const leftFootLift = Math.max(0, strideCos) * 4 * sc;
  const rightFootX = -strideSin * 6 * sc;
  const rightFootLift = Math.max(0, -strideCos) * 4 * sc;

  const shadowR = (isBoss ? 24 : kind === "naomidi" ? 21 : 16) * sc;
  drawGroundShadow(ctx, groundPos.x, groundPos.y + 2 * sc, shadowR, 6.5 * sc);

  if ((kind === "naomidi" || isBoss) && bounceNorm < 0.22) {
    ctx.fillStyle = "rgba(254, 243, 199, 0.65)";
    ctx.beginPath();
    ctx.arc(groundPos.x - 10 * sc, groundPos.y + 1 * sc, 3.2 * sc, 0, Math.PI * 2);
    ctx.arc(groundPos.x - 15 * sc, groundPos.y - 1 * sc, 2.2 * sc, 0, Math.PI * 2);
    ctx.fill();
  }

  // ۱. کاراکتر «سایه غفلت» با لباس‌خواب راه‌راه، دمپایی، دندان و قطع دست
  if (kind === "ghofl") {
    const hipY = groundPos.y - 11 * sc;
    const headY = bodyPos.y - 14 * sc;

    // پای عقب
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 3.8 * sc;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(groundPos.x - 2 * sc, hipY);
    ctx.lineTo(groundPos.x + rightFootX, groundPos.y - 2 * sc - rightFootLift);
    ctx.stroke();

    ctx.fillStyle = "#e11d48";
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(groundPos.x + rightFootX + 2 * sc, groundPos.y - 2 * sc - rightFootLift, 5.5 * sc, 3 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // دست عقب
    const armWave = Math.sin(walkPhase) * 2.5 * sc;
    ctx.strokeStyle = hitFlash > 0 ? "#ffffff" : "#7e22ce";
    ctx.lineWidth = 4.2 * sc;
    ctx.beginPath();
    ctx.moveTo(bodyPos.x + 2 * sc, hipY - 12 * sc);
    ctx.lineTo(bodyPos.x + 17 * sc, hipY - 10 * sc - armWave);
    ctx.stroke();

    // تنه با لباس‌خواب راه‌راه و یقه
    ctx.save();
    ctx.translate(bodyPos.x, hipY - 7 * sc);
    ctx.rotate(0.14 + Math.sin(walkPhase * 0.5) * 0.06);
    ctx.scale(squashX, stretchY);

    const torsoGrad = ctx.createLinearGradient(-9 * sc, -10 * sc, 9 * sc, 9 * sc);
    torsoGrad.addColorStop(0, hitFlash > 0 ? "#ffffff" : slowTimer > 0 ? "#38bdf8" : "#9333ea");
    torsoGrad.addColorStop(1, hitFlash > 0 ? "#fde047" : slowTimer > 0 ? "#0369a1" : "#4c1d95");
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-9 * sc, -10 * sc, 18 * sc, 19 * sc, 6 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(233, 213, 255, 0.4)";
    ctx.fillRect(-7 * sc, -4 * sc, 14 * sc, 2.2 * sc);
    ctx.fillRect(-7 * sc, 2 * sc, 14 * sc, 2.2 * sc);
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(4 * sc, -6 * sc, 1.6 * sc, 0, Math.PI * 2);
    ctx.arc(4 * sc, 0, 1.6 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // پای جلو
    ctx.strokeStyle = "#312e81";
    ctx.lineWidth = 3.8 * sc;
    ctx.beginPath();
    ctx.moveTo(groundPos.x + 2 * sc, hipY);
    ctx.lineTo(groundPos.x + leftFootX, groundPos.y - 1.5 * sc - leftFootLift);
    ctx.stroke();

    ctx.fillStyle = "#fb7185";
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(groundPos.x + leftFootX + 2.5 * sc, groundPos.y - 1.5 * sc - leftFootLift, 5.5 * sc, 3 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // سر و چهره گویا (با دو دندان بامزه شبیه زامبی PvZ)
    ctx.save();
    ctx.translate(bodyPos.x + 2 * sc, headY);
    ctx.rotate(0.08 + Math.sin(walkPhase) * 0.05);

    const headGrad = ctx.createRadialGradient(-3 * sc, -4 * sc, 1, 0, 0, 12 * sc);
    headGrad.addColorStop(0, hitFlash > 0 ? "#ffffff" : slowTimer > 0 ? "#bae6fd" : "#f3e8ff");
    headGrad.addColorStop(1, hitFlash > 0 ? "#fef08a" : slowTimer > 0 ? "#0284c7" : "#7e22ce");
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // دهان و دندان‌های سفید
    ctx.fillStyle = "#4c0519";
    ctx.beginPath();
    ctx.ellipse(4 * sc, 5.8 * sc, armSevered ? 4.4 * sc : 3.6 * sc, armSevered ? 3.6 * sc : 2.6 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(2.5 * sc, 3.6 * sc, 1.8 * sc, 1.8 * sc);
    ctx.fillRect(5 * sc, 3.8 * sc, 1.6 * sc, 1.6 * sc);

    drawExpressiveEyes(ctx, 2 * sc, 8.5 * sc, -1.5 * sc, 3.9 * sc, 3.3 * sc, 1, false);

    if (hitFlash <= 0 && !armSevered) {
      ctx.fillStyle = "#7e22ce";
      ctx.fillRect(-1.8 * sc, -5.5 * sc, 7.5 * sc, 3.2 * sc);
      ctx.fillRect(4.8 * sc, -5.5 * sc, 7.5 * sc, 3.2 * sc);
    }

    const tasselLag = Math.sin(walkPhase - 0.8) * 3 * sc;
    ctx.fillStyle = "#4c1d95";
    ctx.beginPath();
    ctx.moveTo(-10 * sc, -5 * sc);
    ctx.quadraticCurveTo(-15 * sc, -19 * sc, -21 * sc, -12 * sc + tasselLag);
    ctx.lineTo(7 * sc, -9 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(-21 * sc, -12 * sc + tasselLag, 3.2 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!armSevered) {
      ctx.strokeStyle = hitFlash > 0 ? "#ffffff" : "#c084fc";
      ctx.lineWidth = 4.2 * sc;
      ctx.beginPath();
      ctx.moveTo(bodyPos.x - 1 * sc, hipY - 11 * sc);
      ctx.lineTo(bodyPos.x + 15 * sc, hipY - 8 * sc + armWave);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#881337";
      ctx.beginPath();
      ctx.arc(bodyPos.x + 1 * sc, hipY - 10 * sc, 3.5 * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!armSevered) {
      const zFloat = Math.sin(time * 4) * 3 * sc;
      ctx.fillStyle = "#fef08a";
      ctx.font = `700 9px ${typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily || "sans-serif" : "sans-serif"}`;
      ctx.fillText("zZ", bodyPos.x + 13 * sc, headY - 9 * sc + zFloat);
    }
  }
  // ۲. کاراکتر «شبح تردید»
  else if (kind === "tardid") {
    const hoverY = bodyPos.y - 2 * sc + Math.sin(walkPhase * 0.9) * 3 * sc;

    ctx.save();
    ctx.translate(bodyPos.x, hoverY);
    ctx.rotate(0.14);

    const w1 = Math.sin(walkPhase * 1.3) * 4 * sc;
    ctx.fillStyle = hitFlash > 0 ? "#ffffff" : "#3b0764";
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-3 * sc, -8 * sc);
    ctx.quadraticCurveTo(-15 * sc, 2 * sc + w1, -24 * sc, 11 * sc - w1);
    ctx.lineTo(-10 * sc, 16 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hitFlash > 0 ? "#ffffff" : slowTimer > 0 ? "#0369a1" : "#6d28d9";
    ctx.beginPath();
    ctx.moveTo(-9 * sc, 13 * sc);
    ctx.lineTo(-6 * sc, -6 * sc);
    ctx.lineTo(7 * sc, -6 * sc);
    ctx.lineTo(10 * sc, 13 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const headY = -14 * sc;
    ctx.fillStyle = "#ede9fe";
    ctx.beginPath();
    ctx.arc(1 * sc, headY, 9.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#2e1065";
    ctx.beginPath();
    ctx.ellipse(3 * sc, headY - 1 * sc, 8 * sc, 4 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(2 * sc, headY - 1 * sc, 2.4 * sc, 0, Math.PI * 2);
    ctx.arc(8 * sc, headY - 1 * sc, 2.4 * sc, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e1b4b";
    ctx.beginPath();
    ctx.moveTo(-12 * sc, headY - 6 * sc);
    ctx.lineTo(13 * sc, headY - 6 * sc);
    ctx.lineTo(-2 * sc, headY - 23 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!armSevered) {
      const lanternSwing = Math.sin(walkPhase * 1.5) * 3 * sc;
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8 * sc, -2 * sc);
      ctx.lineTo(16 * sc, -4 * sc);
      ctx.lineTo(16 * sc + lanternSwing, 3 * sc);
      ctx.stroke();

      ctx.fillStyle = "#f0abfc";
      ctx.beginPath();
      ctx.arc(16 * sc + lanternSwing, 5 * sc, 4.2 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#fde047";
    ctx.font = `700 11px ${typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily || "sans-serif" : "sans-serif"}`;
    ctx.fillText("؟", 10 * sc, headY - 16 * sc);
    ctx.restore();
  }
  // ۳. کاراکتر «غول سنگی ناامیدی»
  else if (kind === "naomidi") {
    const hipY = groundPos.y - 12 * sc;

    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#020617";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(groundPos.x + rightFootX - 5 * sc, groundPos.y - 11 * sc - rightFootLift, 9 * sc, 11 * sc, 3 * sc);
    ctx.roundRect(groundPos.x + leftFootX - 4 * sc, groundPos.y - 10 * sc - leftFootLift, 9 * sc, 11 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(bodyPos.x, hipY - 12 * sc);
    ctx.rotate(strideSin * 0.05 + 0.06);
    ctx.scale(squashX, stretchY);

    const rockGrad = ctx.createLinearGradient(-17 * sc, -16 * sc, 17 * sc, 13 * sc);
    rockGrad.addColorStop(0, hitFlash > 0 ? "#ffffff" : slowTimer > 0 ? "#38bdf8" : "#94a3b8");
    rockGrad.addColorStop(1, hitFlash > 0 ? "#fef08a" : slowTimer > 0 ? "#0c4a6e" : "#1e293b");
    ctx.fillStyle = rockGrad;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-17 * sc, -16 * sc, 34 * sc, 29 * sc, 8 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4 * sc, -4 * sc);
    ctx.lineTo(3 * sc, 2 * sc);
    ctx.lineTo(-2 * sc, 9 * sc);
    ctx.stroke();

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-13 * sc, -12 * sc, 8 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.roundRect(-5 * sc, -24 * sc, 18 * sc, 14 * sc, 5 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f87171";
    ctx.beginPath();
    ctx.arc(2 * sc, -17 * sc, 2.6 * sc, 0, Math.PI * 2);
    ctx.arc(9 * sc, -17 * sc, 2.6 * sc, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-1 * sc, -21 * sc, 14 * sc, 3.5 * sc);

    if (!armSevered) {
      const clubSwing = strideSin * 5 * sc;
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.roundRect(10 * sc, -8 * sc, 11 * sc, 16 * sc, 5 * sc);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.roundRect(18 * sc, -18 * sc + clubSwing, 8 * sc, 24 * sc, 3 * sc);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(14 * sc, -3 * sc, 5.5 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // ۴. «فرمانده سپاه تاریکی / باس‌فایت»
  else {
    const hipY = groundPos.y - 13 * sc;
    const capeWave = Math.sin(walkPhase) * 6 * sc;

    ctx.fillStyle = "#7f1d1d";
    ctx.strokeStyle = "#1e1b4b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bodyPos.x - 6 * sc, hipY - 24 * sc);
    ctx.quadraticCurveTo(bodyPos.x - 24 * sc, hipY - 6 * sc - capeWave * 0.5, bodyPos.x - 36 * sc, hipY + 10 * sc + capeWave);
    ctx.lineTo(bodyPos.x - 14 * sc, hipY + 12 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#4c0519";
    ctx.beginPath();
    ctx.roundRect(groundPos.x + rightFootX - 5 * sc, groundPos.y - 12 * sc - rightFootLift, 9 * sc, 12 * sc, 3 * sc);
    ctx.roundRect(groundPos.x + leftFootX - 4 * sc, groundPos.y - 11 * sc - leftFootLift, 9 * sc, 12 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(bodyPos.x, hipY - 13 * sc);
    ctx.rotate(strideSin * 0.04 + 0.05);
    ctx.scale(squashX, stretchY);

    const armorGrad = ctx.createLinearGradient(-16 * sc, -15 * sc, 16 * sc, 13 * sc);
    armorGrad.addColorStop(0, hitFlash > 0 ? "#ffffff" : slowTimer > 0 ? "#38bdf8" : "#e11d48");
    armorGrad.addColorStop(1, hitFlash > 0 ? "#fef08a" : slowTimer > 0 ? "#0369a1" : "#881337");
    ctx.fillStyle = armorGrad;
    ctx.beginPath();
    ctx.roundRect(-16 * sc, -15 * sc, 32 * sc, 28 * sc, 8 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.fillRect(-16 * sc, 4 * sc, 32 * sc, 5 * sc);
    ctx.beginPath();
    ctx.arc(3 * sc, -5 * sc, 5 * sc, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#881337";
    ctx.beginPath();
    ctx.arc(2 * sc, -24 * sc, 12 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(2 * sc, -32 * sc);
    if (armSevered) ctx.rotate(-0.26);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(-12 * sc, 0);
    ctx.lineTo(-9 * sc, -11 * sc);
    ctx.lineTo(-3 * sc, -4 * sc);
    ctx.lineTo(1 * sc, -13 * sc);
    ctx.lineTo(6 * sc, -4 * sc);
    ctx.lineTo(11 * sc, -10 * sc);
    ctx.lineTo(12 * sc, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(2 * sc, -24 * sc, 3.6 * sc, 0, Math.PI * 2);
    ctx.arc(10 * sc, -24 * sc, 3.6 * sc, 0, Math.PI * 2);
    ctx.fill();

    if (!armSevered) {
      const swordSwing = strideSin * 6 * sc;
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(15 * sc, -2 * sc);
      ctx.lineTo(30 * sc, -22 * sc + swordSwing);
      ctx.stroke();

      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(12 * sc, -5 * sc);
      ctx.lineTo(20 * sc, 1 * sc);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(14 * sc, -4 * sc, 4.5 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // قوس‌های الکتریکی فیروزه‌ای دور بدن دشمن هنگام کند شدن
  if (slowTimer > 0) {
    ctx.save();
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 1.6;
    for (let a = 0; a < 2; a++) {
      const ang0 = time * 9 + a * Math.PI;
      const rx = (isBoss ? 22 : 15) * sc;
      const ry = (isBoss ? 26 : 19) * sc;
      const x1 = bodyPos.x + Math.cos(ang0) * rx;
      const y1 = bodyPos.y - 6 * sc + Math.sin(ang0) * ry;
      const x2 = bodyPos.x + Math.cos(ang0 + 1.2) * rx;
      const y2 = bodyPos.y - 6 * sc + Math.sin(ang0 + 1.2) * ry;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo((x1 + x2) * 0.5 + Math.sin(time * 24 + a) * 5 * sc, (y1 + y2) * 0.5);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // اخگرهای آتشین هنگام سوختن
  if (burnTimer > 0) {
    ctx.save();
    for (let f = 0; f < 3; f++) {
      const phase = (time * 5 + f * 0.33) % 1;
      const fx = bodyPos.x + Math.sin(time * 8 + f * 2) * 9 * sc;
      const fy = bodyPos.y + 4 * sc - phase * 24 * sc;
      ctx.globalAlpha = (1 - phase) * 0.85;
      ctx.fillStyle = f % 2 === 0 ? "#fde047" : "#fb923c";
      ctx.beginPath();
      ctx.arc(fx, fy, (2.6 - phase * 1.4) * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // نوار سلامت و پلاک اسم بالای سر کاراکتر
  const eBarW = (isBoss ? 42 : 28) * sc;
  const barY = bodyPos.y - (isBoss ? 47 : kind === "naomidi" ? 40 : kind === "tardid" ? 38 : 33) * sc;
  ctx.fillStyle = "rgba(9, 14, 28, 0.85)";
  ctx.beginPath();
  ctx.roundRect(bodyPos.x - eBarW / 2, barY, eBarW, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = armSevered ? "#f97316" : "#fb7185";
  ctx.beginPath();
  ctx.roundRect(
    bodyPos.x - eBarW / 2 + 1,
    barY + 1,
    Math.max(0, (eBarW - 2) * hpRatio),
    3,
    1.5
  );
  ctx.fill();

  const displayName = name || ENEMY_DEFAULT_NAMES[kind];
  drawNamePill(
    ctx,
    bodyPos.x,
    barY - 9 * sc,
    displayName,
    sc * 0.92,
    isBoss ? "rgba(250, 204, 21, 0.7)" : "rgba(244, 63, 94, 0.6)",
    isBoss ? "#fef08a" : "#ffe4e6"
  );
}

export function drawTawbahArrow(
  ctx: CanvasRenderingContext2D,
  pos: RenderPoint,
  groundPos: RenderPoint,
  time: number,
  active: boolean
) {
  const sc = Math.max(0.45, pos.scale);

  ctx.fillStyle = "rgba(6, 24, 18, 0.45)";
  ctx.beginPath();
  ctx.ellipse(groundPos.x, groundPos.y + 1 * sc, 16 * sc, 5 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  const hoverY = pos.y - (active ? 0 : Math.sin(time * 4) * 2 * sc);

  const auraR = (active ? 26 : 16) * sc;
  const aura = ctx.createRadialGradient(pos.x, hoverY, 1, pos.x, hoverY, auraR);
  aura.addColorStop(0, "rgba(254, 249, 195, 0.95)");
  aura.addColorStop(0.55, active ? "rgba(56, 189, 248, 0.65)" : "rgba(250, 204, 21, 0.35)");
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(pos.x, hoverY, auraR, 0, Math.PI * 2);
  ctx.fill();

  const shaftGrad = ctx.createLinearGradient(pos.x - 16 * sc, hoverY, pos.x + 14 * sc, hoverY);
  shaftGrad.addColorStop(0, "#ffffff");
  shaftGrad.addColorStop(0.3, "#fde047");
  shaftGrad.addColorStop(1, "#b45309");
  ctx.fillStyle = shaftGrad;
  ctx.beginPath();
  ctx.roundRect(pos.x - 10 * sc, hoverY - 2.4 * sc, 22 * sc, 4.8 * sc, 2 * sc);
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(pos.x - 19 * sc, hoverY);
  ctx.lineTo(pos.x - 8 * sc, hoverY - 6.5 * sc);
  ctx.lineTo(pos.x - 10 * sc, hoverY);
  ctx.lineTo(pos.x - 8 * sc, hoverY + 6.5 * sc);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(pos.x + 12 * sc, hoverY);
  ctx.lineTo(pos.x + 17 * sc, hoverY - 5.5 * sc);
  ctx.lineTo(pos.x + 8 * sc, hoverY - 2 * sc);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pos.x + 12 * sc, hoverY);
  ctx.lineTo(pos.x + 17 * sc, hoverY + 5.5 * sc);
  ctx.lineTo(pos.x + 8 * sc, hoverY + 2 * sc);
  ctx.closePath();
  ctx.fill();
}