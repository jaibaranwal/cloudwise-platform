export interface WorkloadTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  isExampleProfile: true;
  users: number;
  storageGb: number;
  egressGb: number;
  requiresOsControl: boolean;
  dataMustStayOnPrem: boolean;
  appType: "custom" | "ready_made";
  prefersManagedRuntime: boolean;
  needsExternalCloudConnectivity: boolean;
  sharedCommunityGovernance: boolean;
  /** 24 hourly request-per-second values (00:00 to 23:00). */
  hourlyRps: number[];
}

/**
 * Example traffic profiles for rapid evaluation.
 * All profiles are editable inside the Workload Analyzer and are clearly
 * labelled as example traffic profiles.
 */
export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "enterprise-erp",
    name: "Enterprise ERP Suite",
    category: "Business Operations",
    description:
      "Example traffic profile for a high-trust internal ERP platform with strong daytime office hours demand and strict private data residency.",
    isExampleProfile: true,
    users: 2500,
    storageGb: 320,
    egressGb: 180,
    requiresOsControl: false,
    dataMustStayOnPrem: true,
    appType: "custom",
    prefersManagedRuntime: true,
    needsExternalCloudConnectivity: true,
    sharedCommunityGovernance: false,
    hourlyRps: [
      18, 14, 12, 12, 15, 22, 45, 95, 185, 260, 295, 310,
      240, 275, 290, 265, 230, 165, 90, 55, 38, 30, 24, 20,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery Platform",
    category: "Consumer Marketplace",
    description:
      "Example traffic profile showing sharp lunch and dinner ordering spikes with low overnight demand and managed cloud scaling.",
    isExampleProfile: true,
    users: 5000,
    storageGb: 120,
    egressGb: 450,
    requiresOsControl: false,
    dataMustStayOnPrem: false,
    appType: "custom",
    prefersManagedRuntime: true,
    needsExternalCloudConnectivity: true,
    sharedCommunityGovernance: false,
    hourlyRps: [
      35, 22, 15, 12, 14, 20, 42, 75, 95, 115, 155, 290,
      380, 310, 165, 125, 140, 195, 340, 520, 490, 330, 180, 85,
    ],
  },
  {
    id: "ecommerce",
    name: "E-Commerce Storefront",
    category: "Digital Retail",
    description:
      "Example traffic profile representing steady browsing traffic punctuated by evening promotional bursts and high media egress.",
    isExampleProfile: true,
    users: 12000,
    storageGb: 500,
    egressGb: 950,
    requiresOsControl: true,
    dataMustStayOnPrem: false,
    appType: "custom",
    prefersManagedRuntime: false,
    needsExternalCloudConnectivity: true,
    sharedCommunityGovernance: false,
    hourlyRps: [
      85, 60, 45, 38, 42, 65, 110, 175, 240, 310, 360, 390,
      410, 385, 355, 370, 425, 495, 580, 640, 610, 480, 290, 160,
    ],
  },
  {
    id: "saas-app",
    name: "B2B SaaS Workspace",
    category: "Productivity Software",
    description:
      "Example traffic profile for a ready-to-use multi-tenant collaboration tool with smooth workday utilization.",
    isExampleProfile: true,
    users: 450,
    storageGb: 150,
    egressGb: 220,
    requiresOsControl: false,
    dataMustStayOnPrem: false,
    appType: "ready_made",
    prefersManagedRuntime: true,
    needsExternalCloudConnectivity: true,
    sharedCommunityGovernance: false,
    hourlyRps: [
      12, 10, 8, 8, 10, 16, 30, 58, 115, 165, 185, 175,
      140, 170, 188, 180, 160, 120, 72, 44, 28, 22, 18, 14,
    ],
  },
  {
    id: "content-platform",
    name: "Media & Content Platform",
    category: "Publishing & Streaming",
    description:
      "Example traffic profile with heavy outbound bandwidth, global daytime-to-late-night readership, and shared regional governance option.",
    isExampleProfile: true,
    users: 8500,
    storageGb: 850,
    egressGb: 2400,
    requiresOsControl: false,
    dataMustStayOnPrem: false,
    appType: "custom",
    prefersManagedRuntime: true,
    needsExternalCloudConnectivity: true,
    sharedCommunityGovernance: true,
    hourlyRps: [
      120, 90, 68, 52, 48, 60, 95, 150, 215, 270, 300, 320,
      340, 330, 315, 335, 370, 420, 470, 510, 495, 430, 320, 210,
    ],
  },
];

export const DEFAULT_TEMPLATE = WORKLOAD_TEMPLATES[1]!; // Food Delivery Platform
