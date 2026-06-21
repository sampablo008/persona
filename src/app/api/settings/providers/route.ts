import { getProviderEnvStatus } from "@/lib/providerEnv";
import { ProviderSettingsResponseSchema } from "@/schemas/settings";

export const runtime = "edge";

export async function GET() {
  const providers = getProviderEnvStatus();
  const body = ProviderSettingsResponseSchema.parse({ providers });
  return Response.json(body);
}
