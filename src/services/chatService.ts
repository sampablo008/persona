import {
  convertToModelMessages,
  generateId,
  streamText,
  type UIMessage,
} from "ai";
import { NotFoundError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getModel } from "@/lib/providers";
import {
  getUIMessageText,
  storedToUiMessage,
  uiMessageToStored,
} from "@/lib/messageUtils";
import { agentRepo } from "@/repositories/agentRepo";
import { sessionRepo } from "@/repositories/sessionRepo";
import { personaChunkRepo } from "@/repositories/personaChunkRepo";
import { composeSystemPrompt } from "@/services/promptService";
import { retrievePersonaChunks } from "@/services/personaRetrievalService";
import { sessionService } from "@/services/sessionService";
import { buildTools } from "@/services/toolService";

type StreamReplyInput = {
  agentId: string;
  sessionId?: string;
  uiMessages: UIMessage[];
};

export const chatService = {
  async streamReply({ agentId, sessionId, uiMessages }: StreamReplyInput) {
    const agent = await agentRepo.get(agentId);
    if (!agent) throw new NotFoundError(`Agent not found: ${agentId}`);

    const session = await sessionService.getOrCreateSession(
      sessionId,
      agentId,
    );

    const lastUser = [...uiMessages].reverse().find((m) => m.role === "user");
    const retrievalQuery = lastUser ? getUIMessageText(lastUser) : "";

    const chunks = await personaChunkRepo.get(agentId);
    const retrievedChunks = retrievePersonaChunks(chunks, retrievalQuery);

    const system = composeSystemPrompt(agent, { retrievedChunks });
    const model = getModel(agent.provider, agent.model);
    const tools = buildTools(agent, {
      agentId,
      sessionId: session.id,
    });

    const result = streamText({
      model,
      system,
      messages: await convertToModelMessages(uiMessages),
      tools,
      temperature: agent.temperature,
      onFinish: async ({ text }) => {
        if (lastUser) {
          await sessionRepo.appendMessage(session.id, uiMessageToStored(lastUser));
        }

        if (text) {
          await sessionRepo.appendMessage(session.id, {
            id: generateId(),
            role: "assistant",
            content: text,
            createdAt: new Date().toISOString(),
          });
        }

        logger.info("chat_stream_finished", {
          agentId,
          sessionId: session.id,
        });
      },
      onError: ({ error }) => {
        logger.error("chat_stream_error", {
          agentId,
          sessionId: session.id,
          message: error instanceof Error ? error.message : "Unknown error",
        });
      },
    });

    return {
      response: result.toUIMessageStreamResponse({
        headers: {
          "X-Session-Id": session.id,
        },
      }),
      sessionId: session.id,
    };
  },

  async getSessionHistory(sessionId: string): Promise<UIMessage[]> {
    const messages = await sessionRepo.getMessages(sessionId);
    return messages.map(storedToUiMessage);
  },
};
