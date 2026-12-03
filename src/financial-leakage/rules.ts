import type { FinancialLeakageThresholds, LeakageSeverity } from './types';

export const DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS: FinancialLeakageThresholds = {
  marginDropWarningPct: 5,
  marginDropHighPct: 15,
  marginDropCriticalPct: 30,
  lowMarginWarningPct: 10,
  negativeMarginSeverity: 'Critical',
  purchaseIncreaseWarningPct: 10,
  purchaseIncreaseHighPct: 25,
  purchaseIncreaseCriticalPct: 50,
  customerLowMarginWarningPct: 10,
  customerLowMarginHighPct: 5,
  customerLowMarginCriticalPct: 0,
  customerMinRevenue: 10000,
  productionVarianceWarningPct: 5,
  productionVarianceHighPct: 15,
  productionVarianceCriticalPct: 30,
  inventorySlowDays: 90,
  inventoryExposureWarning: 10000,
  inventoryExposureHigh: 50000,
  inventoryExposureCritical: 150000,
};

export function clampThresholds(input: Partial<FinancialLeakageThresholds> | undefined): FinancialLeakageThresholds {
  const t = { ...DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS, ...(input ?? {}) };
  const pos = (v: number, fallback: number) => (Number.isFinite(v) && v >= 0 ? v : fallback);
  return {
    ...t,
    marginDropWarningPct: pos(t.marginDropWarningPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.marginDropWarningPct),
    marginDropHighPct: pos(t.marginDropHighPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.marginDropHighPct),
    marginDropCriticalPct: pos(t.marginDropCriticalPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.marginDropCriticalPct),
    lowMarginWarningPct: pos(t.lowMarginWarningPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.lowMarginWarningPct),
    negativeMarginSeverity: (['Critical', 'High', 'Medium', 'Low'] as LeakageSeverity[]).includes(t.negativeMarginSeverity)
      ? t.negativeMarginSeverity
      : DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.negativeMarginSeverity,
    purchaseIncreaseWarningPct: pos(t.purchaseIncreaseWarningPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.purchaseIncreaseWarningPct),
    purchaseIncreaseHighPct: pos(t.purchaseIncreaseHighPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.purchaseIncreaseHighPct),
    purchaseIncreaseCriticalPct: pos(t.purchaseIncreaseCriticalPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.purchaseIncreaseCriticalPct),
    customerLowMarginWarningPct: pos(t.customerLowMarginWarningPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.customerLowMarginWarningPct),
    customerLowMarginHighPct: pos(t.customerLowMarginHighPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.customerLowMarginHighPct),
    customerLowMarginCriticalPct: pos(t.customerLowMarginCriticalPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.customerLowMarginCriticalPct),
    customerMinRevenue: pos(t.customerMinRevenue, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.customerMinRevenue),
    productionVarianceWarningPct: pos(t.productionVarianceWarningPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.productionVarianceWarningPct),
    productionVarianceHighPct: pos(t.productionVarianceHighPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.productionVarianceHighPct),
    productionVarianceCriticalPct: pos(t.productionVarianceCriticalPct, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.productionVarianceCriticalPct),
    inventorySlowDays: Math.max(1, Math.trunc(pos(t.inventorySlowDays, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.inventorySlowDays))),
    inventoryExposureWarning: pos(t.inventoryExposureWarning, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.inventoryExposureWarning),
    inventoryExposureHigh: pos(t.inventoryExposureHigh, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.inventoryExposureHigh),
    inventoryExposureCritical: pos(t.inventoryExposureCritical, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS.inventoryExposureCritical),
  };
}

export function marginDropSeverity(dropPct: number, t: FinancialLeakageThresholds): LeakageSeverity {
  if (dropPct >= t.marginDropCriticalPct) return 'Critical';
  if (dropPct >= t.marginDropHighPct) return 'High';
  if (dropPct >= t.marginDropWarningPct) return 'Medium';
  return 'Low';
}

export function lowMarginSeverity(marginPct: number, t: FinancialLeakageThresholds): LeakageSeverity {
  if (marginPct < 0) return t.negativeMarginSeverity;
  if (marginPct <= t.customerLowMarginCriticalPct) return 'Critical';
  if (marginPct <= t.customerLowMarginHighPct) return 'High';
  if (marginPct <= t.customerLowMarginWarningPct) return 'Medium';
  return 'Low';
}

export function purchaseIncreaseSeverity(increasePct: number, t: FinancialLeakageThresholds): LeakageSeverity {
  if (increasePct >= t.purchaseIncreaseCriticalPct) return 'Critical';
  if (increasePct >= t.purchaseIncreaseHighPct) return 'High';
  if (increasePct >= t.purchaseIncreaseWarningPct) return 'Medium';
  return 'Low';
}

export function productionVarianceSeverity(variancePct: number, t: FinancialLeakageThresholds): LeakageSeverity {
  if (variancePct >= t.productionVarianceCriticalPct) return 'Critical';
  if (variancePct >= t.productionVarianceHighPct) return 'High';
  if (variancePct >= t.productionVarianceWarningPct) return 'Medium';
  return 'Low';
}

export function inventoryExposureSeverity(exposure: number, t: FinancialLeakageThresholds): LeakageSeverity {
  if (exposure >= t.inventoryExposureCritical) return 'Critical';
  if (exposure >= t.inventoryExposureHigh) return 'High';
  if (exposure >= t.inventoryExposureWarning) return 'Medium';
  return 'Low';
}
