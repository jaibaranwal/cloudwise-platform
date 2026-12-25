import type { WorkloadInput } from "@/lib/validation/workload";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface DecisionRule {
  id: string;
  category: "service" | "deployment";
  priority: number;
  outcome: ServiceModel | DeploymentModel;
  title: string;
  condition: string;
  rationale: string;
}

/**
 * Canonical, deterministic rulebook rendered identically on /how-we-decide
 * and executed inside recommendArchitecture(). AI never overrides these rules.
 */
export const DECISION_RULES: DecisionRule[] = [
  {
    id: "SVC-01",
    category: "service",
    priority: 1,
    outcome: "IaaS",
    title: "OS-Level Control Requirement",
    condition: "requiresOsControl === true",
    rationale:
      "Workloads requiring kernel tuning, custom OS packages, or direct hypervisor-level networking cannot run on restricted managed runtimes or turnkey SaaS.",
  },
  {
    id: "SVC-02",
    category: "service",
    priority: 2,
    outcome: "SaaS",
    title: "Ready-Made Software Selection",
    condition: "requiresOsControl === false && appType === 'ready_made'",
    rationale:
      "Standardized business software with no OS customization requirement avoids infrastructure engineering overhead by adopting per-user SaaS subscriptions.",
  },
  {
    id: "SVC-03",
    category: "service",
    priority: 3,
    outcome: "PaaS",
    title: "Custom App with Managed Runtime",
    condition: "requiresOsControl === false && appType === 'custom' && prefersManagedRuntime === true",
    rationale:
      "Custom applications without OS-level dependencies gain faster delivery, automated patching, and incremental horizontal scaling on a managed PaaS runtime.",
  },
  {
    id: "SVC-04",
    category: "service",
    priority: 4,
    outcome: "IaaS",
    title: "Custom App with Unmanaged Infrastructure",
    condition: "requiresOsControl === false && appType === 'custom' && prefersManagedRuntime === false",
    rationale:
      "Teams opting out of managed runtimes retain full deployment topology and instance-tier control with IaaS compute.",
  },
  {
    id: "DEP-01",
    category: "deployment",
    priority: 1,
    outcome: "Hybrid",
    title: "Local Data Residency with External Connectivity",
    condition: "dataMustStayOnPrem === true && needsExternalCloudConnectivity === true",
    rationale:
      "Sensitive data stays strictly on dedicated local infrastructure while external-facing APIs, burst compute, or distributed integrations connect over a controlled hybrid boundary.",
  },
  {
    id: "DEP-02",
    category: "deployment",
    priority: 2,
    outcome: "Private",
    title: "Strict Isolated Data Residency",
    condition: "dataMustStayOnPrem === true && needsExternalCloudConnectivity === false",
    rationale:
      "When data must remain on-site with no external cloud connectivity requirement, a single-tenant Private deployment enforces complete isolation.",
  },
  {
    id: "DEP-03",
    category: "deployment",
    priority: 3,
    outcome: "Community",
    title: "Shared Multi-Organization Governance",
    condition: "dataMustStayOnPrem === false && sharedCommunityGovernance === true",
    rationale:
      "Consortiums or partner organizations sharing compliance frameworks and operational governance benefit from pooled Community cloud infrastructure.",
  },
  {
    id: "DEP-04",
    category: "deployment",
    priority: 4,
    outcome: "Public",
    title: "Unrestricted Elastic Workload",
    condition: "dataMustStayOnPrem === false && sharedCommunityGovernance === false",
    rationale:
      "Without residency mandates or shared-governance constraints, Public cloud delivers the lowest entry cost and maximum elastic capacity.",
  },
];

export interface AlternativeEvaluation {
  model: ServiceModel | DeploymentModel;
  category: "service" | "deployment";
  selected: boolean;
  reason: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceRuleId: string;
  deploymentRuleId: string;
  serviceRationale: string;
  deploymentRationale: string;
  inputConditions: Array<{ label: string; value: string }>;
  rulesTriggered: DecisionRule[];
  alternatives: AlternativeEvaluation[];
}

