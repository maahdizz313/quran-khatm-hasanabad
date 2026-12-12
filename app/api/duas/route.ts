import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { DUAS_LIST } from "@/lib/duas-data";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    const index = DUAS_LIST.map(({ id, title, subtitle, category, badge, recommendedTime }) => ({
      id,
      title,
      subtitle,
      category,
      badge,
      recommendedTime,
    }));
    return NextResponse.json({ success: true, duas: index });
  }

  const safeId = id.replace(/[^a-z0-9-_]/gi, "");
  const customJsonPath = path.join(process.cwd(), "data", "duas", `${safeId}.json`);
  if (fs.existsSync(customJsonPath)) {
    try {
      const raw = fs.readFileSync(customJsonPath, "utf8").replace(/^\uFEFF/, "");
      const parsed = JSON.parse(raw);
      return NextResponse.json({ success: true, dua: parsed });
    } catch (err) {
      console.error("Dua JSON parse error:", err);
      return NextResponse.json({ success: false, message: "خطا در خواندن فایل دعا." }, { status: 500 });
    }
  }

  const fallback = DUAS_LIST.find((d) => d.id === id);
  if (!fallback) {
    return NextResponse.json({ success: false, message: "دعای مورد نظر یافت نشد." }, { status: 404 });
  }

  return NextResponse.json({ success: true, dua: fallback });
}
