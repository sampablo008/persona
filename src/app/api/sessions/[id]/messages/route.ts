import { chatController } from "@/controllers/chatController";

export const runtime = "edge";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return chatController.getHistory(id);
}
