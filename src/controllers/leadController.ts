import { handleError } from "@/lib/apiError";
import { CreateLeadSchema } from "@/schemas/lead";
import { leadService } from "@/services/leadService";

export const leadController = {
  async list(agentId: string): Promise<Response> {
    try {
      const leads = await leadService.listLeads(agentId);
      return Response.json({ leads });
    } catch (err) {
      return handleError(err);
    }
  },

  async create(req: Request): Promise<Response> {
    try {
      const body = CreateLeadSchema.parse(await req.json());
      const lead = await leadService.captureLead(body);
      return Response.json({ lead }, { status: 201 });
    } catch (err) {
      return handleError(err);
    }
  },
};
