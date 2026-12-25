# Calculation Methodology

All calculations execute in full floating-point precision. Currency values are rounded only at display time via `formatINR()`.

## 1. Instance Sizing

```text
effectiveCapacity = rawCapacityRps * 0.70
instancesNeeded   = max(1, ceil(requestsPerSecond / effectiveCapacity))
```

## 2. Monthly Period

- Standard month = `30 days` = `720 hours`.
- The configured 24-hour RPS curve is repeated across all 30 days.

## 3. Compute Cost Models

1. **On-Demand IaaS:** Evaluates Small (`₹4/hr`, 100 RPS), Medium (`₹8/hr`, 200 RPS), and Large (`₹16/hr`, 400 RPS) under 24-hour elastic simulation and selects the lowest-cost valid tier.
2. **Reserved IaaS:** Peak required instances × hourly rate × `0.60` (40% discount) × `720 hours`, evaluated across all three tiers.
3. **PaaS:** `₹6/hr`, 150 RPS capacity, scaling at most `+1 instance/hour`.
4. **SaaS:** `users × ₹150/month` with unlimited compute capacity.
5. **On-Premise:** `servers = max(1, ceil(peakRps / (400 × 0.70)))`.
   - Monthly amortized hardware = `(servers × ₹2,40,000) / 36`
   - Monthly upkeep = `servers × ₹3,000`
   - Cloud storage and egress fees are `₹0` because data resides on local hardware.

## 4. Storage & Transfer

- Storage = `storageGb × ₹2/GB-month`
- Outgoing transfer = `egressGb × ₹5/GB`

## 5. Elasticity Simulation Assumptions

- Hour 0 starts provisioned for hour 0 demand (minimum 1 instance).
- A demand increase observed in hour `t - 1` triggers capacity that activates in hour `t` (1-hour scale-up delay).
- PaaS is capped at `+1` added instance per hour.
- Scale-down adjusts to the prior hour's required count (minimum 1 instance).
- An SLA breach is recorded for any hour where `activeInstances < requiredInstances` or `demandRps > activeEffectiveCapacity`.

## 6. Mixed-Plan Optimizer

Exhaustively evaluates every `(tier, reservedBaseInstances)` combination for `tier ∈ {Small, Medium, Large}` and `0 ≤ reservedBaseInstances ≤ peakRequiredInstances`. Reserved base instances stay active 24×7 at 40% discount (all 720 monthly hours); burst instances above the reserved floor incur on-demand hourly rates with a 1-hour lag.

The **primary optimal configuration** is strictly the cheapest candidate with **zero SLA-breach hours**. Any cheaper candidates that experience SLA breaches are surfaced separately as `cheaperTradeOffs` so capacity shortfalls are never hidden.

## 7. Cash-Flow Break-Even Analysis

Strictly separated from accounting amortization:
- Month 0 On-Premise Cash = `servers × ₹2,40,000` (upfront CapEx)
- Month `m` On-Premise Cash = `upfrontCapEx + m × (servers × ₹3,000)`
- Month `m` Cloud Cash = `m × selectedCloudMonthlyTotal`
- Break-even month is the smallest `m ≥ 1` where `cloudCumulativeCash ≥ onPremiseCumulativeCash`.
