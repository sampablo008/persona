import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { agentService } from "@/services/agentService";
import * as aiSettingsRepo from "@/repositories/aiSettingsRepo";
import * as waAccountRepo from "@/repositories/waAccountRepo";
import type { Agent } from "@/schemas/agent";
import type { Database } from "@/lib/supabase/types";

export type PersonaSource = "chat" | "account" | "settings" | "fallback" | "none";

export type ResolvedPersona = {
  agent: Agent | null;
  agentId: string | null;
  agentName: string | null;
  source: PersonaSource;
};

export async function resolvePersonaForChat(
  supabase: SupabaseClient<Database>,
  userId: string,
  chat: { persona_id: string | null; wa_account_id: string },
): Promise<ResolvedPersona> {
  const tryAgent = async (
    agentId: string | null | undefined,
    source: PersonaSource,
  ): Promise<ResolvedPersona | null> => {
    if (!agentId) return null;
    try {
      const agent = await agentService.getAgent(agentId);
      return {
        agent,
        agentId: agent.id,
        agentName: agent.name,
        source,
      };
    } catch {
      return null;
    }
  };

  const fromChat = await tryAgent(chat.persona_id, "chat");
  if (fromChat) return fromChat;

  const account = await waAccountRepo.getAccountById(supabase, chat.wa_account_id);
  if (account?.user_id === userId) {
    const fromAccount = await tryAgent(account.default_persona_id, "account");
    if (fromAccount) return fromAccount;
  }

  const settings = await aiSettingsRepo.getSettingsByUserId(supabase, userId);
  const fromSettings = await tryAgent(settings?.default_persona_id, "settings");
  if (fromSettings) return fromSettings;

  const agents = await agentService.listAgents();
  if (agents[0]) {
    return {
      agent: agents[0],
      agentId: agents[0].id,
      agentName: agents[0].name,
      source: "fallback",
    };
  }

  return { agent: null, agentId: null, agentName: null, source: "none" };
}
