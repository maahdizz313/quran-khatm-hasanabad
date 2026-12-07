"use client";

import { useEffect, useRef, useState } from "react";
import { drawDetailedDefender, drawDetailedEnemy } from "./SafiranCharacterRenderer";

type TabType = "enemies" | "defenders";

const ENEMY_CARDS = [
  {
    kind: "ghofl" as const,
    name: "سایه غفلت",
    badge: "نیروی پایه",
    desc: "موجود خپل و خواب‌آلود با شب‌کلاه منگوله‌دار و حباب Zzz. سرعت متوسطی دارد اما در تعداد زیاد خط دفاعی را مشغول می‌کند.",
  },
  {
    kind: "tardid" as const,
    name: "شبح تردید",
    badge: "سریع و فریبنده",
    desc: "جادوگر چابک با شنل بنفش و کلاه مخروطی. در میانه مسیر ناگهان لاین خود را تغییر می‌دهد تا از برج‌ها عبور کند.",
  },
  {
    kind: "naomidi" as const,
    name: "غول سنگی ناامیدی",
    badge: "زره‌دار سنگین",
    desc: "تندیس سنگی چهارشانه با ترک‌های گدازه‌ای و مشت‌های سنگین. جان بسیار بالایی دارد و برای مهار آن به «صاعقه امید» نیاز است.",
  },
  {
    kind: "boss" as const,
    name: "فرمانده سپاه تاریکی",
    badge: "غول آخر مرحله",
    desc: "پادشاه تاریکی با تاج سه‌شاخه طلایی، شنل سلطنتی و شمشیر. با قدرت تخریب بالا به سمت خیمه نور حرکت می‌کند.",
  },
];

const DEFENDER_CARDS = [
  {
    type: "torch" as const,
    name: "مناره نور",
    badge: "تهاجمی • هزینه ۵۰",
    desc: "مناره آجری با کاشی فیروزه‌ای و شعله سه‌زبانه. اگر پشت «دژ صبر» قرار بگیرد، تیرهایش ۲ برابر قوی‌تر می‌شود.",
  },
  {
    type: "salawat" as const,
    name: "چشمه صلوات",
    badge: "انرژی و پشتیبانی • هزینه ۴۰",
    desc: "حوضچه دوطبقه با فواره آب و دانه‌های تسبیح چرخان. انرژی نور تولید می‌کند و سرعت شلیک برج‌های مجاور را ۲۵٪ بالا می‌برد.",
  },
  {
    type: "shield" as const,
    name: "دژ صبر",
    badge: "دفاع سنگین • هزینه ۴۵",
    desc: "سپر سلطنتی چندلایه با قاب طلایی و نگین الماسی. سد محکمی در برابر دشمنان می‌سازد و تیرهای مناره پشت سرش را تقویت می‌کند.",
  },
  {
    type: "lightning" as const,
    name: "صاعقه امید",
    badge: "کنترل و ضربه • هزینه ۷۵",
    desc: "برج کریستالی دوشاخه با گوی پلاسما. علاوه بر آسیب سنگین، سرعت حرکت دشمنان سریع و باس‌فایت‌ها را به نصف کاهش می‌دهد.",
  },
  {
    type: "ilm" as const,
    name: "محراب علم",
    badge: "حمله سه‌لاین • هزینه ۹۵",
    desc: "طاق فیروزه‌ای با کتاب دانش نورانی. هم‌زمان به لاین خود، لاین بالا و لاین پایین پرتو شلیک می‌کند.",
  },
  {
    type: "taqwa" as const,
    name: "حصار تقوا",
    badge: "هاله سوزان • هزینه ۶۵",
    desc: "منشورهای کریستالی زمردی که هاله سوزان پیرامون خود ایجاد می‌کنند و به تمام دشمنان نزدیک آسیب پیوسته می‌زنند.",
  },
  {
    type: "isar" as const,
    name: "نخل ایثار",
    badge: "انفجار منطقه‌ای • هزینه ۸۰",
    desc: "گوی خورشیدی فداکار که بلافاصله پس از کاشت منفجر می‌شود و تمام دشمنان اطراف را در شعاع ۳×۳ نابود می‌کند.",
  },
];

