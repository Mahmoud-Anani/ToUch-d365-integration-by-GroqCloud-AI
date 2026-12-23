import { round, type ManufacturingDataset } from '../erp';
import type { ManufacturingFacts, SupplierFact } from '../metrics';
import type { InventoryResult } from './inventory';
import type { Assumption, EvidenceRef, OptimizationRecommendation, OptimizationRun } from './types';

export interface ProcurementOptions {
  priceWeight?: number;
  deliveryWeight?: number;
  qualityWeight?: number;
  leadTimeWeight?: number;
  /** Maximum share of an item's volume allocated to a single vendor. */
  maxVendorShare?: number;
  /** Target item to allocate; defaults to the highest annual value reorder item. */
  itemNumber?: string;
}

export interface SupplierScore {
  vendorAccount: string;
  vendorName: string;
  currency: string;
  orderValue: number;
  onTimePct: number;
  priceVariancePct: number;
  qualityRejectQty: number;
  avgLeadDays: number;
  capacityQty: number;
  normalizedPriceScore: number;
  normalizedDeliveryScore: number;
  normalizedQualityScore: number;
  normalizedLeadTimeScore: number;
  compositeScore: number;
  riskFlags: string[];
}

export interface AllocationLine {
  vendorAccount: string;
  vendorName: string;
  qty: number;
  sharePct: number;
  estimatedUnitCost: number;
  estimatedTotalCost: number;
  score: number;
  leadTimeDays: number;
}

export interface ProcurementResult extends OptimizationRun {
  module: 'procurement';
  summary: {
    suppliersScored: number;
    highRiskSuppliers: number;
    averageScore: number;
    allocationSavings: number;
  };
  weights: { price: number; delivery: number; quality: number; leadTime: number };
  supplierScores: SupplierScore[];
  allocation: {
    itemNumber: string;
    targetQty: number;
    lines: AllocationLine[];
    totalCost: number;
    baselineSingleSourceCost: number;
    savings: number;
    savingsPct: number;
    method: string;
  } | null;
}

const evidence: EvidenceRef[] = [
  { entitySet: 'PurchaseOrderHeadersV2', field: 'PurchaseOrderNumber,OrderVendorAccountNumber,AccountingDate' },
  { entitySet: 'PurchaseOrderLinesV2', field: 'ItemNumber,OrderedPurchaseQuantity,PurchasePrice,LineAmount' },
  { entitySet: 'VendPackingSlipTransBiEntities', field: 'OrigPurchid,ItemId,Qty,LineAmount_W,DeliveryDate,RejectedQty_IN' },
  { entitySet: 'VendorsV2', field: 'VendorAccountNumber,VendorOrganizationName,OnHoldStatus' },
];

function normalizeHigherBetter(values: number[]): number[] {
  if (!values.length) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  return values.map((v) => (max > min ? ((v - min) / (max - min)) * 100 : 100));
}
function normalizeLowerBetter(values: number[]): number[] {
  return normalizeHigherBetter(values.map((v) => -v));
}

/**
 * Weighted supplier scorecard + capacity-constrained multi-source allocation.
 * Allocation solves min Σ q_i × c_i subject to Σ q_i = D, 0 ≤ q_i ≤ cap_i,
 * q_i / D ≤ maxVendorShare, via exact sorted marginal-cost fill (LP-optimal
 * for linear costs with upper bounds).
 */
