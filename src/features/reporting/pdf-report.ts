"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { EstimateResponse } from "@/lib/calculations";
import { formatINR, formatPercent } from "@/lib/calculations/format";

/**
 * Generates a downloadable commercial-grade PDF architecture & cost report
 * directly in the browser using jsPDF + jspdf-autotable (zero server cost).
 */
export function downloadEstimatePdfReport(estimate: EstimateResponse): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const { workload, recommendation, costs, optimizer, breakEven } = estimate;
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band (Midnight Purple)
  doc.setFillColor(20, 16, 33);
  doc.rect(0, 0, pageWidth, 34, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("CloudWise", 14, 15);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(200, 194, 224);
  doc.text("Cloud Intelligence & Cost Optimization Report", 14, 22);
  doc.text(`Generated: ${new Date(estimate.calculatedAt).toLocaleString("en-IN")}`, 14, 28);

  doc.setTextColor(139, 110, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Rate Card v${estimate.rateCardVersion}`, pageWidth - 14, 22, { align: "right" });

  // Section 1: Workload Summary
  let y = 44;
  doc.setTextColor(23, 20, 34);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("1. Workload Summary", 14, y);
  y += 4;

  const sim = costs.simulations.iaasBestOnDemand;
  autoTable(doc, {
    startY: y,
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [109, 74, 255], textColor: 255 },
    head: [["Parameter", "Value", "Parameter", "Value"]],
    body: [
      ["Workload Name", workload.name, "Users", workload.users.toLocaleString("en-IN")],
      ["Peak Demand", `${sim.peakDemandRps.toFixed(0)} RPS`, "Average Demand", `${sim.avgDemandRps.toFixed(1)} RPS`],
      ["Storage", `${workload.storageGb} GB`, "Outgoing Transfer", `${workload.egressGb} GB/mo`],
      ["OS-Level Control", workload.requiresOsControl ? "Required" : "Not Required", "Local Data Residency", workload.dataMustStayOnPrem ? "Required" : "Not Required"],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // Section 2: Architecture Recommendation
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("2. Architecture Recommendation", 14, y);
  y += 5;

  doc.setFillColor(239, 235, 255);
  doc.roundedRect(14, y, pageWidth - 28, 22, 2, 2, "F");
  doc.setFontSize(11);
  doc.setTextColor(109, 74, 255);
  doc.text(
    `Recommended: ${recommendation.serviceModel}  ·  ${recommendation.deploymentModel} Deployment`,
    18,
    y + 7
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(40, 36, 56);
  doc.text(doc.splitTextToSize(recommendation.serviceRationale, pageWidth - 36), 18, y + 13);
  y += 30;

  // Section 3: Cost Comparison
  doc.setTextColor(23, 20, 34);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("3. Monthly Cost Comparison (INR)", 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    theme: "striped",
    styles: { fontSize: 8.5, cellPadding: 2.8 },
    headStyles: { fillColor: [20, 16, 33], textColor: 255 },
    head: [["Model", "Configuration", "Compute", "Storage", "Transfer", "Total/Mo", "SLA Breaches"]],
    body: costs.models.map((m) => [
      m.label,
      m.configurationDetail,
      formatINR(m.computeMonthly),
      formatINR(m.storageMonthly),
      formatINR(m.transferMonthly),
      formatINR(m.totalMonthly),
      m.slaBreachHours === 0 ? "0 hrs" : `${m.slaBreachHours} hrs`,
    ]),
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // Section 4: Elasticity & Mixed-Plan Optimization
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("4. Elasticity & Optimization Summary", 14, y);
  y += 4;

  const opt = optimizer.optimal;
  autoTable(doc, {
    startY: y,
    theme: "grid",
    styles: { fontSize: 8.5, cellPadding: 2.8 },
    headStyles: { fillColor: [15, 184, 155], textColor: 255 },
    head: [["Metric", "Result"]],
    body: [
      ["Best On-Demand IaaS Tier", sim.modelLabel],
      ["Elasticity Monthly Savings vs Fixed Peak", formatINR(sim.monthlyMoneySaved)],
      ["Dynamic Over-Provisioning Waste", formatPercent(sim.dynamicOverProvisionWastePercent)],
      ["Fixed Peak Over-Provisioning Waste", formatPercent(sim.fixedOverProvisionWastePercent)],
      ["On-Demand SLA Compliance", `${formatPercent(sim.slaCompliantPercent)} (${sim.slaBreachCount} breach hr)`],
      ["Optimal Mixed Plan", `${opt.tierLabel} · ${opt.reservedBaseInstances} reserved base + on-demand burst`],
      ["Mixed Plan Monthly Total", `${formatINR(opt.totalMonthly)} (saves ${formatINR(opt.savingsVsOnDemandMonthly)} vs on-demand)`],
      ["Break-Even Analysis (Cash Flow)", breakEven.statusMessage],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // Section 5: Assumptions & Limitations
  if (y > 240) {
    doc.addPage();
    y = 20;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("5. Assumptions & Methodology", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(78, 74, 94);
  for (const assumption of costs.assumptions) {
    const lines = doc.splitTextToSize(`• ${assumption}`, pageWidth - 28);
    doc.text(lines, 14, y);
    y += lines.length * 4 + 1.5;
  }

  doc.setFontSize(8);
  doc.setTextColor(120, 115, 135);
  doc.text(
    "CloudWise · Make smarter cloud decisions. Before you deploy. Benchmark figures use the fixed CloudWise rate card.",
    14,
    doc.internal.pageSize.getHeight() - 10
  );

  const safeName = workload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  doc.save(`cloudwise-report-${safeName || "workload"}.pdf`);
}
