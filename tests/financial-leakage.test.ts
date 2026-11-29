import { describe, expect, it } from 'vitest';
import {
  grossProfit,
  grossMarginPct,
  percentChange,
  costVariance,
  costVariancePct,
  inventoryExposure,
  sumAmounts,
  money,
} from '../src/financial-leakage/calculations';
import { marginDropSeverity, lowMarginSeverity, purchaseIncreaseSeverity, productionVarianceSeverity, inventoryExposureSeverity, DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS } from '../src/financial-leakage/rules';

describe('financial leakage calculations', () => {
  it('computes required formulas', () => {
    expect(grossProfit(1000, 600)).toBe(400);
    expect(grossMarginPct(1000, 600)).toBe(40);
    expect(percentChange(110, 100)).toBe(10);
    expect(costVariance(1200, 1000)).toBe(200);
    expect(costVariancePct(1200, 1000)).toBe(20);
    expect(inventoryExposure(50, 20)).toBe(1000);
  });

  it('handles zero denominators safely', () => {
    expect(grossMarginPct(0, 100)).toBeNull();
    expect(percentChange(10, 0)).toBeNull();
    expect(costVariancePct(10, 0)).toBeNull();
  });

  it('does not combine mixed currencies', () => {
    const total = sumAmounts([money(100, 'USD', 'actual'), money(50, 'EUR', 'actual')]);
    expect(total.amount).toBeNull();
    expect(total.state).toBe('unavailable');
  });
});

describe('financial leakage severity rules', () => {
  const t = DEFAULT_FINANCIAL_LEAKAGE_THRESHOLDS;
  it('classifies margin drop severity', () => {
    expect(marginDropSeverity(5, t)).toBe('Medium');
    expect(marginDropSeverity(15, t)).toBe('High');
    expect(marginDropSeverity(30, t)).toBe('Critical');
  });
  it('classifies low/negative margin severity', () => {
    expect(lowMarginSeverity(-1, t)).toBe('Critical');
    expect(lowMarginSeverity(4, t)).toBe('High');
    expect(lowMarginSeverity(9, t)).toBe('Medium');
  });
  it('classifies purchase increase severity', () => {
    expect(purchaseIncreaseSeverity(10, t)).toBe('Medium');
    expect(purchaseIncreaseSeverity(25, t)).toBe('High');
    expect(purchaseIncreaseSeverity(50, t)).toBe('Critical');
  });
  it('classifies production variance severity', () => {
    expect(productionVarianceSeverity(5, t)).toBe('Medium');
    expect(productionVarianceSeverity(15, t)).toBe('High');
    expect(productionVarianceSeverity(30, t)).toBe('Critical');
  });
  it('classifies inventory exposure severity', () => {
    expect(inventoryExposureSeverity(10000, t)).toBe('Medium');
    expect(inventoryExposureSeverity(50000, t)).toBe('High');
    expect(inventoryExposureSeverity(150000, t)).toBe('Critical');
  });
});