export function recommendArchitecture(workload: WorkloadInput): RecommendationResult {
  let serviceModel: ServiceModel;
  let serviceRuleId: string;
  let serviceRationale: string;

  if (workload.requiresOsControl) {
    serviceModel = "IaaS";
    serviceRuleId = "SVC-01";
    serviceRationale =
      "Selected IaaS because the workload requires OS-level control. Managed PaaS and SaaS platforms restrict direct operating system access.";
  } else if (workload.appType === "ready_made") {
    serviceModel = "SaaS";
    serviceRuleId = "SVC-02";
    serviceRationale =
      "Selected SaaS because the workload uses ready-to-use software with no OS-level control requirements, eliminating compute operations overhead.";
  } else if (workload.prefersManagedRuntime) {
    serviceModel = "PaaS";
    serviceRuleId = "SVC-03";
    serviceRationale =
      "Selected PaaS because this is a custom application preferring a managed runtime without OS-level control, streamlining deployment and scaling.";
  } else {
    serviceModel = "IaaS";
    serviceRuleId = "SVC-04";
    serviceRationale =
      "Selected IaaS because this custom application explicitly opts out of a managed runtime, prioritizing full VM tier and configuration control.";
  }

  let deploymentModel: DeploymentModel;
  let deploymentRuleId: string;
  let deploymentRationale: string;

  if (workload.dataMustStayOnPrem && workload.needsExternalCloudConnectivity) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "DEP-01";
    deploymentRationale =
      "Selected Hybrid deployment because primary data must remain on-site while external cloud connectivity is required for integrations or burst capacity.";
  } else if (workload.dataMustStayOnPrem) {
    deploymentModel = "Private";
    deploymentRuleId = "DEP-02";
    deploymentRationale =
      "Selected Private deployment because data must remain strictly on-site with no external public cloud connectivity requirement.";
  } else if (workload.sharedCommunityGovernance) {
    deploymentModel = "Community";
    deploymentRuleId = "DEP-03";
    deploymentRationale =
      "Selected Community deployment because multiple participating organizations share infrastructure governance and compliance requirements.";
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "DEP-04";
    deploymentRationale =
      "Selected Public deployment because there are no on-site data residency mandates or shared community governance constraints.";
  }

  const triggeredIds = new Set([serviceRuleId, deploymentRuleId]);
  const rulesTriggered = DECISION_RULES.filter((r) => triggeredIds.has(r.id));

  const serviceAlternatives: AlternativeEvaluation[] = (["IaaS", "PaaS", "SaaS"] as const).map(
    (model) => {
      if (model === serviceModel) {
        return { model, category: "service", selected: true, reason: serviceRationale };
      }
      if (model === "IaaS") {
        return {
          model,
          category: "service",
          selected: false,
          reason:
            "Not selected because OS-level control is not required and managed runtime or turnkey software reduces operational overhead.",
        };
      }
      if (model === "PaaS") {
        return {
          model,
          category: "service",
          selected: false,
          reason: workload.requiresOsControl
            ? "Not selected because PaaS abstracts away the operating system, conflicting with the OS-level control requirement."
            : workload.appType === "ready_made"
              ? "Not selected because ready-made software removes the need to operate a custom application runtime."
              : "Not selected because managed runtime preference is turned off for this custom workload.",
        };
      }
      return {
        model,
        category: "service",
        selected: false,
        reason: workload.requiresOsControl
          ? "Not selected because turnkey SaaS provides no OS-level control."
          : "Not selected because a custom application requires dedicated build and runtime control not offered by ready-made SaaS.",
      };
    }
  );

  const deploymentAlternatives: AlternativeEvaluation[] = (
    ["Public", "Private", "Hybrid", "Community"] as const
  ).map((model) => {
    if (model === deploymentModel) {
      return { model, category: "deployment", selected: true, reason: deploymentRationale };
    }
    if (model === "Public") {
      return {
        model,
        category: "deployment",
        selected: false,
        reason: workload.dataMustStayOnPrem
          ? "Not selected because data residency requires keeping core data on-site."
          : "Not selected because shared community governance was requested.",
      };
    }
    if (model === "Private") {
      return {
        model,
        category: "deployment",
        selected: false,
        reason: workload.dataMustStayOnPrem
          ? "Not selected because external cloud connectivity is required alongside on-site data residency."
          : "Not selected because strict single-tenant isolation is not required by the workload constraints.",
      };
    }
    if (model === "Hybrid") {
      return {
        model,
        category: "deployment",
        selected: false,
        reason: workload.dataMustStayOnPrem
          ? "Not selected because external cloud connectivity is not required."
          : "Not selected because data does not need to remain on-site, making multi-environment hybrid complexity unnecessary.",
      };
    }
    return {
      model,
      category: "deployment",
      selected: false,
      reason: workload.dataMustStayOnPrem
        ? "Not selected because single-organization on-site residency overrides shared community infrastructure."
        : "Not selected because shared multi-organization governance is not enabled for this workload.",
    };
  });

  return {
    serviceModel,
    deploymentModel,
    serviceRuleId,
    deploymentRuleId,
    serviceRationale,
    deploymentRationale,
    inputConditions: [
      { label: "OS-Level Control Required", value: workload.requiresOsControl ? "Yes" : "No" },
      { label: "Data Must Stay On-Site", value: workload.dataMustStayOnPrem ? "Yes" : "No" },
      {
        label: "Application Type",
        value: workload.appType === "ready_made" ? "Ready-to-use software" : "Custom application",
      },
      { label: "Managed Runtime Preferred", value: workload.prefersManagedRuntime ? "Yes" : "No" },
      {
        label: "External Cloud Connectivity",
        value: workload.needsExternalCloudConnectivity ? "Yes" : "No",
      },
      {
        label: "Shared Community Governance",
        value: workload.sharedCommunityGovernance ? "Yes" : "No",
      },
    ],
    rulesTriggered,
    alternatives: [...serviceAlternatives, ...deploymentAlternatives],
  };
}
