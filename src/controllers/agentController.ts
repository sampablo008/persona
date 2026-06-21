import { handleError } from "@/lib/apiError";
import { ForbiddenError } from "@/lib/errors";
import { requireAdminProfile } from "@/lib/viewerProfile";
import { CreateAgentSchema } from "@/schemas/agent";
import { agentService } from "@/services/agentService";

async function requireAdminForMutation(): Promise<void> {
  const profile = await requireAdminProfile();
  if (profile.role !== "admin") {
    throw new ForbiddenError("Only admins can manage personas");
  }
}

export const agentController = {
  async list(): Promise<Response> {
    try {
      const agents = await agentService.listAgents();
      return Response.json({ agents });
    } catch (err) {
      return handleError(err);
    }
  },

  async create(req: Request): Promise<Response> {
    try {
      await requireAdminForMutation();
      const body = CreateAgentSchema.parse(await req.json());
      const agent = await agentService.createAgent(body);
      return Response.json({ agent }, { status: 201 });
    } catch (err) {
      return handleError(err);
    }
  },

  async get(id: string): Promise<Response> {
    try {
      const agent = await agentService.getAgent(id);
      return Response.json({ agent });
    } catch (err) {
      return handleError(err);
    }
  },

  async update(id: string, req: Request): Promise<Response> {
    try {
      await requireAdminForMutation();
      const body = await req.json();
      const agent = await agentService.updateAgent(id, body);
      return Response.json({ agent });
    } catch (err) {
      return handleError(err);
    }
  },

  async remove(id: string): Promise<Response> {
    try {
      await requireAdminForMutation();
      await agentService.deleteAgent(id);
      return Response.json({ ok: true });
    } catch (err) {
      return handleError(err);
    }
  },
};
