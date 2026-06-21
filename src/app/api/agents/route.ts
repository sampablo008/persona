import { agentController } from "@/controllers/agentController";

/** Persona compile can call cloud LLMs — avoid edge timeouts. */
export const maxDuration = 60;

export async function GET() {
  return agentController.list();
}

export async function POST(req: Request) {
  return agentController.create(req);
}
