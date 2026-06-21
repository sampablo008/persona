import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError } from "@/lib/apiError";
import { ForbiddenError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { requireAdminProfile } from "@/lib/viewerProfile";
import * as profileRepo from "@/repositories/profileRepo";
import * as usageRepo from "@/repositories/usageRepo";
import { UserRoleSchema } from "@/schemas/role";

export const runtime = "nodejs";

const PatchRoleSchema = z.object({
  user_id: z.string().uuid(),
  role: UserRoleSchema,
});

export async function GET() {
  try {
    await requireAdminProfile();
    const supabase = await createClient();
    const viewer = await requireAdminProfile();
    const profiles = await profileRepo.listProfiles(supabase);
    const today = new Date().toISOString().slice(0, 10);

    const users = await Promise.all(
      profiles.map(async (p) => ({
        ...p,
        suggestions_today: await usageRepo.getUserUsageToday(supabase, p.id),
        is_self: p.id === viewer.id,
      })),
    );

    return NextResponse.json({ users });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const viewer = await requireAdminProfile();
    const body: unknown = await request.json();
    const parsed = PatchRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    if (parsed.data.user_id === viewer.id && parsed.data.role !== "admin") {
      throw new ForbiddenError("You cannot demote yourself");
    }

    const supabase = await createClient();
    const updated = await profileRepo.updateProfileRole(
      supabase,
      parsed.data.user_id,
      parsed.data.role,
    );

    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleError(err);
  }
}
