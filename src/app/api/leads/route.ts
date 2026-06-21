import { leadController } from "@/controllers/leadController";

export const runtime = "edge";

export async function GET(req: Request) {
  const agentId = new URL(req.url).searchParams.get("agentId");
  if (!agentId) {
    return Response.json({ error: "agentId is required" }, { status: 400 });
  }
  return leadController.list(agentId);
}

export async function POST(req: Request) {
  return leadController.create(req);
}
