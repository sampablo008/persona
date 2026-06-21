import { NextResponse } from "next/server";
import { isWaWorkerConfigured, waWorkerFetch } from "@/lib/waWorker";

export const runtime = "nodejs";

export async function GET() {
  if (!isWaWorkerConfigured()) {
    return NextResponse.json({
      ok: false,
      configured: false,
      error: "WA_WORKER_URL is not set",
    });
  }

  try {
    const worker = await waWorkerFetch<{ ok: boolean; service?: string }>("/health");
    return NextResponse.json({
      ok: worker.ok === true,
      configured: true,
      worker,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Worker unreachable";
    return NextResponse.json(
      { ok: false, configured: true, error: message },
      { status: 503 },
    );
  }
}
