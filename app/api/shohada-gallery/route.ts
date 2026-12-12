import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json({ images: [] });
  }

  const dirPath = path.join(process.cwd(), "public", "shohada", "gallery", id);

  try {
    if (!fs.existsSync(dirPath)) {
      return NextResponse.json({ images: [] });
    }

    const files = fs.readdirSync(dirPath);
    const images = files
      .filter((file) => /\.(jpe?g|png|webp|gif)$/i.test(file))
      .map((file) => `/shohada/gallery/${id}/${encodeURIComponent(file)}`);

    return NextResponse.json({ images });
  } catch {
    return NextResponse.json({ images: [] });
  }
}