import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { getAdminUsageReport, type UsageWindow } from "@/services/usageService";

export const runtime = "nodejs";

const WINDOWS = new Set<UsageWindow>(["today", "7d", "30d"]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const raw = searchParams.get("window") ?? "7d";
    const window = WINDOWS.has(raw as UsageWindow) ? (raw as UsageWindow) : "7d";
    const report = await getAdminUsageReport(window);
    return NextResponse.json(report);
  } catch (err) {
    return handleError(err);
  }
}
