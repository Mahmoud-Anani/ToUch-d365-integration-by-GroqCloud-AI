import { round } from './erp';
import type { ManufacturingFacts } from './metrics';
import type { InventoryResult } from './or/inventory';
import type { ProcurementResult } from './or/procurement';
import type { WorkforceResult } from './or/workforce';
import type { FinancialResult } from './or/financial';
import type { LeakageDetectionResult } from './leakage';

export interface DepartmentNode {
  id: string;
  label: string;
  metric: number | null;
  unit: string;
  status: 'healthy' | 'watch' | 'critical';
  evidence: string[];
}

export interface DependencyEdge {
  from: string;
  to: string;
  relation: string;
  strength: number;
  direction: 'positive' | 'negative';
  quantifiedEffect: string;
  evidence: string[];
}

export interface CorrelationInsight {
  left: string;
  right: string;
  pearsonR: number | null;
  sampleSize: number;
  interpretation: string;
}

export interface CrossDepartmentResult {
  generatedAt: string;
  nodes: DepartmentNode[];
  edges: DependencyEdge[];
  correlations: CorrelationInsight[];
  ripples: Array<{
    trigger: string;
    chain: string[];
    impact: string;
    severity: 'high' | 'medium' | 'low';
    evidence: string[];
  }>;
  methodology: string;
}

function pearson(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n < 3) return null;
  const ma = a.slice(0, n).reduce((s, v) => s + v, 0) / n;
  const mb = b.slice(0, n).reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i += 1) {
    const x = a[i]! - ma;
    const y = b[i]! - mb;
    num += x * y;
    da += x * x;
    db += y * y;
  }
  return da > 0 && db > 0 ? round(num / Math.sqrt(da * db), 3) : null;
}

