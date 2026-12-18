import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();

function copyDirFiltered(src, dest, skipFn) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    const rel = path.relative(root, srcPath).replace(/\\/g, "/");
    if (skipFn && skipFn(rel, entry)) continue;
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, destPath, skipFn);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function rewriteNextPaths(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteNextPaths(full);
    } else if (/\.(html|js|css|json|txt)$/i.test(entry.name)) {
      const orig = fs.readFileSync(full, "utf8");
      const updated = orig
        .replace(/\/_next\//g, "/next-assets/")
        .replace(/(["'])_next\//g, "$1next-assets/");
      if (updated !== orig) {
        fs.writeFileSync(full, updated, "utf8");
      }
    }
  }
}

function generateOfflineData() {
  const outDir = path.join(root, "public", "offline-data");
  fs.mkdirSync(outDir, { recursive: true });

  const divRaw = fs.readFileSync(path.join(root, "lib", "quran-divisions.ts"), "utf8").replace(/^\uFEFF/, "");
  const divJs = divRaw
    .replace(/:\s*\[number,\s*number\]\[\]/g, "")
    .replace(/\s+as\s+const/g, "")
    .replace(/export\s+const\s+/g, "exports.");
  const divExports = {};
  new Function("exports", divJs)(divExports);
  const { PAGE_STARTS, JUZ_STARTS, HIZB_STARTS } = divExports;

  const quranText = fs.readFileSync(path.join(root, "data", "quran.json"), "utf8").replace(/^\uFEFF/, "");
  const quranRaw = JSON.parse(quranText);
  const sorted = quranRaw.sort((a, b) => a.global_number - b.global_number);
  const indexMap = new Map();
  sorted.forEach((v, idx) => indexMap.set(`${v.surah_number}:${v.ayah_number}`, idx));

  const buildGlobals = (starts) =>
    starts.map(([s, a]) => sorted[indexMap.get(`${s}:${a}`) ?? 0]?.global_number ?? 1);
  const findDiv = (globals, gNum) => {
    let res = 1;
    for (let i = 0; i < globals.length; i++) {
      if (gNum >= globals[i]) res = i + 1;
      else break;
    }
    return res;
  };

  const pageGlobals = buildGlobals(PAGE_STARTS);
  const juzGlobals = buildGlobals(JUZ_STARTS);
  const hizbGlobals = buildGlobals(HIZB_STARTS);

  const enrichedQuran = sorted.map((v) => ({
    assignment_id: -v.global_number,
    khatm_id: 0,
    khatm_number: 0,
    verse_id: v.id,
    global_number: v.global_number,
    surah_number: v.surah_number,
    ayah_number: v.ayah_number,
    arabic_text: v.arabic_text,
    translation: v.translation,
    page: findDiv(pageGlobals, v.global_number),
    juz: findDiv(juzGlobals, v.global_number),
    hizb: findDiv(hizbGlobals, v.global_number),
  }));

  fs.writeFileSync(
    path.join(outDir, "quran.json"),
    JSON.stringify({
      verses: enrichedQuran,
      pageStarts: PAGE_STARTS,
      juzStarts: JUZ_STARTS,
      hizbStarts: HIZB_STARTS,
    })
  );

  const duasDir = path.join(root, "data", "duas");
  const byId = {};
  if (fs.existsSync(duasDir)) {
    for (const file of fs.readdirSync(duasDir)) {
      if (file.endsWith(".json") && file !== "index.json") {
        const id = file.replace(/\.json$/i, "");
        const raw = fs.readFileSync(path.join(duasDir, file), "utf8").replace(/^\uFEFF/, "");
        byId[id] = JSON.parse(raw);
      }
    }
  }
  const indexPath = path.join(duasDir, "index.json");
  const indexList = fs.existsSync(indexPath)
    ? JSON.parse(fs.readFileSync(indexPath, "utf8").replace(/^\uFEFF/, ""))
    : Object.values(byId).map((d) => ({
        id: d.id,
        title: d.title || d.id,
        subtitle: d.subtitle || "",
        category: d.category || "ادعیه",
      }));

  fs.writeFileSync(
    path.join(outDir, "duas.json"),
    JSON.stringify({ index: indexList, byId })
  );

  const galleryMap = {};
  for (let id = 1; id <= 14; id++) {
    const gDir = path.join(root, "public", "shohada", "gallery", String(id));
    if (fs.existsSync(gDir)) {
      galleryMap[String(id)] = fs
        .readdirSync(gDir)
        .filter((f) => /\.(jpe?g|png|webp|gif)$/i.test(f))
        .map((f) => `/shohada/gallery/${id}/${encodeURIComponent(f)}`);
    } else {
      galleryMap[String(id)] = [];
    }
  }
  fs.writeFileSync(path.join(outDir, "shohada-gallery.json"), JSON.stringify(galleryMap));
  console.log("Generated offline JSON bundles in public/offline-data/");
}

generateOfflineData();

const backupDir = path.join(root, ".offline-export-backup");

function moveCrossSafe(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  for (let i = 0; i < 5; i++) {
    let hadPublicIcon192 = true;
let hadPublicIcon512 = true;
try {
      fs.renameSync(src, dst);
      return;
    } catch (err) {
      if (i === 4) {
        fs.cpSync(src, dst, { recursive: true, force: true });
        fs.rmSync(src, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        return;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
}

const moveToBackup = (relPath) => {
  const src = path.join(root, relPath);
  if (fs.existsSync(src)) {
    const dst = path.join(backupDir, relPath);
    fs.rmSync(dst, { recursive: true, force: true });
    moveCrossSafe(src, dst);
  }
};

const restoreFromBackup = (relPath) => {
  const dst = path.join(root, relPath);
  const src = path.join(backupDir, relPath);
  if (fs.existsSync(src)) {
    fs.rmSync(dst, { recursive: true, force: true });
    moveCrossSafe(src, dst);
  }
};

if (fs.existsSync(backupDir)) {
  for (const item of [
    "app/api",
  "middleware.ts",
    "app/icon-192.png",
    "app/icon-512.png",
    "app/robots.ts",
    "app/sitemap.ts",
    "app/manifest.ts",
    "next.config.ts",
    "next.config.mjs",
    "next.config.js",
  ]) {
    restoreFromBackup(item);
  }
  fs.rmSync(backupDir, { recursive: true, force: true });
}
fs.mkdirSync(backupDir, { recursive: true });

const serverItems = [
  "app/api",
  "app/icon-192.png",
  "app/icon-512.png",
  "app/robots.ts",
  "app/sitemap.ts",
  "app/manifest.ts",
  "next.config.ts",
  "next.config.mjs",
  "next.config.js",
];

try {
  for (const item of serverItems) moveToBackup(item);

  hadPublicIcon192 = fs.existsSync(path.join(root, "public", "icon-192.png"));
  hadPublicIcon512 = fs.existsSync(path.join(root, "public", "icon-512.png"));
  const fallbackIcon = path.join(root, "android", "app", "src", "main", "res", "mipmap-xxxhdpi", "ic_launcher.png");
  if (fs.existsSync(fallbackIcon)) {
    if (!hadPublicIcon192) fs.copyFileSync(fallbackIcon, path.join(root, "public", "icon-192.png"));
    if (!hadPublicIcon512) fs.copyFileSync(fallbackIcon, path.join(root, "public", "icon-512.png"));
  }

  fs.writeFileSync(
    path.join(root, "next.config.mjs"),
    `/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};
export default nextConfig;
`
  );

  fs.rmSync(path.join(root, ".next"), { recursive: true, force: true });
  fs.rmSync(path.join(root, "out"), { recursive: true, force: true });

  console.log("Building static offline Next.js bundle with Tailwind CSS...");
  execSync("npx next build", { stdio: "inherit" });

  const oldNextDir = path.join(root, "out", "_next");
  const newNextDir = path.join(root, "out", "next-assets");
  if (fs.existsSync(oldNextDir)) {
    fs.rmSync(newNextDir, { recursive: true, force: true });
    fs.renameSync(oldNextDir, newNextDir);
    rewriteNextPaths(path.join(root, "out"));
  }

  const chunksDir = path.join(newNextDir, "static", "chunks");
  if (fs.existsSync(chunksDir)) {
    const cssFiles = fs.readdirSync(chunksDir).filter((f) => f.endsWith(".css"));
    for (const f of cssFiles) {
      const size = fs.statSync(path.join(chunksDir, f)).size;
      console.log(`Compiled CSS bundle: ${f} (${size} bytes)`);
      if (size < 5000) {
        throw new Error(`CSS bundle ${f} is too small (${size} bytes) — Tailwind did not compile!`);
      }
    }
  }

  const targets = [
    path.join(root, "capacitor-www"),
    path.join(root, "android", "app", "src", "main", "assets", "public"),
  ];

  for (const target of targets) {
    fs.rmSync(target, { recursive: true, force: true });
    copyDirFiltered(path.join(root, "out"), target, (rel) => {
      const keepOfflineAudio = /^out\/audio\/safiran-theme-[23]\.mp3$/i.test(rel);
      if (/\.mp3$/i.test(rel) && !keepOfflineAudio) return true;
      if (/^out\/shohada\/.+\.(jpe?g|png|webp|gif)$/i.test(rel)) return true;
      return false;
    });
  }

  console.log("Offline bundle with full Tailwind CSS copied successfully!");
} finally {
  fs.rmSync(path.join(root, "next.config.mjs"), { force: true });
  if (!hadPublicIcon192) fs.rmSync(path.join(root, "public", "icon-192.png"), { force: true });
  if (!hadPublicIcon512) fs.rmSync(path.join(root, "public", "icon-512.png"), { force: true });
  for (const item of serverItems) restoreFromBackup(item);
  fs.rmSync(backupDir, { recursive: true, force: true });
}
