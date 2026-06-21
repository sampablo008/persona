import { z } from "zod";
import { ProviderEnum } from "@/schemas/enums";

export const ProviderEnvStatusSchema = z.object({
  id: ProviderEnum,
  label: z.string(),
  envKey: z.string(),
  configured: z.boolean(),
});

export const ProviderSettingsResponseSchema = z.object({
  providers: z.array(ProviderEnvStatusSchema),
});

export type ProviderSettingsResponse = z.infer<
  typeof ProviderSettingsResponseSchema
>;
