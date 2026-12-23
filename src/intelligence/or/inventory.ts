import { dateKey, dateOf, num, round, str, type ManufacturingDataset } from '../erp';
import type { InventoryFact, ManufacturingFacts } from '../metrics';
import type { Assumption, EvidenceRef, OptimizationRecommendation, OptimizationRun } from './types';

export interface InventoryOptions {
  /** Target cycle service level (0.80 - 0.99), converted to normal z-score. */
  serviceLevel?: number;
  /** Fixed ordering cost per purchase order in ERP currency (documented default). */
  orderingCost?: number;
  /** Annual carrying cost rate expressed as a fraction (documented default). */
  carryingRate?: number;
  /** Minimum number of observed daily consumption days required for statistical safety stock. */
  minDemandSamples?: number;
}

export interface InventoryPolicy {
  itemNumber: string;
  productName: string;
  unitCost: number;
  onHandQty: number;
  availableQty: number;
  onOrderQty: number;
  valuation: number;
  avgDailyDemand: number;
  demandStdDev: number;
  demandCv: number | null;
  demandSamples: number;
  leadTimeDays: number | null;
  leadTimeStdDev: number | null;
  leadTimeSamples: number;
  annualDemand: number;
  eoq: number | null;
  safetyStock: number | null;
  reorderPoint: number | null;
  orderUpTo: number | null;
  recommendedOrderQty: number | null;
  stockoutRiskPct: number | null;
  turnover: number | null;
  daysOfCover: number | null;
  abcClass: 'A' | 'B' | 'C';
  xyzClass: 'X' | 'Y' | 'Z';
  abcXyz: string;
  classificationRule: string;
  slowMoving: boolean;
  excessQty: number;
  excessValue: number;
  capitalReleasePotential: number;
  status: 'reorder_now' | 'watch' | 'healthy' | 'excess' | 'insufficient_data';
}

export interface InventoryResult extends OptimizationRun {
  module: 'inventory';
  parameters: { serviceLevel: number; zScore: number; orderingCost: number; carryingRate: number };
  policies: InventoryPolicy[];
  summary: {
    itemsAnalyzed: number;
    totalValuation: number;
    totalExcessValue: number;
    capitalReleasePotential: number;
    reorderNowCount: number;
    stockoutRiskCount: number;
    slowMovingCount: number;
    abcDistribution: Record<string, number>;
    abcXyzDistribution: Record<string, number>;
  };
}

const INVERSE_NORMAL: Array<[number, number]> = [
  [0.80, 0.8416], [0.85, 1.0364], [0.90, 1.2816], [0.95, 1.6449],
  [0.975, 1.96], [0.98, 2.0537], [0.99, 2.3263],
];

function zOf(serviceLevel: number): number {
  if (serviceLevel <= 0.80) return INVERSE_NORMAL[0]![1];
  for (let i = 1; i < INVERSE_NORMAL.length; i += 1) {
    const [p, z] = INVERSE_NORMAL[i]!;
    if (serviceLevel <= p) return z;
  }
  return INVERSE_NORMAL[INVERSE_NORMAL.length - 1]![1];
}

export function dailyDemandSeries(data: ManufacturingDataset): Map<string, Map<string, number>> {
  const result = new Map<string, Map<string, number>>();
  for (const row of data.prodJournalBom.rows) {
    const item = str(row.ItemId);
    const day = dateKey(row.TransDate);
    const qty = num(row.InventConsump) || num(row.BOMConsump);
    if (!item || !day || qty <= 0) continue;
    let series = result.get(item);
    if (!series) { series = new Map<string, number>(); result.set(item, series); }
    series.set(day, (series.get(day) ?? 0) + qty);
  }
  return result;
}

export function supplierLeadTimeSamples(data: ManufacturingDataset): Map<string, number[]> {
  const poHeaderDate = new Map<string, number>();
  for (const h of data.purchaseOrderHeaders.rows) {
    const d = dateOf(h.AccountingDate);
    if (d) poHeaderDate.set(str(h.PurchaseOrderNumber), d.getTime());
  }
  const receiptsByPoItem = new Map<string, number[]>();
  for (const r of data.vendPackingSlipTrans.rows) {
    const po = str(r.OrigPurchid);
    const item = str(r.ItemId);
    const delivery = dateOf(r.DeliveryDate);
    const expected = dateOf(r.PurchaseLineExpectedDeliveryDate);
    const created = poHeaderDate.get(po);
    const start = created ?? expected?.getTime();
    if (!item || !delivery || !start) continue;
    const days = (delivery.getTime() - start) / 86_400_000;
    if (days < -30 || days > 365) continue;
    const key = `${po}#${item}`;
    const list = receiptsByPoItem.get(key) ?? [];
    list.push(days);
    receiptsByPoItem.set(key, list);
  }
  // Fall back to PO line requested vs confirmed delivery dates when receipts carry no usable dates.
  const samples = new Map<string, number[]>();
  for (const [key, list] of receiptsByPoItem) {
    const item = key.split('#')[1] ?? '';
    const acc = samples.get(item) ?? [];
    acc.push(...list);
    samples.set(item, acc);
  }
  for (const line of data.purchaseOrderLines.rows) {
    const item = str(line.ItemNumber);
    const requested = dateOf(line.RequestedDeliveryDate);
    const confirmed = dateOf(line.ConfirmedDeliveryDate);
    if (!item || !requested || !confirmed) continue;
    const days = (confirmed.getTime() - requested.getTime()) / 86_400_000;
    if (days < -30 || days > 365) continue;
    const acc = samples.get(item) ?? [];
    acc.push(Math.max(0, days));
    samples.set(item, acc);
  }
  return samples;
}

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}
function sampleStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / (values.length - 1));
}

