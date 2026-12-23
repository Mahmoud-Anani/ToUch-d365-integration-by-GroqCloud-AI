import { round, type ManufacturingDataset } from '../erp';
import { computeManufacturingFacts, type ManufacturingFacts } from '../metrics';
import { optimizeInventory, type InventoryOptions, type InventoryResult } from './inventory';
import { solveProductionSchedule, type SchedulingOptions, type SchedulingResult } from './scheduling';
import type { Assumption, OptimizationRecommendation, OptimizationRun } from './types';

export interface ScenarioParameters {
  demandChangePct: number;
  leadTimeChangePct: number;
  scrapChangePct: number;
  capacityChangePct: number;
  priceChangePct: number;
  serviceLevel: number;
  orderingCost: number;
  carryingRate: number;
}

export interface ScenarioResult extends OptimizationRun {
  module: 'scenario';
  baseline: {
    weightedTardiness: number;
    onTimePct: number;
    reorderNowCount: number;
    stockoutRiskCount: number;
    safetyStockTotal: number;
    excessValue: number;
    capitalReleasePotential: number;
    totalActualCost: number;
    estimatedCost: number;
  };
  simulated: ScenarioResult['baseline'];
  deltas: Record<keyof ScenarioResult['baseline'], number>;
  inventory: InventoryResult;
  schedule: SchedulingResult;
  sensitivity: Array<{ parameter: string; changePct: number; metric: string; baseline: number; simulated: number; delta: number }>;
}

export const DEFAULT_SCENARIO: ScenarioParameters = {
  demandChangePct: 0,
  leadTimeChangePct: 0,
  scrapChangePct: 0,
  capacityChangePct: 0,
  priceChangePct: 0,
  serviceLevel: 0.95,
  orderingCost: 250,
  carryingRate: 0.20,
};

function clampPct(value: unknown, fallback: number, min = -80, max = 200): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

/** Applies scenario perturbations to a deep-cloned ERP dataset without mutating cached data. */
export function applyScenarioToDataset(
  data: ManufacturingDataset,
  params: ScenarioParameters,
): ManufacturingDataset {
  const clone: ManufacturingDataset = Object.fromEntries(
    Object.entries(data).map(([key, ds]) => [key, { ...ds, rows: ds.rows.map((r) => ({ ...r })) }]),
  ) as ManufacturingDataset;
  const demandFactor = 1 + params.demandChangePct / 100;
  const leadFactor = 1 + params.leadTimeChangePct / 100;
  const scrapFactor = 1 + params.scrapChangePct / 100;
  const priceFactor = 1 + params.priceChangePct / 100;

  for (const row of clone.productionOrders.rows) {
    if ('ScheduledQuantity' in row) row.ScheduledQuantity = Number(row.ScheduledQuantity || 0) * demandFactor;
    if ('RemainingReportAsFinishedQuantity' in row) row.RemainingReportAsFinishedQuantity = Number(row.RemainingReportAsFinishedQuantity || 0) * demandFactor;
    if ('StartedQuantity' in row) row.StartedQuantity = Number(row.StartedQuantity || 0) * demandFactor;
  }
  for (const row of clone.prodJournalBom.rows) {
    for (const field of ['InventConsump', 'BOMConsump', 'BOMScrap'] as const) {
      if (field in row) row[field] = Number(row[field] || 0) * demandFactor * scrapFactor;
    }
  }
  for (const row of clone.productionRouteTransactions.rows) {
    if ('ReportedErrorInventoryQuantity' in row) row.ReportedErrorInventoryQuantity = Number(row.ReportedErrorInventoryQuantity || 0) * scrapFactor;
    if ('CostAmount' in row) row.CostAmount = Number(row.CostAmount || 0) * priceFactor;
  }
  for (const row of clone.prodCalcTrans.rows) {
    if ('CostAmount' in row) row.CostAmount = Number(row.CostAmount || 0) * priceFactor;
    if ('RealCostAmount' in row) row.RealCostAmount = Number(row.RealCostAmount || 0) * priceFactor * (1 + params.scrapChangePct / 200);
  }
  for (const row of clone.itemPrices.rows) {
    if ('Price' in row) row.Price = Number(row.Price || 0) * priceFactor;
  }
  for (const row of clone.purchaseOrderLines.rows) {
    if ('PurchasePrice' in row) row.PurchasePrice = Number(row.PurchasePrice || 0) * priceFactor;
    if ('LineAmount' in row) row.LineAmount = Number(row.LineAmount || 0) * priceFactor;
    if ('ConfirmedDeliveryDate' in row && row.ConfirmedDeliveryDate) {
      const ms = Date.parse(String(row.ConfirmedDeliveryDate));
      if (Number.isFinite(ms)) row.ConfirmedDeliveryDate = new Date(ms + params.leadTimeChangePct / 100 * 14 * 86_400_000).toISOString();
    }
  }
  for (const row of clone.vendPackingSlipTrans.rows) {
    if ('DeliveryDate' in row && row.DeliveryDate) {
      const ms = Date.parse(String(row.DeliveryDate));
      if (Number.isFinite(ms)) row.DeliveryDate = new Date(ms + params.leadTimeChangePct / 100 * 14 * 86_400_000).toISOString();
    }
    if ('LineAmount_W' in row) row.LineAmount_W = Number(row.LineAmount_W || 0) * priceFactor;
  }
  return clone;
}

