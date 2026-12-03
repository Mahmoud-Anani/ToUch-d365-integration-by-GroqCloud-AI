import type { LeakageSeverity, MoneyValue, MetricState } from './types';

export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function money(amount: number | null, currency: string | null, state: MetricState, note?: string): MoneyValue {
  return { amount: amount === null ? null : round(amount, 2), currency, state, ...(note ? { note } : {}) };
}

export function grossProfit(revenue: number, cogs: number): number {
  return round(revenue - cogs, 2);
}

export function grossMarginPct(revenue: number, cogs: number): number | null {
  if (!Number.isFinite(revenue) || revenue === 0) return null;
  return round(((revenue - cogs) / revenue) * 100, 2);
}

export function percentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return round(((current - previous) / previous) * 100, 2);
}

export function costVariance(actualCost: number, standardCost: number): number {
  return round(actualCost - standardCost, 2);
}

export function costVariancePct(actualCost: number, standardCost: number): number | null {
  if (!Number.isFinite(standardCost) || standardCost === 0) return null;
  return round(((actualCost - standardCost) / standardCost) * 100, 2);
}

export function inventoryExposure(quantityOnHand: number, unitCost: number): number {
  return round(quantityOnHand * unitCost, 2);
}

export function normalizeCurrency(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toUpperCase();
  return trimmed ? trimmed : null;
}

export function severityFromThresholds(
  value: number,
  thresholds: { warning: number; high: number; critical: number },
  direction: 'higher-is-worse' | 'lower-is-worse' = 'higher-is-worse',
): LeakageSeverity {
  const v = direction === 'lower-is-worse' ? -value : value;
  if (v >= thresholds.critical) return 'Critical';
  if (v >= thresholds.high) return 'High';
  if (v >= thresholds.warning) return 'Medium';
  return 'Low';
}

export function isHighRisk(severity: LeakageSeverity): boolean {
  return severity === 'Critical' || severity === 'High';
}

export function sumAmounts(values: MoneyValue[]): MoneyValue {
  const currencies = new Set(values.map((v) => v.currency).filter((c): c is string => Boolean(c)));
  const usable = values.filter((v) => typeof v.amount === 'number' && Number.isFinite(v.amount));
  if (usable.length === 0) {
    return money(null, currencies.size === 1 ? [...currencies][0] ?? null : null, 'unavailable', 'No financial amount could be calculated from available data.');
  }
  if (currencies.size > 1) {
    return money(null, null, 'unavailable', `Amounts use multiple currencies (${[...currencies].join(', ')}) and were not combined.`);
  }
  const amount = usable.reduce((acc, v) => acc + (v.amount ?? 0), 0);
  const state: MetricState = usable.some((v) => v.state === 'estimated') ? 'estimated' : 'actual';
  return money(amount, usable[0]?.currency ?? null, state);
}
