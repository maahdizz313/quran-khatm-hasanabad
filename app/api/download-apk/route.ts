import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";

const GITHUB_RELEASE_URLS = [
  "https://github.com/maahdizz313/quran-khatm-hasanabad/releases/download/v1.0-release/Noora-Hasanabad.apk",
  "https://github.com/maahdizz313/quran-khatm-hasanabad/releases/latest/download/Noora-Hasanabad.apk",
];

export async function GET() {
  // 1. Serve local APK directly if bundled in public/
  const localApkPath = path.join(process.cwd(), "public", "Noora-Hasanabad.apk");
  if (fs.existsSync(localApkPath)) {
    const stat = fs.statSync(localApkPath);
    const nodeStream = fs.createReadStream(localApkPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;
    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.android.package-archive",
        "Content-Disposition": 'attachment; filename="Noora-Hasanabad.apk"',
        "Content-Length": String(stat.size),
        "Cache-Control": "no-store",
      },
    });
  }

  // 2. Stream directly from GitHub release binary so the user's browser never opens a GitHub page
  for (const url of GITHUB_RELEASE_URLS) {
    try {
      const upstream = await fetch(url, {
        redirect: "follow",
        headers: {
          "User-Agent": "Noora-App-Downloader/1.0",
          Accept: "application/vnd.android.package-archive, application/octet-stream",
        },
      });

      if (upstream.ok && upstream.body) {
        const headers = new Headers();
        headers.set("Content-Type", "application/vnd.android.package-archive");
        headers.set("Content-Disposition", 'attachment; filename="Noora-Hasanabad.apk"');
        headers.set("Cache-Control", "no-store");
        const contentLength = upstream.headers.get("content-length");
        if (contentLength) {
          headers.set("Content-Length", contentLength);
        }
        return new Response(upstream.body, {
          status: 200,
          headers,
        });
      }
    } catch {
      // try next URL
    }
  }

  return NextResponse.json(
    {
      success: false,
      message: "فایل نصب در حال به‌روزرسانی است. لطفاً چند دقیقه دیگر دوباره تلاش کنید.",
    },
    { status: 503 }
  );
}
