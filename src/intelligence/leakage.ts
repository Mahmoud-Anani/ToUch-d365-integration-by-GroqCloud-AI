import { str, type ManufacturingDataset } from './erp';
import type { ManufacturingFacts } from './metrics';
import type { InventoryResult } from './or/inventory';
import type { ProcurementResult } from './or/procurement';
import type { EvidenceRef } from './or/types';

export type LeakageRuleId =
  | 'material_overconsumption'
  | 'production_cost_overrun'
  | 'purchase_price_variance'
  | 'supplier_lateness'
  | 'scrap_loss'
  | 'excess_inventory_carrying'
  | 'inventory_adjustment_writeoff'
  | 'negative_product_margin';

export interface LeakageFinding {
  id: string;
  ruleId: LeakageRuleId;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  affectedType: 'order' | 'item' | 'supplier' | 'inventory';
  affectedId: string;
  estimatedImpact: number;
  impactBasis: 'observed' | 'estimated';
  formula: string;
  explanation: string;
  recommendation: string;
  evidence: EvidenceRef[];
}

export interface LeakageDetectionResult {
  generatedAt: string;
  deterministic: true;
  readOnly: true;
  totalEstimatedExposure: number;
  observedImpact: number;
  estimatedImpact: number;
  findings: LeakageFinding[];
  byRule: Record<LeakageRuleId, { count: number; impact: number }>;
  methodology: string;
}

const RULES: Record<LeakageRuleId, { title: string; formula: string; recommendation: string; evidence: EvidenceRef[] }> = {
  material_overconsumption: {
    title: 'Material consumption above planned BOM',
    formula: 'MAX(0, InventConsump - EstimatedInventoryQuantity) × active InventItemPricesV3.Price',
    recommendation: 'Review BOM scrap settings, material issuing controls and operation yields for the affected order.',
    evidence: [
      { entitySet: 'ProductionOrderBillOfMaterialLines', field: 'EstimatedInventoryQuantity,VariableScrapPercentage' },
      { entitySet: 'ProdJournalBomCDREntities', field: 'ProdId,ItemId,InventConsump,BOMScrap' },
      { entitySet: 'InventItemPricesV3', field: 'ItemNumber,Price,PriceQuantity' },
    ],
  },
  production_cost_overrun: {
    title: 'Production order actual cost exceeds estimated cost',
    formula: 'RealCostAmount - CostAmount (by CollectRefProdId, split material/labor)',
    recommendation: 'Investigate rate or usage variance in ProdCalcTransBiEntities before closing the order.',
    evidence: [{ entitySet: 'ProdCalcTransBiEntities', field: 'CollectRefProdId,CostAmount,RealCostAmount,CalcType' }],
  },
  purchase_price_variance: {
    title: 'Unfavorable purchase price variance',
    formula: 'VendPackingSlipTransBiEntities.LineAmount_W - receivedQty × weighted PurchaseOrderLinesV2.PurchasePrice',
    recommendation: 'Compare quotation benchmarks and approve price variances at receipt.',
    evidence: [
      { entitySet: 'PurchaseOrderLinesV2', field: 'PurchaseOrderNumber,ItemNumber,PurchasePrice' },
      { entitySet: 'VendPackingSlipTransBiEntities', field: 'OrigPurchid,ItemId,Qty,LineAmount_W' },
    ],
  },
  supplier_lateness: {
    title: 'Supplier delivery lateness exposure',
    formula: 'COUNT(receipt lines where DeliveryDate > RequestedDeliveryDate + 1 day) / total dated lines',
    recommendation: 'Expedite critical receipts, qualify alternate vendors, and revise safety lead times.',
    evidence: [
      { entitySet: 'PurchaseOrderLinesV2', field: 'RequestedDeliveryDate,ConfirmedDeliveryDate' },
      { entitySet: 'VendPackingSlipTransBiEntities', field: 'DeliveryDate,PurchaseLineExpectedDeliveryDate' },
    ],
  },
  scrap_loss: {
    title: 'Abnormal reported scrap quantity',
    formula: 'ReportedErrorInventoryQuantity × unit cost; flagged when order scrap rate > 3× median or > 2%',
    recommendation: 'Audit error causes in ProductionRouteTransactions and route operation scrap percentages.',
    evidence: [{ entitySet: 'ProductionRouteTransactions', field: 'ReportedErrorInventoryQuantity,ReportedGoodInventoryQuantity,ErrorCause' }],
  },
  excess_inventory_carrying: {
    title: 'Excess inventory carrying cost',
    formula: 'MAX(0, onHand - MAX(ROP + EOQ, 3 × leadTime × avgDailyDemand)) × unitCost × carryingRate',
    recommendation: 'Review slow-moving / excess items for consumption, transfer or controlled liquidation.',
    evidence: [
      { entitySet: 'InventorySitesOnHandV2', field: 'OnHandQuantity' },
      { entitySet: 'InventItemPricesV3', field: 'Price' },
    ],
  },
  inventory_adjustment_writeoff: {
    title: 'Inventory adjustment cost exposure',
    formula: 'ABS(InventoryMovementJournalEntriesV2.CostAmount) for adjustment/negative quantity lines',
    recommendation: 'Verify adjustment reason codes and reconcile physical counts.',
    evidence: [{ entitySet: 'InventoryMovementJournalEntriesV2', field: 'JournalNumber,ItemNumber,InventoryQuantity,CostAmount' }],
  },
  negative_product_margin: {
    title: 'Negative product gross margin',
    formula: 'SalesOrderLines.LineAmount - allocated production cost < 0',
    recommendation: 'Review selling price, BOM cost and production efficiency for the product.',
    evidence: [
      { entitySet: 'SalesOrderLines', field: 'ItemNumber,LineAmount,OrderedSalesQuantity' },
      { entitySet: 'ProdCalcTransBiEntities', field: 'RealCostAmount' },
    ],
  },
};

