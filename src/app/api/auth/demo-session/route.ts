import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.AVELONN_LOCAL_DEMO !== "1" ||
    isSupabaseConfigured()
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("avelonn_demo_session", "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("avelonn_demo_session");
  return response;
}
