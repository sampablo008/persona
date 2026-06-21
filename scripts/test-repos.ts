import { agentRepo } from "../src/repositories/agentRepo";
import { agentService } from "../src/services/agentService";
import { leadRepo } from "../src/repositories/leadRepo";
import { sessionRepo } from "../src/repositories/sessionRepo";
import { DEFAULT_MODELS } from "../src/lib/providerConstants";
import { DEFAULT_COMMUNICATION_STYLE } from "../src/schemas/style";

async function main() {
  const agent = await agentService.createAgent({
    name: "Test Agent",
    personaRaw: "Friendly and concise sales assistant.",
    goal: "Qualify leads and book demos.",
    provider: "openrouter",
    model: DEFAULT_MODELS.openrouter,
    temperature: 0.7,
    tools: ["capture_lead"],
    greeting: "Hi! How can I help you today?",
    communicationStyle: DEFAULT_COMMUNICATION_STYLE,
  });
  console.log("Created agent:", agent.id);

  const session = await sessionRepo.create(agent.id);
  console.log("Created session:", session.id);

  await sessionRepo.appendMessage(session.id, {
    id: "msg-1",
    role: "user",
    content: "Hello",
    createdAt: new Date().toISOString(),
  });

  const messages = await sessionRepo.getMessages(session.id);
  console.log("Messages:", messages);

  const lead = await leadRepo.create({
    agentId: agent.id,
    sessionId: session.id,
    name: "Jane Doe",
    email: "jane@example.com",
    notes: "Interested in demo",
  });
  console.log("Created lead:", lead.id);

  const leads = await leadRepo.listByAgent(agent.id);
  console.log("Leads:", leads.length);

  await agentRepo.remove(agent.id);
  console.log("Cleanup complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
