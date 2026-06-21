import { translateController } from "@/controllers/translateController";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  return translateController.translate(req);
}
