import { handleError } from "@/lib/apiError";
import { assertChatRateLimit } from "@/lib/rateLimit";
import { ChatRequestSchema } from "@/schemas/chat";
import { chatService } from "@/services/chatService";
import type { UIMessage } from "ai";

export const chatController = {
  async stream(req: Request): Promise<Response> {
    try {
      const body = ChatRequestSchema.parse(await req.json());
      if (!body.agentId) {
        return Response.json({ error: "agentId is required" }, { status: 400 });
      }

      const sessionKey = body.sessionId ?? body.id;
      if (sessionKey) {
        await assertChatRateLimit(sessionKey);
      }

      const { response } = await chatService.streamReply({
        agentId: body.agentId,
        sessionId: body.sessionId,
        uiMessages: body.messages as unknown as UIMessage[],
      });
      return response;
    } catch (err) {
      return handleError(err);
    }
  },

  async getHistory(sessionId: string): Promise<Response> {
    try {
      const messages = await chatService.getSessionHistory(sessionId);
      return Response.json({ messages });
    } catch (err) {
      return handleError(err);
    }
  },
};
