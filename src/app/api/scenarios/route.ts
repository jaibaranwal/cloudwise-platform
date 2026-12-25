import { NextResponse } from "next/server";
import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getSession } from "@/lib/authentication/session";
import { saveScenarioSchema } from "@/lib/validation/workload";
import { estimateWorkload } from "@/lib/calculations";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        scenarios: [],
        databaseConfigured: false,
        message: "Database connection is not configured in this environment.",
      },
      { status: 200 }
    );
  }

  try {
    const session = await getSession();
    const where: Prisma.ScenarioWhereInput = session
      ? {
          OR: [{ ownerId: session.userId }, { isPublic: true }],
        }
      : { isPublic: true };

    const scenarios = await prisma.scenario.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        workload: {
          include: {
            trafficProfile: true,
          },
        },
        recommendation: true,
        costEstimate: true,
        shares: {
          select: { token: true, expiresAt: true },
          take: 1,
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return NextResponse.json(
      {
        databaseConfigured: true,
        scenarios: scenarios.map((s) => {
          const isOwner = Boolean(session && s.ownerId && s.ownerId === session.userId);
          return {
            id: s.id,
            name: s.name,
            description: s.description,
            isPublic: s.isPublic,
            isOwner,
            createdAt: s.createdAt,
            updatedAt: s.updatedAt,
            // Never expose share tokens in public/non-owner listings.
            shareToken: isOwner ? (s.shares[0]?.token ?? null) : null,
            serviceModel: s.recommendation?.serviceModel ?? null,
            deploymentModel: s.recommendation?.deploymentModel ?? null,
            lowestCostModel: s.costEstimate?.lowestCostModel ?? null,
            monthlyTotalInr: s.costEstimate?.monthlyTotalInr ?? 0,
            elasticitySavings: s.costEstimate?.elasticitySavings ?? 0,
            slaBreachHours: s.costEstimate?.slaBreachHours ?? 0,
            users: s.workload?.users ?? 0,
            peakRps: s.workload?.trafficProfile?.peakRps ?? 0,
          };
        }),
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Failed to list scenarios:", err);
    return NextResponse.json(
      { error: "Unable to load scenarios from database." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`scenarios-create:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Add DATABASE_URL to enable scenario persistence." },
      { status: 503 }
    );
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required. Please sign in to save scenarios." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Scenario validation failed.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  try {
    const { workload, isPublic } = parsed.data;
    const estimate = estimateWorkload(workload);

    const peakRps = Math.max(0, ...workload.hourlyRps);
    const minRps = Math.min(...workload.hourlyRps);
    const avgRps = workload.hourlyRps.reduce((sum, v) => sum + v, 0) / 24;
    // Share tokens are created only when the owner explicitly requests public sharing.
    const shareToken = isPublic ? crypto.randomBytes(18).toString("base64url") : null;

    const costMap = Object.fromEntries(
      estimate.costs.models.map((m) => [m.id, m.totalMonthly])
    );

    const created = await prisma.scenario.create({
      data: {
        name: workload.name,
        description: workload.description ?? null,
        // Always default to private unless the authenticated owner explicitly opts in.
        isPublic: Boolean(isPublic),
        ownerId: session.userId,
        workload: {
          create: {
            users: workload.users,
            storageGb: workload.storageGb,
            egressGb: workload.egressGb,
            requiresOsControl: workload.requiresOsControl,
            dataMustStayOnPrem: workload.dataMustStayOnPrem,
            appType: workload.appType,
            prefersManagedRuntime: workload.prefersManagedRuntime,
            needsExternalCloudConnectivity: workload.needsExternalCloudConnectivity,
            sharedCommunityGovernance: workload.sharedCommunityGovernance,
            templateId: workload.templateId ?? null,
            trafficProfile: {
              create: {
                label: workload.templateId ? `Template (${workload.templateId})` : "Custom 24h Curve",
                hourlyRps: workload.hourlyRps,
                peakRps,
                avgRps,
                minRps,
              },
            },
          },
        },
        recommendation: {
          create: {
            serviceModel: estimate.recommendation.serviceModel,
            deploymentModel: estimate.recommendation.deploymentModel,
            serviceRationale: estimate.recommendation.serviceRationale,
            deploymentRationale: estimate.recommendation.deploymentRationale,
            rulesTriggered: estimate.recommendation.rulesTriggered as unknown as Prisma.InputJsonValue,
            alternatives: estimate.recommendation.alternatives as unknown as Prisma.InputJsonValue,
          },
        },
        costEstimate: {
          create: {
            lowestCostModel: estimate.costs.lowestCostModel.label,
            monthlyTotalInr: estimate.costs.lowestCostModel.totalMonthly,
            iaasOnDemandTotal: costMap.iaas_on_demand ?? 0,
            iaasReservedTotal: costMap.iaas_reserved ?? 0,
            paasTotal: costMap.paas ?? 0,
            saasTotal: costMap.saas ?? 0,
            onPremiseTotal: costMap.on_premise ?? 0,
            storageCostMonthly: estimate.costs.storageMonthly,
            transferCostMonthly: estimate.costs.transferMonthly,
            elasticitySavings: estimate.costs.simulations.iaasBestOnDemand.monthlyMoneySaved,
            slaBreachHours: estimate.costs.simulations.iaasBestOnDemand.slaBreachCount,
            snapshotJson: estimate as unknown as Prisma.InputJsonValue,
          },
        },
        ...(shareToken
          ? {
              shares: {
                create: {
                  token: shareToken,
                },
              },
            }
          : {}),
      },
      include: {
        shares: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "scenario.created",
        entityType: "Scenario",
        entityId: created.id,
        metadata: { isPublic: created.isPublic },
      },
    });

    return NextResponse.json(
      {
        id: created.id,
        isPublic: created.isPublic,
        shareToken,
        shareUrl: shareToken
          ? `/scenario/${created.id}?share=${shareToken}`
          : `/scenario/${created.id}`,
        estimate,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Failed to create scenario:", err);
    return NextResponse.json(
      { error: "Unable to save scenario to database." },
      { status: 503 }
    );
  }
}