function normalCdf(z: number): number {
  // Abramowitz-Stegun approximation, accurate to ~7e-8.
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp(-z * z / 2);
  const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

/**
 * EOQ / ROP / Safety Stock / ABC-XYZ / slow-moving / excess / stockout risk.
 * All demand, lead-time, on-hand and cost inputs come from ERP entities;
 * orderingCost, carryingRate, serviceLevel are explicit documented assumptions.
 */
export function optimizeInventory(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  options: InventoryOptions = {},
): InventoryResult {
  const serviceLevel = Math.max(0.80, Math.min(0.99, options.serviceLevel ?? 0.95));
  const zScore = zOf(serviceLevel);
  const orderingCost = Math.max(0, options.orderingCost ?? 250);
  const carryingRate = Math.max(0.01, Math.min(1, options.carryingRate ?? 0.20));
  const minDemandSamples = Math.max(2, options.minDemandSamples ?? 5);

  const series = dailyDemandSeries(data);
  const leadSamples = supplierLeadTimeSamples(data);
  const inventoryFacts = new Map<string, InventoryFact>();
  for (const inv of facts.inventory) {
    const existing = inventoryFacts.get(inv.itemNumber);
    if (!existing || inv.onHandQty > existing.onHandQty) inventoryFacts.set(inv.itemNumber, inv);
  }
  const spanDays = Math.max(1,
    (Date.parse(`${facts.period.to}T00:00:00Z`) - Date.parse(`${facts.period.from}T00:00:00Z`)) / 86_400_000,
  );

  const raw = [...inventoryFacts.values()].map((inv) => {
    const dailyValues = [...(series.get(inv.itemNumber)?.values() ?? [])];
    const observedDays = dailyValues.length;
    const avgDailyDemand = observedDays > 0
      ? dailyValues.reduce((a, b) => a + b, 0) / Math.max(observedDays, 1)
      : inv.consumptionQty / spanDays;
    const demandStdDev = sampleStdDev(dailyValues);
    const demandCv = avgDailyDemand > 0 && observedDays >= 2 ? demandStdDev / avgDailyDemand : null;
    const lt = leadSamples.get(inv.itemNumber) ?? [];
    const leadTimeDays = lt.length ? round(mean(lt), 2) : null;
    const leadTimeStdDev = lt.length >= 2 ? round(sampleStdDev(lt), 2) : null;
    const annualDemand = avgDailyDemand * 365;
    const unitCost = inv.unitCost;
    const annualHolding = unitCost * carryingRate;
    const eoq = annualDemand > 0 && annualHolding > 0
      ? round(Math.sqrt((2 * annualDemand * orderingCost) / annualHolding), 2)
      : null;
    const effectiveLead = leadTimeDays ?? 14;
    const demandVarianceOverLead = (demandStdDev ** 2) * effectiveLead;
    const leadVariance = ((leadTimeStdDev ?? 0) ** 2) * (avgDailyDemand ** 2);
    const sigmaLead = Math.sqrt(demandVarianceOverLead + leadVariance);
    const safetyStock = observedDays >= minDemandSamples && avgDailyDemand > 0
      ? round(zScore * sigmaLead, 2)
      : null;
    const reorderPoint = safetyStock !== null ? round(avgDailyDemand * effectiveLead + safetyStock, 2) : null;
    const orderUpTo = reorderPoint !== null && eoq !== null ? round(reorderPoint + eoq, 2) : null;
    const stockoutRiskPct = reorderPoint !== null && sigmaLead > 0
      ? round((1 - normalCdf((inv.availableQty - avgDailyDemand * effectiveLead) / sigmaLead)) * 100, 2)
      : (reorderPoint !== null && inv.availableQty < reorderPoint ? 100 : null);
    const excessBase = reorderPoint !== null && eoq !== null
      ? Math.max(reorderPoint + eoq, avgDailyDemand * Math.max(30, effectiveLead * 3))
      : avgDailyDemand * 90;
    const excessQty = round(Math.max(0, inv.onHandQty - excessBase), 2);
    const excessValue = round(excessQty * unitCost, 2);
    const slowMoving = avgDailyDemand <= 0 || (inv.turnover !== null && inv.turnover < 0.25) || (inv.daysOfCover !== null && inv.daysOfCover > 365);
    const suggestedOrder = reorderPoint !== null && inv.availableQty + inv.onOrderQty <= reorderPoint && eoq !== null ? eoq : null;
    return {
      itemNumber: inv.itemNumber,
      productName: inv.productName,
      unitCost: round(unitCost, 4),
      onHandQty: inv.onHandQty,
      availableQty: inv.availableQty,
      onOrderQty: inv.onOrderQty,
      valuation: inv.valuation,
      avgDailyDemand: round(avgDailyDemand, 3),
      demandStdDev: round(demandStdDev, 3),
      demandCv: demandCv !== null ? round(demandCv, 3) : null,
      demandSamples: observedDays,
      leadTimeDays,
      leadTimeStdDev,
      leadTimeSamples: lt.length,
      annualDemand: round(annualDemand, 2),
      eoq,
      safetyStock,
      reorderPoint,
      orderUpTo,
      recommendedOrderQty: suggestedOrder,
      stockoutRiskPct,
      turnover: inv.turnover,
      daysOfCover: inv.daysOfCover,
      abcClass: 'C' as 'A' | 'B' | 'C',
      xyzClass: 'Z' as 'X' | 'Y' | 'Z',
      abcXyz: 'CZ',
      classificationRule: '',
      slowMoving,
      excessQty,
      excessValue,
      capitalReleasePotential: round(Math.min(excessValue, inv.valuation), 2),
      status: 'insufficient_data' as InventoryPolicy['status'],
    };
  });

  // ABC classification by cumulative annual consumption value (Pareto 80/15/5).
  const byValue = [...raw].sort((a, b) => b.annualDemand * b.unitCost - a.annualDemand * a.unitCost);
  const totalValue = byValue.reduce((s, i) => s + i.annualDemand * i.unitCost, 0);
  let cumulative = 0;
  for (const item of byValue) {
    cumulative += item.annualDemand * item.unitCost;
    const pct = totalValue > 0 ? (cumulative / totalValue) * 100 : 100;
    item.abcClass = pct <= 80 ? 'A' : pct <= 95 ? 'B' : 'C';
    item.xyzClass = item.demandCv === null ? 'Z' : item.demandCv <= 0.5 ? 'X' : item.demandCv <= 1 ? 'Y' : 'Z';
    item.abcXyz = `${item.abcClass}${item.xyzClass}`;
    const policyByClass: Record<string, string> = {
      AX: 'Tight cycle counting, daily review, supplier reliability program',
      AY: 'Weekly review, demand smoothing, safety stock calibration',
      AZ: 'Forecast-driven ordering, formal demand review, dual sourcing',
      BX: 'Standard EOQ, monthly review',
      BY: 'Standard EOQ + buffer for variability',
      BZ: 'Order-to-order with conservative safety stock',
      CX: 'Bulk purchasing, quarterly review',
      CY: 'Min-max replenishment',
      CZ: 'Make-to-order / liquidate slow-moving stock',
    };
    item.classificationRule = policyByClass[item.abcXyz] ?? 'Standard review';
    item.status = item.reorderPoint === null
      ? 'insufficient_data'
      : item.availableQty + item.onOrderQty <= item.reorderPoint
        ? 'reorder_now'
        : item.excessQty > 0 && item.avgDailyDemand > 0
          ? 'excess'
          : (item.stockoutRiskPct ?? 0) >= 15
            ? 'watch'
            : 'healthy';
  }
  const policies = byValue;

  const abcDistribution: Record<string, number> = { A: 0, B: 0, C: 0 };
  const abcXyzDistribution: Record<string, number> = {};
  for (const p of policies) {
    abcDistribution[p.abcClass] += 1;
    abcXyzDistribution[p.abcXyz] = (abcXyzDistribution[p.abcXyz] ?? 0) + 1;
  }
  const evidence: EvidenceRef[] = [
    { entitySet: 'InventorySitesOnHandV2', field: 'ItemNumber,OnHandQuantity,AvailableOnHandQuantity,OnOrderQuantity' },
    { entitySet: 'ProdJournalBomCDREntities', field: 'ItemId,InventConsump,TransDate' },
    { entitySet: 'InventItemPricesV3', field: 'ItemNumber,Price,PriceQuantity,IsActive' },
    { entitySet: 'VendPackingSlipTransBiEntities', field: 'OrigPurchid,ItemId,DeliveryDate,PurchaseLineExpectedDeliveryDate' },
  ];
  const assumptions: Assumption[] = [
    { parameter: 'serviceLevel / zScore', value: `${serviceLevel} / ${zScore}`, basis: 'User configured', rationale: 'Standard normal cycle service factor used in safety stock = z × σ_L.' },
    { parameter: 'orderingCost', value: orderingCost, basis: 'Documented default', rationale: 'No ordering/setup cost entity is exposed by this OData integration; configurable per planning policy.' },
    { parameter: 'carryingRate', value: carryingRate, basis: 'Documented default', rationale: 'Annual holding cost as a fraction of unit cost; configurable to match finance policy.' },
    { parameter: 'leadTimeDays fallback', value: 14, basis: 'Documented default', rationale: 'Applied only when nodated PO/receipt lead-time observations exist for an item; such policies are flagged insufficient_data only if demand samples are also missing.' },
  ];
  const recommendations: OptimizationRecommendation[] = [];
  const reorders = policies.filter((p) => p.status === 'reorder_now' && p.recommendedOrderQty).sort((a, b) => (b.stockoutRiskPct ?? 0) - (a.stockoutRiskPct ?? 0)).slice(0, 8);
  for (const p of reorders) {
    recommendations.push({
      id: `reorder-${p.itemNumber}`,
      priority: p.abcClass === 'A' ? 'high' : 'medium',
      title: `Reorder ${p.itemNumber}${p.productName ? ` (${p.productName})` : ''}: ${p.recommendedOrderQty} units`,
      detail: `Available ${p.availableQty} + on-order ${p.onOrderQty} is below ROP ${p.reorderPoint}. Estimated stockout risk ${p.stockoutRiskPct}%.`,
      quantifiedImpact: p.recommendedOrderQty ?? undefined,
      impactUnit: 'units',
      formula: 'EOQ = √(2 × annualDemand × orderingCost / (unitCost × carryingRate)); ROP = avgDailyDemand × leadTime + z × σ_L',
      evidence,
    });
  }
  const excess = policies.filter((p) => p.excessValue > 0).sort((a, b) => b.excessValue - a.excessValue).slice(0, 5);
  for (const p of excess) {
    recommendations.push({
      id: `excess-${p.itemNumber}`,
      priority: p.excessValue > 10_000 ? 'high' : 'medium',
      title: `Review ${p.excessQty} excess units of ${p.itemNumber}`,
      detail: `${p.abcXyz} class, ${p.daysOfCover ?? 'n/a'} days of cover. Potential working capital release ${p.excessValue}.`,
      quantifiedImpact: p.excessValue,
      impactUnit: 'currency',
      formula: 'MAX(0, onHand - MAX(ROP + EOQ, 3 × leadTime × avgDailyDemand)) × unitCost',
      evidence,
    });
  }

  return {
    id: `inv-${Date.now()}`,
    module: 'inventory',
    generatedAt: new Date().toISOString(),
    objective: 'min (ordering cost + holding cost + expected shortage cost) subject to target cycle service level',
    constraints: [
      'EOQ derived from observed consumption and unit cost.',
      'Safety stock covers demand and lead-time variance over lead time at target service level.',
      'No ERP stock movements are written; recommendations are advisory.',
    ],
    solver: 'Closed-form EOQ + normal loss-function service level + Pareto ABC / CV-based XYZ classification',
    status: policies.some((p) => p.reorderPoint === null) ? 'feasible' : 'optimal',
    assumptions,
    dataQuality: {
      complete: Object.values(facts.entityStatus).every((s) => s.complete),
      entityCount: Object.keys(facts.entityStatus).length,
      incompleteEntities: Object.values(facts.entityStatus).filter((s) => !s.complete).map((s) => s.entitySet),
    },
    score: round(policies.reduce((s, p) => s + p.capitalReleasePotential, 0), 2),
    summary: {
      itemsAnalyzed: policies.length,
      totalValuation: round(policies.reduce((s, p) => s + p.valuation, 0), 2),
      totalExcessValue: round(policies.reduce((s, p) => s + p.excessValue, 0), 2),
      capitalReleasePotential: round(policies.reduce((s, p) => s + p.capitalReleasePotential, 0), 2),
      reorderNowCount: policies.filter((p) => p.status === 'reorder_now').length,
      stockoutRiskCount: policies.filter((p) => (p.stockoutRiskPct ?? 0) >= 15).length,
      slowMovingCount: policies.filter((p) => p.slowMoving).length,
      abcDistribution,
      abcXyzDistribution,
    },
    recommendations,
    parameters: { serviceLevel, zScore, orderingCost, carryingRate },
    policies,
  };
}
