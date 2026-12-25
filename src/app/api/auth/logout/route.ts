import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/authentication/session";

export const dynamic = "force-dynamic";

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true }, { status: 200 });
}