function CharacterLiveCanvas({
  mode,
  variant,
}: {
  mode: "enemy" | "defender";
  variant: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = 130;
      const H = 130;
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);

      // سکو یا چمن زیر پای کاراکتر در نمای نزدیک
      ctx.fillStyle = mode === "enemy" ? "#fde68a" : "#bae6fd";
      ctx.strokeStyle = mode === "enemy" ? "#b45309" : "#0284c7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(65, 108, 44, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (mode === "enemy") {
        const walkPhase = t * 6.5;
        const bounce = Math.abs(Math.sin(walkPhase)) * 6;
        drawDetailedEnemy(
          ctx,
          variant as "ghofl" | "tardid" | "naomidi" | "boss",
          100,
          100,
          0,
          0,
          walkPhase,
          t,
          { x: 65, y: 106, scale: 1.55 },
          { x: 65, y: 80 - bounce, scale: 1.55 }
        );
      } else {
        drawDetailedDefender(
          ctx,
          variant as "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar",
          3,
          t,
          1,
          1,
          100,
          100,
          { x: 65, y: 105, scale: 1.65 },
          { x: 65, y: 50, scale: 1.65 }
        );
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [mode, variant]);

  return <canvas ref={canvasRef} className="h-[120px] w-[120px] shrink-0" />;
}

export default function SafiranCharacterShowcase({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<TabType>("enemies");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-3xl border-2 border-amber-400/50 bg-gradient-to-b from-[#111c3d] to-[#080d20] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-amber-300">
              {"📖 نگارخانه کاراکترها و برج‌های نبرد"}
            </h3>
            <p className="text-[11px] text-slate-400">
              {"نمای نزدیک و زنده از جزئیات نیروهای خودی و دشمنان تاریکی"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
          >
            {"بستن"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-1">
          <button
            type="button"
            onClick={() => setTab("enemies")}
            className={`rounded-xl py-2 text-xs font-black transition ${
              tab === "enemies" ? "bg-rose-500 text-white shadow" : "text-slate-400 hover:text-white"
            }`}
          >
            {"👾 کاراکترهای دشمن (۴ نوع)"}
          </button>
          <button
            type="button"
            onClick={() => setTab("defenders")}
            className={`rounded-xl py-2 text-xs font-black transition ${
              tab === "defenders" ? "bg-emerald-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"
            }`}
          >
            {"🏰 برج‌های دفاعی (۷ نوع)"}
          </button>
        </div>

        <div className="space-y-2.5 max-h-[62vh] overflow-y-auto pr-1">
          {tab === "enemies"
            ? ENEMY_CARDS.map((item) => (
                <div
                  key={item.kind}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3"
                >
                  <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-b from-sky-900/40 to-emerald-950/50">
                    <CharacterLiveCanvas mode="enemy" variant={item.kind} />
                  </div>
                  <div className="space-y-1 text-right">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-white">{item.name}</h4>
                      <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs leading-5 text-slate-300">{item.desc}</p>
                  </div>
                </div>
              ))
            : DEFENDER_CARDS.map((item) => (
                <div
                  key={item.type}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3"
                >
                  <div className="rounded-2xl border border-cyan-400/25 bg-gradient-to-b from-sky-900/40 to-emerald-950/50">
                    <CharacterLiveCanvas mode="defender" variant={item.type} />
                  </div>
                  <div className="space-y-1 text-right">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-white">{item.name}</h4>
                      <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs leading-5 text-slate-300">{item.desc}</p>
                  </div>
                </div>
              ))}
        </div>
      </div>
    </div>
  );
}