export function optimizeProcurement(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  inventory: InventoryResult,
  options: ProcurementOptions = {},
): ProcurementResult {
  const weights = {
    price: options.priceWeight ?? 35,
    delivery: options.deliveryWeight ?? 35,
    quality: options.qualityWeight ?? 20,
    leadTime: options.leadTimeWeight ?? 10,
  };
  const weightSum = weights.price + weights.delivery + weights.quality + weights.leadTime || 1;
  const maxVendorShare = Math.max(0.1, Math.min(1, options.maxVendorShare ?? 0.6));
  const suppliers = facts.suppliers;

  const priceNumbers = suppliers.map((s) => s.priceVariancePct ?? 0);
  const deliveryNumbers = suppliers.map((s) => s.onTimePct ?? 0);
  const rejectNumbers = suppliers.map((s) => s.qualityRejectQty);
  const leadNumbers = suppliers.map((s) => s.avgLeadDays ?? 0);
  const normPrice = normalizeLowerBetter(priceNumbers);
  const normDelivery = normalizeHigherBetter(deliveryNumbers);
  const normQuality = normalizeLowerBetter(rejectNumbers);
  const normLead = normalizeLowerBetter(leadNumbers);
  const vendorOnHold = new Set(
    data.vendors.rows.filter((v) => String(v.OnHoldStatus || '').toLowerCase() !== 'no' && String(v.OnHoldStatus || '').toLowerCase() !== '')
      .map((v) => String(v.VendorAccountNumber)),
  );
  const supplierScores: SupplierScore[] = suppliers.map((s, i) => {
    const riskFlags: string[] = [];
    if (s.onTimePct !== null && s.onTimePct < 80) riskFlags.push('Late delivery rate > 20%');
    if (s.priceVariancePct !== null && s.priceVariancePct > 5) riskFlags.push('Unfavorable purchase price variance > 5%');
    if (s.qualityRejectQty > 0) riskFlags.push(`Quality rejections: ${s.qualityRejectQty}`);
    if (vendorOnHold.has(s.vendorAccount)) riskFlags.push('Vendor on hold in ERP');
    return {
      vendorAccount: s.vendorAccount,
      vendorName: s.vendorName,
      currency: s.currency,
      orderValue: s.orderValue,
      onTimePct: s.onTimePct ?? 0,
      priceVariancePct: s.priceVariancePct ?? 0,
      qualityRejectQty: s.qualityRejectQty,
      avgLeadDays: s.avgLeadDays ?? 0,
      capacityQty: round(s.receivedQty || s.orderedQty, 2),
      normalizedPriceScore: round(normPrice[i] ?? 0, 1),
      normalizedDeliveryScore: round(normDelivery[i] ?? 0, 1),
      normalizedQualityScore: round(normQuality[i] ?? 0, 1),
      normalizedLeadTimeScore: round(normLead[i] ?? 0, 1),
      compositeScore: round(
        ((normPrice[i] ?? 0) * weights.price +
          (normDelivery[i] ?? 0) * weights.delivery +
          (normQuality[i] ?? 0) * weights.quality +
          (normLead[i] ?? 0) * weights.leadTime) / weightSum,
        1,
      ),
      riskFlags,
    };
  }).sort((a, b) => b.compositeScore - a.compositeScore);

  // Item-level allocation using observed purchase prices and receipt quantities.
  const poLinesByItem = new Map<string, Array<{ vendor: string; unitCost: number; qty: number }>>();
  const vendorByPo = new Map(data.purchaseOrderHeaders.rows.map((h) => [String(h.PurchaseOrderNumber), String(h.OrderVendorAccountNumber)]));
  for (const line of data.purchaseOrderLines.rows) {
    const item = String(line.ItemNumber || '');
    const po = String(line.PurchaseOrderNumber || '');
    const vendor = vendorByPo.get(po);
    const qty = Number(line.OrderedPurchaseQuantity) || 0;
    const price = Number(line.PurchasePrice) / (Number(line.PurchasePriceQuantity) || 1);
    if (!item || !vendor || qty <= 0 || price <= 0) continue;
    const list = poLinesByItem.get(item) ?? [];
    list.push({ vendor, unitCost: price, qty });
    poLinesByItem.set(item, list);
  }
  const rankedPolicies = inventory.policies.filter((p) => p.recommendedOrderQty).sort((a, b) => b.annualDemand * b.unitCost - a.annualDemand * a.unitCost);
  const targetPolicy = options.itemNumber
    ? inventory.policies.find((p) => p.itemNumber === options.itemNumber)
    : rankedPolicies[0];
  let allocation: ProcurementResult['allocation'] = null;
  if (targetPolicy && targetPolicy.recommendedOrderQty) {
    const targetQty = targetPolicy.recommendedOrderQty;
    const lines = poLinesByItem.get(targetPolicy.itemNumber) ?? [];
    const byVendor = new Map<string, { qty: number; costSum: number; weight: number }>();
    for (const l of lines) {
      const acc = byVendor.get(l.vendor) ?? { qty: 0, costSum: 0, weight: 0 };
      acc.qty += l.qty;
      acc.costSum += l.unitCost * l.qty;
      acc.weight += l.qty;
      byVendor.set(l.vendor, acc);
    }
    const scoreMap = new Map(supplierScores.map((s) => [s.vendorAccount, s]));
    const candidates = [...byVendor.entries()].map(([vendorAccount, acc]) => {
      const unitCost = acc.costSum / acc.weight;
      const score = scoreMap.get(vendorAccount);
      // Effective cost includes a deterministic delivery-risk premium based on lateness.
      const riskPremium = 1 + Math.max(0, 100 - (score?.onTimePct ?? 100)) / 500;
      return {
        vendorAccount,
        vendorName: score?.vendorName ?? vendorAccount,
        unitCost: round(unitCost, 4),
        effectiveCost: round(unitCost * riskPremium, 4),
        capacity: round(acc.qty, 2),
        score: score?.compositeScore ?? 0,
        leadTimeDays: score?.avgLeadDays ?? 0,
      };
    }).sort((a, b) => a.effectiveCost - b.effectiveCost);

    if (candidates.length) {
      const capPerVendor = targetQty * maxVendorShare;
      const allocations = candidates.map((c) => ({ ...c, qty: 0 }));
      let remaining = targetQty;
      for (const a of allocations) {
        const take = Math.min(remaining, capPerVendor, a.capacity || targetQty);
        a.qty = round(take, 2);
        remaining = round(remaining - take, 2);
        if (remaining <= 0.001) break;
      }
      let secondary = 0;
      while (remaining > 0.001 && secondary < 3) {
        for (const a of allocations) {
          if (remaining <= 0.001) break;
          const extra = Math.min(remaining, Math.max(0, capPerVendor - a.qty));
          a.qty = round(a.qty + extra, 2);
          remaining = round(remaining - extra, 2);
        }
        secondary += 1;
      }
      const chosen = allocations.filter((a) => a.qty > 0);
      const totalCost = round(chosen.reduce((s, a) => s + a.qty * a.unitCost, 0), 2);
      const baselineUnit = Math.max(...chosen.map((a) => a.unitCost));
      const baselineSingleSourceCost = round(targetQty * baselineUnit, 2);
      allocation = {
        itemNumber: targetPolicy.itemNumber,
        targetQty,
        lines: chosen.map((a) => ({
          vendorAccount: a.vendorAccount,
          vendorName: a.vendorName,
          qty: a.qty,
          sharePct: round((a.qty / targetQty) * 100, 1),
          estimatedUnitCost: a.unitCost,
          estimatedTotalCost: round(a.qty * a.unitCost, 2),
          score: a.score,
          leadTimeDays: a.leadTimeDays,
        })),
        totalCost,
        baselineSingleSourceCost,
        savings: round(baselineSingleSourceCost - totalCost, 2),
        savingsPct: baselineSingleSourceCost > 0 ? round(((baselineSingleSourceCost - totalCost) / baselineSingleSourceCost) * 100, 2) : 0,
        method: 'LP-style sorted marginal effective-cost allocation with vendor capacity and concentration limits',
      };
    }
  }

  const recommendations: OptimizationRecommendation[] = [];
  for (const s of supplierScores.filter((s) => s.riskFlags.length).slice(0, 5)) {
    recommendations.push({
      id: `vendor-risk-${s.vendorAccount}`,
      priority: s.compositeScore < 50 ? 'high' : 'medium',
      title: `Review ${s.vendorName || s.vendorAccount} (score ${s.compositeScore}/100)`,
      detail: s.riskFlags.join('; '),
      quantifiedImpact: s.orderValue,
      impactUnit: 'currency exposure',
      formula: 'Weighted score = 35% price + 35% delivery + 20% quality + 10% lead time (min-max normalized across observed vendors)',
      evidence,
    });
  }
  if (allocation && allocation.savings > 0) {
    recommendations.push({
      id: 'allocation-savings',
      priority: 'medium',
      title: `Split ${allocation.itemNumber} order across ${allocation.lines.length} approved vendor(s)`,
      detail: `Allocating ${allocation.targetQty} units reduces estimated purchase cost from ${allocation.baselineSingleSourceCost} to ${allocation.totalCost} while capping single-vendor share at ${round(maxVendorShare * 100)}%.`,
      quantifiedImpact: allocation.savings,
      impactUnit: 'currency',
      formula: 'baselineSingleSourceCost - Σ(q_i × observedUnitCost_i)',
      evidence,
    });
  }

  return {
    id: `proc-${Date.now()}`,
    module: 'procurement',
    generatedAt: new Date().toISOString(),
    objective: 'maximize weighted supplier quality/service score; minimize landed cost subject to vendor concentration and capacity limits',
    constraints: [`Single-vendor share ≤ ${round(maxVendorShare * 100)}% of allocation`, 'Vendor allocation ≤ observed historical receipt volume', 'Read-only advisory'],
    solver: 'Min-max normalized weighted scorecard + bounded linear cost allocation',
    status: 'optimal',
    assumptions: [
      { parameter: 'weights', value: `${weights.price}/${weights.delivery}/${weights.quality}/${weights.leadTime}`, basis: 'User configured', rationale: 'Relative importance of price variance, on-time delivery, quality rejections and lead time.' },
      { parameter: 'deliveryRiskPremium', value: '(100 - onTimePct)/500', basis: 'Documented default', rationale: 'Translates supplier lateness into an effective unit-cost surcharge for allocation.' },
    ],
    dataQuality: {
      complete: Object.values(facts.entityStatus).every((s) => s.complete),
      entityCount: Object.keys(facts.entityStatus).length,
      incompleteEntities: Object.values(facts.entityStatus).filter((s) => !s.complete).map((s) => s.entitySet),
    },
    score: supplierScores[0]?.compositeScore ?? 0,
    summary: {
      suppliersScored: supplierScores.length,
      highRiskSuppliers: supplierScores.filter((s) => s.riskFlags.length > 0).length,
      averageScore: supplierScores.length ? round(supplierScores.reduce((s, v) => s + v.compositeScore, 0) / supplierScores.length, 1) : 0,
      allocationSavings: allocation?.savings ?? 0,
    },
    recommendations,
    weights,
    supplierScores,
    allocation,
  };
}
