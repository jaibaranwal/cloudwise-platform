import { NextResponse } from "next/server";
import { getSession } from "@/lib/authentication/session";
import { isDatabaseConfigured } from "@/lib/database/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  return NextResponse.json(
    {
      authenticated: Boolean(session),
      user: session
        ? {
            id: session.userId,
            email: session.email,
            name: session.name,
            role: session.role,
          }
        : null,
      databaseConfigured: isDatabaseConfigured(),
    },
    { status: 200 }
  );
}
