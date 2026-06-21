import { handleError } from "@/lib/apiError";
import { ValidationError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { resolvePersonaForChat } from "@/lib/waPersonaResolve";
import { TranslateRequestSchema } from "@/schemas/translate";
import { agentService } from "@/services/agentService";
import { translateService } from "@/services/translateService";
import * as waChatRepo from "@/repositories/waChatRepo";

export const translateController = {
  async translate(req: Request): Promise<Response> {
    try {
      const { text, referenceText, chatId, personaId } = TranslateRequestSchema.parse(
        await req.json(),
      );

      const agent = await resolveAgentForTranslate({ chatId, personaId });
      if (!agent) {
        throw new ValidationError(
          "No persona available for translation. Assign a persona to this chat or pass personaId.",
        );
      }

      const result = await translateService.translate(text, agent, referenceText);
      return Response.json(result);
    } catch (err) {
      return handleError(err);
    }
  },
};

async function resolveAgentForTranslate(input: {
  chatId?: string;
  personaId?: string;
}) {
  if (input.personaId) {
    try {
      return await agentService.getAgent(input.personaId);
    } catch {
      return null;
    }
  }

  if (!input.chatId) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new ValidationError("Not authenticated");

  const chat = await waChatRepo.getChatById(supabase, input.chatId);
  if (!chat) return null;

  const { data: account } = await supabase
    .from("wa_accounts")
    .select("user_id")
    .eq("id", chat.wa_account_id)
    .maybeSingle();

  if (!account || account.user_id !== user.id) return null;

  const persona = await resolvePersonaForChat(supabase, user.id, chat);
  return persona.agent;
}
