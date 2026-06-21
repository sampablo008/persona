import { redis } from "@/lib/redis";

export const runtime = "edge";

export async function GET() {
  try {
    const pong = await redis.ping();
    if (pong !== "PONG") {
      return Response.json({ ok: false, error: "Redis ping failed" }, { status: 503 });
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error(err);
    return Response.json({ ok: false, error: "Redis unreachable" }, { status: 503 });
  }
}
