import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSession } from "@/lib/authentication/session";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const url = new URL(request.url);
  const shareToken = url.searchParams.get("share");

  try {
    const scenario = await prisma.scenario.findUnique({
      where: { id },
      include: {
        workload: { include: { trafficProfile: true } },
        recommendation: true,
        costEstimate: true,
        shares: { select: { token: true, expiresAt: true } },
      },
    });

    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }

    const session = await getSession();
    const isOwner = Boolean(session && scenario.ownerId && scenario.ownerId === session.userId);
    const hasValidShare = Boolean(
      shareToken &&
        scenario.shares.some(
          (sh) =>
            sh.token === shareToken &&
            (!sh.expiresAt || sh.expiresAt.getTime() > Date.now())
        )
    );

    if (!scenario.isPublic && !isOwner && !hasValidShare) {
      return NextResponse.json(
        { error: "You do not have permission to view this scenario." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        id: scenario.id,
        name: scenario.name,
        description: scenario.description,
        isPublic: scenario.isPublic,
        isOwner,
        shareToken: scenario.shares[0]?.token ?? null,
        createdAt: scenario.createdAt,
        updatedAt: scenario.updatedAt,
        snapshot: scenario.costEstimate?.snapshotJson ?? null,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Failed to fetch scenario:", err);
    return NextResponse.json(
      { error: "Unable to retrieve scenario." },
      { status: 503 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required to delete scenarios." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const scenario = await prisma.scenario.findUnique({ where: { id } });
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }

    if (scenario.ownerId !== session.userId) {
      return NextResponse.json(
        { error: "Only the scenario owner can delete this scenario." },
        { status: 403 }
      );
    }

    await prisma.scenario.delete({ where: { id } });
    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "scenario.deleted",
        entityType: "Scenario",
        entityId: id,
      },
    });

    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    console.error("Failed to delete scenario:", err);
    return NextResponse.json(
      { error: "Unable to delete scenario." },
      { status: 503 }
    );
  }
}
