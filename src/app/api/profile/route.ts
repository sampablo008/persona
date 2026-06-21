import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleError } from "@/lib/apiError";
import * as profileRepo from "@/repositories/profileRepo";
import { getCurrentProfile } from "@/services/profileService";
import { UpdateProfileSchema } from "@/schemas/profile";

export const runtime = "nodejs";

export async function GET() {
  try {
    const profile = await getCurrentProfile();
    if (!profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json(profile);
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400 },
      );
    }

    const profile = await profileRepo.updateProfile(supabase, user.id, parsed.data);
    return NextResponse.json(profile);
  } catch (err) {
    return handleError(err);
  }
}
