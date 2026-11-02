import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { supabase } from "@/lib/supabase";

const TOTAL_VERSES = 6236;

export async function GET(request: NextRequest) {
  try {
    const deviceToken = request.cookies.get("quran_device")?.value;
    let myAssigned = 0;

    if (deviceToken && /^[a-f0-9]{64}$/.test(deviceToken)) {
      const tokenHash = createHash("sha256").update(deviceToken).digest("hex");
      const { data: device, error: deviceError } = await supabase
        .from("devices")
        .select("id")
        .eq("token_hash", tokenHash)
        .maybeSingle();

      if (deviceError) throw deviceError;

      if (device) {
        const { count, error } = await supabase
          .from("verse_assignments")
          .select("id", { count: "exact", head: true })
          .eq("device_id", device.id);
        if (error) throw error;
        myAssigned = count ?? 0;
      }
    }

    const { data: activeKhatm, error: khatmError } = await supabase
      .from("khatms")
      .select("id, khatm_number")
      .eq("status", "active")
      .maybeSingle();
    if (khatmError) throw khatmError;

    const { count: completedKhatms, error: completedError } = await supabase
      .from("khatms")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed");
    if (completedError) throw completedError;

    let currentKhatmAssigned = 0;
    if (activeKhatm) {
      const { count, error } = await supabase
        .from("verse_assignments")
        .select("id", { count: "exact", head: true })
        .eq("khatm_id", activeKhatm.id);
      if (error) throw error;
      currentKhatmAssigned = count ?? 0;
    }

    const remaining = Math.max(TOTAL_VERSES - currentKhatmAssigned, 0);
    const progressPercent = Math.min(100, Number(((currentKhatmAssigned / TOTAL_VERSES) * 100).toFixed(2)));

    return NextResponse.json({
      success: true,
      stats: {
        currentKhatmAssigned,
        myAssigned,
        completedKhatms: completedKhatms ?? 0,
        remaining,
        progressPercent,
        khatmNumber: activeKhatm?.khatm_number ?? null,
      },
    });
  } catch (error) {
    console.error("Stats API error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت آمار ختم" },
      { status: 500 }
    );
  }
}