export function buildCrossDepartmentIntelligence(
  facts: ManufacturingFacts,
  inventory: InventoryResult,
  procurement: ProcurementResult,
  workforce: WorkforceResult,
  financial: FinancialResult,
  leakage: LeakageDetectionResult,
): CrossDepartmentResult {
  const delayed = facts.orders.filter((o) => o.late);
  const onTime = facts.orders.length ? ((facts.orders.length - delayed.length) / facts.orders.length) * 100 : 100;
  const supplierOnTime = facts.suppliers
    .filter((s) => s.onTimePct !== null)
    .reduce((s, v) => s + (v.onTimePct ?? 0) * v.orderValue, 0) / Math.max(1, facts.suppliers.reduce((s, v) => s + v.orderValue, 0));
  const nodes: DepartmentNode[] = [
    {
      id: 'procurement', label: 'Procurement',
      metric: Number.isFinite(supplierOnTime) ? round(supplierOnTime, 1) : null,
      unit: '% on-time',
      status: supplierOnTime < 80 ? 'critical' : supplierOnTime < 92 ? 'watch' : 'healthy',
      evidence: ['PurchaseOrderLinesV2', 'VendPackingSlipTransBiEntities'],
    },
    {
      id: 'inventory', label: 'Inventory',
      metric: inventory.summary.reorderNowCount,
      unit: 'items to reorder',
      status: inventory.summary.stockoutRiskCount > 5 ? 'critical' : inventory.summary.reorderNowCount > 0 ? 'watch' : 'healthy',
      evidence: ['InventorySitesOnHandV2', 'InventItemPricesV3'],
    },
    {
      id: 'production', label: 'Production',
      metric: round(onTime, 1),
      unit: '% on-time',
      status: onTime < 75 ? 'critical' : onTime < 90 ? 'watch' : 'healthy',
      evidence: ['ProductionOrderHeaders', 'ProdCalcTransBiEntities'],
    },
    {
      id: 'workforce', label: 'Workforce & Capacity',
      metric: workforce.summary.balancedUtilizationPct,
      unit: '% utilization',
      status: workforce.summary.bottlenecks > 2 ? 'critical' : workforce.summary.bottlenecks > 0 ? 'watch' : 'healthy',
      evidence: ['ProductionOrderRouteJobs', 'ResourceSetups'],
    },
    {
      id: 'quality', label: 'Quality & Scrap',
      metric: facts.orders.length ? round(facts.orders.reduce((s, o) => s + o.scrapRatePct, 0) / facts.orders.length, 3) : 0,
      unit: '% scrap',
      status: leakage.byRule.scrap_loss.count > 2 ? 'critical' : leakage.byRule.scrap_loss.count > 0 ? 'watch' : 'healthy',
      evidence: ['ProductionRouteTransactions', 'QualityOrderHeadersV2'],
    },
    {
      id: 'finance', label: 'Finance',
      metric: financial.summary.totalVariance,
      unit: 'currency variance',
      status: financial.summary.totalVariance > 0 ? 'critical' : financial.summary.totalVariance < 0 ? 'healthy' : 'watch',
      evidence: ['ProdCalcTransBiEntities', 'SalesOrderLines'],
    },
    {
      id: 'sales', label: 'Sales & Demand',
      metric: round(facts.orders.reduce((s, o) => s + o.deliveredQty, 0), 1),
      unit: 'units delivered',
      status: onTime < 85 ? 'watch' : 'healthy',
      evidence: ['SalesOrderLines', 'ProductionOrderHeaders'],
    },
  ];

  const edges: DependencyEdge[] = [
    {
      from: 'procurement', to: 'inventory',
      relation: 'Supplier lead time & on-time delivery drive reorder point and safety stock',
      strength: round(Math.min(100, (100 - (Number.isFinite(supplierOnTime) ? supplierOnTime : 100)) + inventory.summary.stockoutRiskCount * 2), 1),
      direction: 'negative',
      quantifiedEffect: `${inventory.summary.reorderNowCount} item(s) below ROP; average supplier lead time ${round(facts.suppliers.reduce((s, v) => s + (v.avgLeadDays ?? 0), 0) / Math.max(1, facts.suppliers.length), 1)}d`,
      evidence: ['VendPackingSlipTransBiEntities.DeliveryDate', 'InventorySitesOnHandV2.AvailableOnHandQuantity'],
    },
    {
      from: 'inventory', to: 'production',
      relation: 'Material availability gates production order release and completion',
      strength: Math.min(100, inventory.summary.reorderNowCount * 5),
      direction: 'negative',
      quantifiedEffect: `Production completion ${round(facts.orders.reduce((s, o) => s + o.deliveredQty, 0) / Math.max(1, facts.orders.reduce((s, o) => s + o.scheduledQty, 0)) * 100, 1)}%`,
      evidence: ['ProductionOrderBillOfMaterialLines.EstimatedInventoryQuantity', 'ProdJournalBomCDREntities.InventConsump'],
    },
    {
      from: 'workforce', to: 'production',
      relation: 'Resource bottlenecks constrain schedule feasibility and weighted tardiness',
      strength: Math.min(100, workforce.summary.balancedUtilizationPct),
      direction: 'negative',
      quantifiedEffect: `${workforce.summary.bottlenecks} bottleneck resource(s); ${workforce.summary.totalOvertimeHours} overload hours`,
      evidence: ['ProductionOrderRouteJobs.CalculatedJobDurationHours', 'ProductionOrderHeaders.DeliveryDate'],
    },
    {
      from: 'quality', to: 'finance',
      relation: 'Scrap and material overconsumption inflate actual production cost',
      strength: Math.min(100, Math.abs(financial.summary.variancePct) * 2),
      direction: 'positive',
      quantifiedEffect: `Material excess cost ${financial.workingCapital.materialExcessCost}; cost variance ${financial.summary.totalVariance}`,
      evidence: ['ProductionRouteTransactions.ReportedErrorInventoryQuantity', 'ProdCalcTransBiEntities.RealCostAmount'],
    },
    {
      from: 'production', to: 'sales',
      relation: 'Production on-time performance drives customer fulfillment',
      strength: round(onTime, 1),
      direction: 'positive',
      quantifiedEffect: `${delayed.length} late order(s) of ${facts.orders.length}; average delay ${facts.orders.filter((o) => o.delayDays && o.delayDays > 0).length ? round(delayed.reduce((s, o) => s + (o.delayDays ?? 0), 0) / delayed.length, 1) : 0}d`,
      evidence: ['ProductionOrderHeaders.EndedDate', 'ProductionOrderHeaders.DeliveryDate'],
    },
    {
      from: 'inventory', to: 'finance',
      relation: 'Excess inventory ties up working capital and incurs carrying cost',
      strength: Math.min(100, inventory.summary.totalValuation > 0 ? (inventory.summary.totalExcessValue / inventory.summary.totalValuation) * 100 : 0),
      direction: 'positive',
      quantifiedEffect: `Excess value ${inventory.summary.totalExcessValue}; annual carrying saving potential ${financial.workingCapital.potentialAnnualCarryingSavings}`,
      evidence: ['InventorySitesOnHandV2.OnHandQuantity', 'InventItemPricesV3.Price'],
    },
  ];

  // Pearson correlations on matched entity-level observations.
  const correlations: CorrelationInsight[] = [];
  const supplierMatched = facts.suppliers.filter((s) => s.onTimePct !== null && s.priceVariancePct !== null);
  const rSupplier = pearson(supplierMatched.map((s) => s.onTimePct!), supplierMatched.map((s) => s.priceVariancePct!));
  if (rSupplier !== null) {
    correlations.push({
      left: 'Supplier on-time %', right: 'Purchase price variance %', pearsonR: rSupplier,
      sampleSize: supplierMatched.length,
      interpretation: Math.abs(rSupplier) > 0.5 ? 'Strong observed association between delivery reliability and price variance.' : 'Weak to moderate association; no strong linear coupling observed.',
    });
  }
  const orderMatched = facts.orders.filter((o) => o.plannedLeadDays !== null && o.laborHours > 0);
  const rLeadHours = pearson(orderMatched.map((o) => o.plannedLeadDays!), orderMatched.map((o) => o.laborHours));
  if (rLeadHours !== null) {
    correlations.push({
      left: 'Planned lead days', right: 'Reported labor hours', pearsonR: rLeadHours,
      sampleSize: orderMatched.length,
      interpretation: rLeadHours > 0.4 ? 'Longer planned lead times align with higher labor content.' : 'Planned lead time explains little of labor-hour variation.',
    });
  }
  const rScrapCost = pearson(facts.orders.map((o) => o.scrapRatePct), facts.orders.map((o) => o.costVariance));
  if (rScrapCost !== null) {
    correlations.push({
      left: 'Order scrap rate %', right: 'Cost variance', pearsonR: rScrapCost,
      sampleSize: facts.orders.length,
      interpretation: rScrapCost > 0.3 ? 'Higher scrap rates coincide with unfavorable cost variances.' : 'Scrap rate alone does not dominate cost variance.',
    });
  }

  const ripples: CrossDepartmentResult['ripples'] = [];
  if (inventory.summary.reorderNowCount > 0) {
    ripples.push({
      trigger: `${inventory.summary.reorderNowCount} item(s) below reorder point`,
      chain: ['Procurement', 'Inventory', 'Production', 'Sales'],
      impact: `Potential stockout on ${inventory.summary.stockoutRiskCount} item(s); estimated reorder quantity derived from EOQ. Expedite purchase orders before production release.`,
      severity: inventory.summary.stockoutRiskCount > 5 ? 'high' : 'medium',
      evidence: ['InventorySitesOnHandV2', 'PurchaseOrderLinesV2', 'ProductionOrderHeaders'],
    });
  }
  if (procurement.summary.highRiskSuppliers > 0) {
    ripples.push({
      trigger: `${procurement.summary.highRiskSuppliers} supplier(s) with delivery/price/quality risk flags`,
      chain: ['Procurement', 'Inventory', 'Finance'],
      impact: `Purchase price variance ${financial.workingCapital.purchasePriceVariance}; supplier lead-time inflation increases required safety stock.`,
      severity: 'medium',
      evidence: ['VendorsV2', 'VendPackingSlipTransBiEntities', 'PurchaseOrderLinesV2'],
    });
  }
  if (workforce.summary.bottlenecks > 0) {
    ripples.push({
      trigger: `${workforce.summary.bottlenecks} capacity bottleneck resource(s)`,
      chain: ['Workforce', 'Production', 'Sales', 'Finance'],
      impact: `${workforce.summary.totalOvertimeHours} overload hours increase schedule tardiness and overtime/cost variance exposure.`,
      severity: workforce.summary.bottlenecks > 2 ? 'high' : 'medium',
      evidence: ['ProductionOrderRouteJobs', 'ResourceSetups', 'ProdCalcTransBiEntities'],
    });
  }
  if (leakage.byRule.material_overconsumption.count > 0) {
    ripples.push({
      trigger: `${leakage.byRule.material_overconsumption.count} material overconsumption finding(s)`,
      chain: ['Quality', 'Inventory', 'Finance'],
      impact: `Estimated excess material cost ${financial.workingCapital.materialExcessCost}; check BOM scrap parameters and issuing accuracy.`,
      severity: 'high',
      evidence: ['ProductionOrderBillOfMaterialLines', 'ProdJournalBomCDREntities', 'InventItemPricesV3'],
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    nodes,
    edges,
    correlations,
    ripples,
    methodology: 'Cross-department dependency graph built from observed ERP metrics; Pearson correlations use matched entity-level samples only (n ≥ 3) and are descriptive, not causal.',
  };
}
