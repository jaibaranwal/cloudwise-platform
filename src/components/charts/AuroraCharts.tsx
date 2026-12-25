"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import type {
  BreakEvenAnalysis,
  CostComparisonResult,
  ElasticitySimulation,
} from "@/lib/calculations";
import { formatCompactINR, formatINR } from "@/lib/calculations/format";

const TOOLTIP_STYLE = {
  backgroundColor: "var(--cw-surface)",
  border: "1px solid var(--cw-border)",
  borderRadius: "10px",
  fontSize: "12px",
  color: "var(--cw-ink)",
  boxShadow: "var(--cw-shadow-md)",
};

export function TrafficCapacityChart({
  simulation,
  height = 280,
}: {
  simulation: ElasticitySimulation;
  height?: number;
}) {
  const data = simulation.hours.map((h) => ({
    label: h.label,
    demandRps: h.demandRps,
    effectiveCapacityRps: Math.round(h.effectiveCapacityRps),
    fixedPeakEffectiveRps: Math.round(
      h.fixedPeakInstances * simulation.effectiveCapacityPerInstanceRps
    ),
    slaBreach: h.slaBreach ? h.demandRps : null,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="cwDemandFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6D4AFF" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#6D4AFF" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="cwCapFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0FB89B" stopOpacity={0.14} />
              <stop offset="95%" stopColor="#0FB89B" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--cw-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
            interval={2}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Area
            type="stepAfter"
            dataKey="effectiveCapacityRps"
            name="Active Target Capacity (70%)"
            stroke="#0FB89B"
            strokeWidth={2}
            fill="url(#cwCapFill)"
          />
          <Area
            type="monotone"
            dataKey="demandRps"
            name="Traffic Demand (RPS)"
            stroke="#6D4AFF"
            strokeWidth={2.4}
            fill="url(#cwDemandFill)"
          />
          <Line
            type="monotone"
            dataKey="fixedPeakEffectiveRps"
            name="Fixed Peak Capacity"
            stroke="#D98A1C"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="slaBreach"
            name="SLA Breach Hour"
            stroke="#D9465F"
            strokeWidth={0}
            dot={{ r: 5, fill: "#D9465F", strokeWidth: 2, stroke: "#fff" }}
            activeDot={{ r: 6 }}
            connectNulls={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function InstancesChart({
  simulation,
  height = 250,
}: {
  simulation: ElasticitySimulation;
  height?: number;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={simulation.hours} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--cw-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
            interval={2}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="stepAfter"
            dataKey="requiredInstances"
            name="Required Instances"
            stroke="#6D4AFF"
            strokeWidth={2.2}
            dot={false}
          />
          <Line
            type="stepAfter"
            dataKey="activeInstances"
            name="Active (1h Delay)"
            stroke="#0FB89B"
            strokeWidth={2.2}
            dot={false}
          />
          <Line
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak"
            stroke="#D98A1C"
            strokeWidth={1.6}
            strokeDasharray="4 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CostDistributionChart({
  costs,
  height = 280,
}: {
  costs: CostComparisonResult;
  height?: number;
}) {
  const data = costs.models.map((m) => ({
    name: m.label.replace("On-Demand ", "OD "),
    Compute: Math.round(m.computeMonthly),
    Storage: Math.round(m.storageMonthly),
    Transfer: Math.round(m.transferMonthly),
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--cw-border)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactINR(Number(v))}
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: unknown) => formatINR(Number(value))}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar dataKey="Compute" stackId="cost" fill="#6D4AFF" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="cost" fill="#0FB89B" />
          <Bar dataKey="Transfer" stackId="cost" fill="#D98A1C" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProvisioningWasteChart({
  simulation,
  height = 230,
}: {
  simulation: ElasticitySimulation;
  height?: number;
}) {
  const data = simulation.hours.map((h) => ({
    label: h.label,
    unused: Math.round(h.unusedCapacityRps),
    deficit: Math.round(h.deficitRps),
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--cw-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
            interval={2}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar dataKey="unused" name="Unused Capacity (RPS)" fill="#D98A1C" radius={[4, 4, 0, 0]} />
          <Bar dataKey="deficit" name="SLA Deficit (RPS)" fill="#D9465F" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BreakEvenChart({
  breakEven,
  height = 280,
}: {
  breakEven: BreakEvenAnalysis;
  height?: number;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={breakEven.series} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--cw-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
            interval={5}
          />
          <YAxis
            tickFormatter={(v) => formatCompactINR(Number(v))}
            tick={{ fontSize: 11, fill: "var(--cw-ink-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: unknown) => formatINR(Number(value))}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          {breakEven.breakEvenMonth !== null && (
            <ReferenceLine
              x={`M${breakEven.breakEvenMonth}`}
              stroke="#0FB89B"
              strokeDasharray="4 4"
              label={{
                value: `Break-even M${breakEven.breakEvenMonth}`,
                position: "top",
                fill: "#0FB89B",
                fontSize: 11,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="onPremiseCumulativeCash"
            name="On-Premise Cumulative Cash"
            stroke="#3B4B7A"
            strokeWidth={2.4}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="cloudCumulativeCash"
            name={`${breakEven.cloudModelLabel} Cumulative Cash`}
            stroke="#6D4AFF"
            strokeWidth={2.4}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
