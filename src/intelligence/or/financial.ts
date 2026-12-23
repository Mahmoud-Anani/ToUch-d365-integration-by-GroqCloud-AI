import { num, round, str, type ManufacturingDataset } from '../erp';
import type { ManufacturingFacts } from '../metrics';
import type { InventoryResult } from './inventory';
import type { Assumption, EvidenceRef, OptimizationRecommendation, OptimizationRun } from './types';

export interface VarianceDecomposition {
  orderNumber: string;
  itemNumber: string;
  estimatedMaterialCost: number;
  actualMaterialCost: number;
  estimatedLaborCost: number;
  actualLaborCost: number;
  materialVariance: number;
  laborVariance: number;
  totalVariance: number;
  materialVariancePct: number | null;
  laborVariancePct: number | null;
  classification: 'overrun' | 'underrun' | 'on_budget';
}

export interface ProductMargin {
  itemNumber: string;
  salesRevenue: number;
  deliveredQty: number;
  avgUnitPrice: number;
  productionCost: number;
  grossMargin: number;
  marginPct: number | null;
}

export interface FinancialResult extends OptimizationRun {
  module: 'financial';
  variances: VarianceDecomposition[];
  productMargins: ProductMargin[];
  workingCapital: {
    inventoryValuation: number;
    excessInventoryValue: number;
    capitalReleasePotential: number;
    purchaseOrderCommitment: number;
    productionCostTotal: number;
    materialExcessCost: number;
    purchasePriceVariance: number;
    carryingCostAnnualized: number;
    potentialAnnualCarryingSavings: number;
  };
  summary: {
    totalEstimatedCost: number;
    totalActualCost: number;
    totalVariance: number;
    variancePct: number;
    overrunOrders: number;
    productsAnalyzed: number;
    negativeMarginProducts: number;
    capitalReleasePotential: number;
  };
}

const evidence: EvidenceRef[] = [
  { entitySet: 'ProdCalcTransBiEntities', field: 'CollectRefProdId,CalcType,CostAmount,RealCostAmount,Resource,BOM' },
  { entitySet: 'ProdJournalBomCDREntities', field: 'ProdId,ItemId,InventConsump,InventProposal,BOMScrap' },
  { entitySet: 'ProductionRouteTransactions', field: 'RegisteredHours,CostAmount,HourlyCostCategoryRate' },
  { entitySet: 'SalesOrderLines', field: 'ItemNumber,OrderedSalesQuantity,SalesPrice,LineAmount' },
  { entitySet: 'InventItemPricesV3', field: 'ItemNumber,Price,IsActive' },
];

