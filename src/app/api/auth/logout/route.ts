import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function POST() {
  await signOut();
  return NextResponse.json({ ok: true });
}

/** Link-based sign out from the navbar (more reliable than client onClick). */
export async function GET(request: NextRequest) {
  await signOut();
  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}