function snapshot(inventory: InventoryResult, schedule: SchedulingResult, facts: ManufacturingFacts) {
  return {
    weightedTardiness: schedule.metrics.totalWeightedTardiness,
    onTimePct: schedule.metrics.onTimePct,
    reorderNowCount: inventory.summary.reorderNowCount,
    stockoutRiskCount: inventory.summary.stockoutRiskCount,
    safetyStockTotal: round(inventory.policies.reduce((s, p) => s + (p.safetyStock ?? 0), 0), 2),
    excessValue: inventory.summary.totalExcessValue,
    capitalReleasePotential: inventory.summary.capitalReleasePotential,
    totalActualCost: round(facts.costs.reduce((s, c) => s + c.actualTotalCost, 0), 2),
    estimatedCost: round(facts.costs.reduce((s, c) => s + c.estimatedTotalCost, 0), 2),
  };
}

export function simulateScenario(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  baseInventory: InventoryResult,
  baseSchedule: SchedulingResult,
  raw: Partial<ScenarioParameters> = {},
): ScenarioResult {
  const params: ScenarioParameters = {
    demandChangePct: clampPct(raw.demandChangePct, DEFAULT_SCENARIO.demandChangePct),
    leadTimeChangePct: clampPct(raw.leadTimeChangePct, DEFAULT_SCENARIO.leadTimeChangePct),
    scrapChangePct: clampPct(raw.scrapChangePct, DEFAULT_SCENARIO.scrapChangePct, -50, 100),
    capacityChangePct: clampPct(raw.capacityChangePct, DEFAULT_SCENARIO.capacityChangePct, -60, 100),
    priceChangePct: clampPct(raw.priceChangePct, DEFAULT_SCENARIO.priceChangePct),
    serviceLevel: Math.max(0.80, Math.min(0.99, Number(raw.serviceLevel ?? DEFAULT_SCENARIO.serviceLevel))),
    orderingCost: Math.max(0, Number(raw.orderingCost ?? DEFAULT_SCENARIO.orderingCost)),
    carryingRate: Math.max(0.01, Math.min(1, Number(raw.carryingRate ?? DEFAULT_SCENARIO.carryingRate))),
  };
  const invOptions: InventoryOptions = {
    serviceLevel: params.serviceLevel,
    orderingCost: params.orderingCost,
    carryingRate: params.carryingRate,
  };
  const schedOptions: SchedulingOptions = {
    hoursPerDay: Math.max(1, 8 * (1 + params.capacityChangePct / 100)),
  };

  const perturbed = applyScenarioToDataset(data, params);
  // Compute facts only for perturbed cost snapshot; inventory & schedule use perturbed datasets.
  const perturbedFacts = computeManufacturingFacts(perturbed, { capacityHoursPerDay: schedOptions.hoursPerDay });
  const inventory = optimizeInventory(perturbed, perturbedFacts, invOptions);
  const schedule = solveProductionSchedule(perturbed, perturbedFacts, schedOptions);
  const baseline = snapshot(baseInventory, baseSchedule, facts);
  const simulated = snapshot(inventory, schedule, perturbedFacts);
  const deltas = Object.fromEntries(
    Object.keys(baseline).map((key) => [key, round(simulated[key as keyof typeof baseline] - baseline[key as keyof typeof baseline], 2)]),
  ) as ScenarioResult['deltas'];

  // One-at-a-time ±20% sensitivity tornado on the primary operational drivers.
  const sensitivity: ScenarioResult['sensitivity'] = [];
  const drivers: Array<{ parameter: keyof ScenarioParameters; label: string }> = [
    { parameter: 'demandChangePct', label: 'Demand' },
    { parameter: 'leadTimeChangePct', label: 'Supplier lead time' },
    { parameter: 'capacityChangePct', label: 'Resource capacity' },
    { parameter: 'scrapChangePct', label: 'Scrap rate' },
    { parameter: 'priceChangePct', label: 'Material price' },
  ];
  for (const driver of drivers) {
    for (const changePct of [-20, 20]) {
      const variant: Partial<ScenarioParameters> = {
        ...params,
        [driver.parameter]: driver.parameter === 'serviceLevel' || driver.parameter === 'orderingCost' || driver.parameter === 'carryingRate'
          ? params[driver.parameter]
          : changePct,
      };
      const variantDataset = applyScenarioToDataset(data, variant as ScenarioParameters);
      const variantFacts = computeManufacturingFacts(variantDataset, { capacityHoursPerDay: Math.max(1, 8 * (1 + (variant.capacityChangePct ?? 0) / 100)) });
      const variantSchedule = solveProductionSchedule(variantDataset, variantFacts, { hoursPerDay: Math.max(1, 8 * (1 + (variant.capacityChangePct ?? 0) / 100)) });
      const variantInventory = optimizeInventory(variantDataset, variantFacts, invOptions);
      const s = snapshot(variantInventory, variantSchedule, variantFacts);
      sensitivity.push({
        parameter: driver.label,
        changePct,
        metric: 'weightedTardiness',
        baseline: baseline.weightedTardiness,
        simulated: s.weightedTardiness,
        delta: round(s.weightedTardiness - baseline.weightedTardiness, 2),
      });
      sensitivity.push({
        parameter: driver.label,
        changePct,
        metric: 'stockoutRiskCount',
        baseline: baseline.stockoutRiskCount,
        simulated: s.stockoutRiskCount,
        delta: round(s.stockoutRiskCount - baseline.stockoutRiskCount, 2),
      });
    }
  }
  sensitivity.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  const recommendations: OptimizationRecommendation[] = [];
  if (deltas.reorderNowCount > 0) {
    recommendations.push({
      id: 'scenario-reorder',
      priority: 'high',
      title: `${deltas.reorderNowCount} additional item(s) require reorder under this scenario`,
      detail: `Safety stock changes by ${deltas.safetyStockTotal}, weighted tardiness by ${deltas.weightedTardiness}.`,
      quantifiedImpact: deltas.safetyStockTotal,
      impactUnit: 'safety stock units',
      evidence: [
        { entitySet: 'InventorySitesOnHandV2', field: 'OnHandQuantity,AvailableOnHandQuantity' },
        { entitySet: 'ProdJournalBomCDREntities', field: 'InventConsump,TransDate' },
      ],
    });
  }
  if (deltas.totalActualCost !== 0) {
    recommendations.push({
      id: 'scenario-cost',
      priority: deltas.totalActualCost > 0 ? 'high' : 'low',
      title: `Production cost ${deltas.totalActualCost > 0 ? 'increases' : 'decreases'} by ${Math.abs(deltas.totalActualCost)}`,
      detail: `Driven by demand × price × scrap scaling on observed ProdCalcTransBiEntities costs.`,
      quantifiedImpact: deltas.totalActualCost,
      impactUnit: 'currency',
      evidence: [{ entitySet: 'ProdCalcTransBiEntities', field: 'CostAmount,RealCostAmount' }],
    });
  }
  const topDriver = sensitivity.find((s) => s.metric === 'weightedTardiness' && Math.abs(s.delta) > 0);
  if (topDriver) {
    recommendations.push({
      id: 'scenario-driver',
      priority: 'medium',
      title: `Primary sensitivity: ${topDriver.parameter} (${topDriver.changePct > 0 ? '+' : ''}${topDriver.changePct}%)`,
      detail: `Changes weighted tardiness by ${topDriver.delta} late-day equivalents. Prioritize contingency planning for this driver.`,
      quantifiedImpact: topDriver.delta,
      impactUnit: 'weighted late days',
      evidence: [{ entitySet: 'ProductionOrderHeaders', field: 'DeliveryDate,ScheduledStartDate' }],
    });
  }

  return {
    id: `sim-${Date.now()}`,
    module: 'scenario',
    generatedAt: new Date().toISOString(),
    objective: 'quantify the effect of demand, lead-time, capacity, scrap and price shocks on schedule, inventory and cost KPIs',
    constraints: ['Deterministic comparative statics on real ERP observations', 'No ERP writes'],
    solver: 'Counterfactual dataset perturbation + EOQ/ROP and capacity-constrained schedule re-solve + one-at-a-time sensitivity',
    status: 'feasible',
    assumptions: [
      { parameter: 'demandChangePct', value: params.demandChangePct, basis: 'User configured', rationale: 'Scales order quantities and material consumption uniformly.' },
      { parameter: 'leadTimeChangePct', value: params.leadTimeChangePct, basis: 'User configured', rationale: 'Shifts confirmed delivery and receipt dates by 14 days at 100%.' },
      { parameter: 'capacityChangePct', value: params.capacityChangePct, basis: 'User configured', rationale: 'Scales assumed daily resource hours.' },
      { parameter: 'scrapChangePct', value: params.scrapChangePct, basis: 'User configured', rationale: 'Scales reported error quantities and consumption scrap.' },
      { parameter: 'priceChangePct', value: params.priceChangePct, basis: 'User configured', rationale: 'Scales active item prices, PO prices and cost amounts.' },
    ] as Assumption[],
    dataQuality: {
      complete: Object.values(facts.entityStatus).every((s) => s.complete),
      entityCount: Object.keys(facts.entityStatus).length,
      incompleteEntities: Object.values(facts.entityStatus).filter((s) => !s.complete).map((s) => s.entitySet),
    },
    score: deltas.totalActualCost,
    summary: {
      weightedTardinessDelta: deltas.weightedTardiness,
      stockoutRiskDelta: deltas.stockoutRiskCount,
      costDelta: deltas.totalActualCost,
    },
    recommendations,
    baseline,
    simulated,
    deltas,
    inventory,
    schedule,
    sensitivity,
  };
}