/** Deterministic, source-attributed financial leakage detection for manufacturing operations. */
export function detectManufacturingLeakage(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  inventory: InventoryResult,
  productMargins: Array<{ itemNumber: string; salesRevenue: number; grossMargin: number; marginPct: number | null }>,
  options: { carryingRate?: number; materialVarianceThresholdPct?: number; costVarianceThresholdPct?: number } = {},
): LeakageDetectionResult {
  const carryingRate = options.carryingRate ?? inventory.parameters.carryingRate;
  const materialThreshold = options.materialVarianceThresholdPct ?? 3;
  const costThreshold = options.costVarianceThresholdPct ?? 10;
  const findings: LeakageFinding[] = [];
  const byRule = Object.fromEntries(
    Object.keys(RULES).map((id) => [id, { count: 0, impact: 0 }]),
  ) as LeakageDetectionResult['byRule'];

  const add = (
    ruleId: LeakageRuleId,
    severity: LeakageFinding['severity'],
    affectedType: LeakageFinding['affectedType'],
    affectedId: string,
    impact: number,
    basis: LeakageFinding['impactBasis'],
    explanation: string,
    extraEvidence: EvidenceRef[] = [],
  ) => {
    const rule = RULES[ruleId];
    findings.push({
      id: `${ruleId}:${affectedId}`,
      ruleId,
      severity,
      title: rule.title,
      affectedType,
      affectedId,
      estimatedImpact: Math.round(impact * 100) / 100,
      impactBasis: basis,
      formula: rule.formula,
      explanation,
      recommendation: rule.recommendation,
      evidence: [...rule.evidence, ...extraEvidence],
    });
    byRule[ruleId]!.count += 1;
    byRule[ruleId]!.impact = Math.round((byRule[ruleId]!.impact + impact) * 100) / 100;
  };

  for (const m of facts.materialConsumption) {
    if (m.variancePct !== null && m.variancePct > materialThreshold && m.excessCost > 0) {
      add('material_overconsumption', m.variancePct > 15 ? 'critical' : m.variancePct > 8 ? 'high' : 'medium',
        'order', `${m.orderNumber}/${m.itemNumber}`, m.excessCost, 'estimated',
        `Actual ${m.actualQty} vs planned ${m.plannedQty} (+${m.variancePct}%), priced at ${m.unitCost}.`);
    }
  }
  for (const c of facts.costs) {
    if (c.variancePct !== null && c.variancePct > costThreshold && c.variance > 0) {
      add('production_cost_overrun', c.variancePct > 25 ? 'critical' : c.variancePct > 15 ? 'high' : 'medium',
        'order', c.orderNumber, c.variance, 'observed',
        `Actual cost ${c.actualTotalCost} vs estimated ${c.estimatedTotalCost} (+${c.variancePct}%).`);
    }
  }
  for (const s of facts.suppliers) {
    if (s.priceVarianceValue > 0) {
      add('purchase_price_variance', (s.priceVariancePct ?? 0) > 10 ? 'high' : 'medium',
        'supplier', s.vendorAccount, s.priceVarianceValue, 'observed',
        `${s.vendorName}: received value exceeds PO price by ${s.priceVarianceValue} (${s.priceVariancePct}%).`);
    }
    if (s.lateLines > 0) {
      add('supplier_lateness', (s.onTimePct ?? 100) < 60 ? 'high' : 'medium',
        'supplier', s.vendorAccount, s.lateLines, 'observed',
        `${s.lateLines} late receipt line(s), on-time rate ${s.onTimePct}%.`,
        [{ entitySet: 'VendPackingSlipTransBiEntities', field: `OrigPurchid,DeliveryDate`, note: `Vendor ${s.vendorAccount}` }]);
    }
  }
  const scrapZ = [...facts.orders].sort((a, b) => b.scrapRatePct - a.scrapRatePct);
  const medianScrap = scrapZ.length ? [...scrapZ].map((o) => o.scrapRatePct).sort((a, b) => a - b)[Math.floor(scrapZ.length / 2)]! : 0;
  for (const o of scrapZ) {
    if (o.scrapRatePct > 2 && o.scrapRatePct > Math.max(2, medianScrap * 3)) {
      const unitCost = inventory.policies.find((p) => p.itemNumber === o.itemNumber)?.unitCost ?? 0;
      add('scrap_loss', o.scrapRatePct > 10 ? 'critical' : 'high',
        'order', o.orderNumber, o.errorQty * unitCost, 'estimated',
        `${o.errorQty} error unit(s), ${o.scrapRatePct}% scrap rate (median ${medianScrap}%).`);
    }
  }
  for (const p of inventory.policies) {
    if (p.excessValue > 0) {
      add('excess_inventory_carrying', p.excessValue > 20_000 ? 'high' : 'medium',
        'inventory', p.itemNumber, p.excessValue * carryingRate, 'estimated',
        `${p.excessQty} excess unit(s), valuation ${p.excessValue}, annual carrying rate ${Math.round(carryingRate * 100)}%.`);
    }
  }
  for (const row of data.inventoryMovements.rows) {
    const qty = Number(row.InventoryQuantity || 0);
    const cost = Math.abs(Number(row.CostAmount || 0));
    if (cost > 0 && (qty < 0 || str(row.JournalNameId).toLowerCase().includes('adjust'))) {
      add('inventory_adjustment_writeoff', cost > 10_000 ? 'high' : 'medium',
        'inventory', `${String(row.JournalNumber || '')}/${String(row.ItemNumber || '')}`, cost, 'observed',
        `Inventory journal ${String(row.JournalNumber || '')} quantity ${qty}, cost ${cost}.`);
    }
  }
  for (const p of productMargins) {
    if (p.salesRevenue > 0 && p.grossMargin < 0) {
      add('negative_product_margin', p.grossMargin < -10_000 ? 'critical' : 'high',
        'inventory', p.itemNumber, -p.grossMargin, 'estimated',
        `Revenue ${p.salesRevenue} vs allocated production cost; margin ${p.marginPct}%.`);
    }
  }

  const severityRank: Record<LeakageFinding['severity'], number> = { critical: 0, high: 1, medium: 2, low: 3 };
  findings.sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || b.estimatedImpact - a.estimatedImpact);
  // Compare apples to apples: count supplier_lateness and excess_inventory_carrying as non-additive signals
  // in total exposure (they are line counts / annualized carrying estimates), while summing direct money.
  const monetary = findings.filter((f) => f.ruleId !== 'supplier_lateness');
  return {
    generatedAt: new Date().toISOString(),
    deterministic: true,
    readOnly: true,
    totalEstimatedExposure: Math.round(monetary.reduce((s, f) => s + f.estimatedImpact, 0) * 100) / 100,
    observedImpact: Math.round(monetary.filter((f) => f.impactBasis === 'observed').reduce((s, f) => s + f.estimatedImpact, 0) * 100) / 100,
    estimatedImpact: Math.round(monetary.filter((f) => f.impactBasis === 'estimated').reduce((s, f) => s + f.estimatedImpact, 0) * 100) / 100,
    findings,
    byRule,
    methodology: 'Deterministic rule-based detection over metadata-validated D365 entities. Each finding carries its formula and source entity/field references. "observed" impacts come directly from ERP amounts; "estimated" impacts apply active item prices or configured carrying rates. Rules may overlap (e.g. material variance and cost overrun), so total exposure is an indicative upper bound, not an accounting restatement.',
  };
}