/** Standard-cost variance decomposition, product margin analysis, working capital exposure. */
export function optimizeFinancial(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  inventory: InventoryResult,
  options: { carryingRate?: number } = {},
): FinancialResult {
  const carryingRate = Math.max(0.01, Math.min(1, options.carryingRate ?? inventory.parameters.carryingRate));
  const variances: VarianceDecomposition[] = facts.costs.map((c): VarianceDecomposition => {
    const materialVariance = round(c.actualMaterialCost - c.estimatedMaterialCost, 2);
    const laborVariance = round(c.actualLaborCost - c.estimatedLaborCost, 2);
    const totalVariance = round(materialVariance + laborVariance, 2);
    return {
      orderNumber: c.orderNumber,
      itemNumber: c.itemNumber,
      estimatedMaterialCost: c.estimatedMaterialCost,
      actualMaterialCost: c.actualMaterialCost,
      estimatedLaborCost: c.estimatedLaborCost,
      actualLaborCost: c.actualLaborCost,
      materialVariance,
      laborVariance,
      totalVariance,
      materialVariancePct: c.estimatedMaterialCost > 0 ? round((materialVariance / c.estimatedMaterialCost) * 100, 2) : null,
      laborVariancePct: c.estimatedLaborCost > 0 ? round((laborVariance / c.estimatedLaborCost) * 100, 2) : null,
      classification: totalVariance > c.estimatedTotalCost * 0.02 ? 'overrun' : totalVariance < -c.estimatedTotalCost * 0.02 ? 'underrun' : 'on_budget',
    };
  }).sort((a, b) => b.totalVariance - a.totalVariance);

  // Product margins: sales revenue from real SalesOrderLines, cost from reported production cost.
  const salesByItem = new Map<string, { revenue: number; qty: number }>();
  for (const line of data.salesOrderLines.rows) {
    const item = str(line.ItemNumber);
    if (!item) continue;
    const acc = salesByItem.get(item) ?? { revenue: 0, qty: 0 };
    acc.revenue += num(line.LineAmount);
    acc.qty += num(line.OrderedSalesQuantity);
    salesByItem.set(item, acc);
  }
  const costByItem = new Map<string, { cost: number; qty: number }>();
  const orderByNumber = new Map(facts.orders.map((o) => [o.orderNumber, o]));
  for (const c of facts.costs) {
    const order = orderByNumber.get(c.orderNumber);
    const item = c.itemNumber || order?.itemNumber || '';
    if (!item) continue;
    const acc = costByItem.get(item) ?? { cost: 0, qty: 0 };
    acc.cost += c.actualTotalCost;
    acc.qty += order?.deliveredQty ?? 0;
    costByItem.set(item, acc);
  }
  const productMargins: ProductMargin[] = [...new Set([...salesByItem.keys(), ...costByItem.keys()])].map((itemNumber) => {
    const sales = salesByItem.get(itemNumber) ?? { revenue: 0, qty: 0 };
    const prod = costByItem.get(itemNumber) ?? { cost: 0, qty: 0 };
    // Allocate proportional production cost when sales volume differs from produced volume.
    const provenCost = sales.qty > 0 && prod.qty > 0
      ? prod.cost * Math.min(1, sales.qty / prod.qty)
      : prod.cost;
    const margin = round(sales.revenue - provenCost, 2);
    return {
      itemNumber,
      salesRevenue: round(sales.revenue, 2),
      deliveredQty: round(sales.qty, 2),
      avgUnitPrice: sales.qty > 0 ? round(sales.revenue / sales.qty, 4) : 0,
      productionCost: round(provenCost, 2),
      grossMargin: margin,
      marginPct: sales.revenue > 0 ? round((margin / sales.revenue) * 100, 2) : null,
    };
  }).sort((a, b) => b.grossMargin - a.grossMargin);

  const totalEstimatedCost = round(variances.reduce((s, v) => s + v.estimatedMaterialCost + v.estimatedLaborCost, 0), 2);
  const totalActualCost = round(variances.reduce((s, v) => s + v.actualMaterialCost + v.actualLaborCost, 0), 2);
  const totalVariance = round(totalActualCost - totalEstimatedCost, 2);
  const inventoryValuation = round(inventory.summary.totalValuation, 2);
  const capitalReleasePotential = round(inventory.summary.capitalReleasePotential, 2);
  const purchaseOrderCommitment = round(facts.suppliers.reduce((s, v) => s + Math.max(0, v.orderValue - v.receivedValue), 0), 2);
  const materialExcessCost = round(facts.materialConsumption.reduce((s, m) => s + m.excessCost, 0), 2);
  const purchasePriceVariance = round(facts.suppliers.reduce((s, v) => s + v.priceVarianceValue, 0), 2);

  const recommendations: OptimizationRecommendation[] = [];
  const topOverruns = variances.filter((v) => v.classification === 'overrun').slice(0, 5);
  for (const v of topOverruns) {
    recommendations.push({
      id: `cost-overrun-${v.orderNumber}`,
      priority: v.materialVariance > v.laborVariance ? 'high' : 'medium',
      title: `Investigate cost overrun on ${v.orderNumber} (+${v.totalVariance})`,
      detail: `Material variance ${v.materialVariance}, labor variance ${v.laborVariance} vs estimated ${round(v.estimatedMaterialCost + v.estimatedLaborCost, 2)}.`,
      quantifiedImpact: v.totalVariance,
      impactUnit: 'currency',
      formula: '(ActualMaterialCost - EstimatedMaterialCost) + (ActualLaborCost - EstimatedLaborCost)',
      evidence,
    });
  }
  const negativeMargins = productMargins.filter((p) => p.grossMargin < 0 && p.salesRevenue > 0).slice(0, 5);
  for (const p of negativeMargins) {
    recommendations.push({
      id: `margin-${p.itemNumber}`,
      priority: 'high',
      title: `Negative gross margin on ${p.itemNumber} (${p.marginPct}%)`,
      detail: `Sales revenue ${p.salesRevenue} vs allocated production cost ${p.productionCost}. Review BOM cost, pricing, and scrap.`,
      quantifiedImpact: p.grossMargin,
      impactUnit: 'currency',
      formula: 'SalesOrderLines.LineAmount - allocated ProdCalcTransBiEntities.RealCostAmount',
      evidence,
    });
  }
  if (capitalReleasePotential > 0) {
    recommendations.push({
      id: 'working-capital-release',
      priority: 'medium',
      title: `Release ${capitalReleasePotential} in excess inventory working capital`,
      detail: `Annualized carrying cost avoidance ≈ ${round(capitalReleasePotential * carryingRate, 2)} at ${round(carryingRate * 100, 1)}% carrying rate.`,
      quantifiedImpact: round(capitalReleasePotential * carryingRate, 2),
      impactUnit: 'currency/year',
      formula: 'excessInventoryValue × carryingRate',
      evidence,
    });
  }

  return {
    id: `fin-${Date.now()}`,
    module: 'financial',
    generatedAt: new Date().toISOString(),
    objective: 'decompose production cost variance into material and labor components; quantify working capital and margin exposure',
    constraints: ['Costs are reported in ERP record currency without FX conversion', 'Read-only analysis'],
    solver: 'Deterministic standard-cost variance decomposition + revenue-to-cost margin allocation',
    status: 'optimal',
    assumptions: [
      { parameter: 'carryingRate', value: carryingRate, basis: 'Documented default', rationale: 'Annual inventory carrying rate used for working-capital savings estimates.' },
      { parameter: 'costClassification', value: '±2% of estimated cost', basis: 'Documented default', rationale: 'Threshold distinguishing overrun/underrun from on-budget orders.' },
    ],
    dataQuality: {
      complete: Object.values(facts.entityStatus).every((s) => s.complete),
      entityCount: Object.keys(facts.entityStatus).length,
      incompleteEntities: Object.values(facts.entityStatus).filter((s) => !s.complete).map((s) => s.entitySet),
    },
    score: totalVariance,
    summary: {
      totalEstimatedCost,
      totalActualCost,
      totalVariance,
      variancePct: totalEstimatedCost > 0 ? round((totalVariance / totalEstimatedCost) * 100, 2) : 0,
      overrunOrders: variances.filter((v) => v.classification === 'overrun').length,
      productsAnalyzed: productMargins.length,
      negativeMarginProducts: negativeMargins.length,
      capitalReleasePotential,
    },
    recommendations,
    variances,
    productMargins,
    workingCapital: {
      inventoryValuation,
      excessInventoryValue: round(inventory.summary.totalExcessValue, 2),
      capitalReleasePotential,
      purchaseOrderCommitment,
      productionCostTotal: totalActualCost,
      materialExcessCost,
      purchasePriceVariance,
      carryingCostAnnualized: round(inventoryValuation * carryingRate, 2),
      potentialAnnualCarryingSavings: round(capitalReleasePotential * carryingRate, 2),
    },
  };
}
