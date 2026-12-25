import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSession } from "@/lib/authentication/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const idA = url.searchParams.get("a");
  const idB = url.searchParams.get("b");

  if (!idA || !idB) {
    return NextResponse.json(
      { error: "Query parameters 'a' and 'b' scenario IDs are required." },
      { status: 400 }
    );
  }

  try {
    const session = await getSession();
    const scenarios = await prisma.scenario.findMany({
      where: {
        id: { in: [idA, idB] },
      },
      include: {
        recommendation: true,
        costEstimate: true,
      },
    });

    const a = scenarios.find((s) => s.id === idA);
    const b = scenarios.find((s) => s.id === idB);

    if (!a || !b) {
      return NextResponse.json(
        { error: "One or both requested scenarios were not found." },
        { status: 404 }
      );
    }

    const canAccess = (s: typeof a) =>
      s.isPublic || Boolean(session && s.ownerId === session.userId);

    if (!canAccess(a) || !canAccess(b)) {
      return NextResponse.json(
        { error: "Unauthorized to compare private scenarios you do not own." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        a: {
          id: a.id,
          name: a.name,
          snapshot: a.costEstimate?.snapshotJson ?? null,
        },
        b: {
          id: b.id,
          name: b.name,
          snapshot: b.costEstimate?.snapshotJson ?? null,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Failed to compare scenarios:", err);
    return NextResponse.json(
      { error: "Unable to compare scenarios." },
      { status: 503 }
    );
  }
}
