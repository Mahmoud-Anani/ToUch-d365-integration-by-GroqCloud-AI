import { dateKey, num, round, str, type ManufacturingDataset } from './erp';
import type { ManufacturingFacts } from './metrics';
import { dailyDemandSeries, type InventoryResult } from './or/inventory';
import type { EvidenceRef } from './or/types';

export interface ForecastPoint {
  period: string;
  actual: number | null;
  fitted: number | null;
  forecast: number | null;
  lower95: number | null;
  upper95: number | null;
}

export interface ForecastSeries {
  seriesId: string;
  label: string;
  method: 'ses' | 'moving_average' | 'linear_trend' | 'naive';
  samples: number;
  points: ForecastPoint[];
  accuracy: { mae: number; mapePct: number | null; rmse: number; backtestSplit: number };
  forecastHorizon: number;
  evidence: EvidenceRef[];
}

export interface AnomalySignal {
  id: string;
  category: 'cost_variance' | 'material_consumption' | 'scrap' | 'delivery_delay';
  entitySet: string;
  recordKey: string;
  observedValue: number;
  baselineMean: number;
  robustZScore: number;
  severity: 'warning' | 'critical';
  explanation: string;
}

export interface DelayPrediction {
  orderNumber: string;
  itemNumber: string;
  status: string;
  remainingQty: number;
  scheduledLeadDays: number | null;
  priority: number;
  riskScore: number;
  riskBand: 'low' | 'medium' | 'high';
  drivers: string[];
}

export interface PredictiveResult {
  generatedAt: string;
  forecasts: ForecastSeries[];
  anomalies: AnomalySignal[];
  delayPredictions: DelayPrediction[];
  modelQuality: {
    closedOrdersCalibrationSample: number;
    observedLateOrders: number;
    observedLateRatePct: number;
    methodologyNote: string;
  };
  assumptions: string[];
}

function sse(values: number[], predict: (index: number) => number): number {
  return values.reduce((s, v, i) => s + (v - predict(i)) ** 2, 0);
}

function sesForecast(values: number[], alpha: number): { fitted: number[]; next: number } {
  if (!values.length) return { fitted: [], next: 0 };
  let level = values[0]!;
  const fitted: number[] = [level];
  for (let i = 1; i < values.length; i += 1) {
    fitted.push(level);
    level = alpha * values[i]! + (1 - alpha) * level;
  }
  return { fitted, next: level };
}

function linearForecast(values: number[]): { fitted: number[]; next: number } {
  const n = values.length;
  if (n === 0) return { fitted: [], next: 0 };
  if (n === 1) return { fitted: [values[0]!], next: values[0]! };
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i += 1) {
    numerator += (i - xMean) * (values[i]! - yMean);
    denominator += (i - xMean) ** 2;
  }
  const slope = denominator > 0 ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;
  const fitted = values.map((_, i) => round(Math.max(0, intercept + slope * i), 3));
  return { fitted, next: Math.max(0, intercept + slope * n) };
}

function movingAverageForecast(values: number[], window: number): { fitted: number[]; next: number } {
  const fitted = values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - window), i);
    return slice.length ? slice.reduce((a, b) => a + b, 0) / slice.length : values[0]!;
  });
  const last = values.slice(-window);
  return { fitted, next: last.length ? last.reduce((a, b) => a + b, 0) / last.length : 0 };
}

function fitBestForecast(values: number[], horizon = 3): Omit<ForecastSeries, 'seriesId' | 'label' | 'evidence'> {
  if (values.length < 2) {
    return {
      method: 'naive',
      samples: values.length,
      points: values.map((v, i) => ({ period: String(i + 1), actual: v, fitted: v, forecast: null, lower95: null, upper95: null })),
      accuracy: { mae: 0, mapePct: null, rmse: 0, backtestSplit: 0 },
      forecastHorizon: horizon,
    };
  }
  const split = Math.max(2, Math.floor(values.length * 0.7));
  const train = values.slice(0, split);
  const test = values.slice(split);
  const candidates: Array<{ name: ForecastSeries['method']; predict: (trainValues: number[], horizon: number) => { fitted: number[]; next: number[] } }> = [
    {
      name: 'naive',
      predict: (v, h) => ({ fitted: v.map(() => 0).map((_, i) => v[Math.max(0, i - 1)]!), next: Array(h).fill(v[v.length - 1]!) }),
    },
    {
      name: 'moving_average',
      predict: (v, h) => {
        const window = Math.min(3, Math.max(1, v.length));
        const ma = movingAverageForecast(v, window);
        return { fitted: ma.fitted, next: Array(h).fill(ma.next) };
      },
    },
    {
      name: 'ses',
      predict: (v, h) => {
        let bestAlpha = 0.3;
        let bestError = Number.POSITIVE_INFINITY;
        for (let a = 0.1; a <= 0.9; a += 0.1) {
          const res = sesForecast(v, a);
          const err = sse(v, (i) => res.fitted[i]!);
          if (err < bestError) { bestError = err; bestAlpha = a; }
        }
        let level = v[0]!;
        const fitted: number[] = [level];
        for (let i = 1; i < v.length; i += 1) {
          fitted.push(level);
          level = bestAlpha * v[i]! + (1 - bestAlpha) * level;
        }
        return { fitted, next: Array(h).fill(level) };
      },
    },
    {
      name: 'linear_trend',
      predict: (v, h) => {
        const model = linearForecast(v);
        return { fitted: model.fitted, next: Array.from({ length: h }, (_, i) => Math.max(0, model.next + (i + 1) * (model.next - (model.fitted.at(-1) ?? 0)) / Math.max(1, v.length))) };
      },
    },
  ];
  let best: { name: ForecastSeries['method']; rmse: number } | null = null;
  for (const c of candidates) {
    const result = c.predict(train, test.length);
    const rmse = Math.sqrt(sse(test, (i) => result.fitted[split + i] ?? result.next[0] ?? 0) / test.length);
    if (!best || rmse < best.rmse) best = { name: c.name, rmse };
  }
  const chosen = candidates.find((c) => c.name === best!.name)!;
  const full = chosen.predict(values, horizon);
  const residuals = values.map((v, i) => v - (full.fitted[i] ?? v));
  const meanResidual = residuals.reduce((a, b) => a + b, 0) / residuals.length;
  const residualStd = Math.sqrt(residuals.reduce((s, r) => s + (r - meanResidual) ** 2, 0) / Math.max(1, residuals.length - 1));
  const errors = test.map((v, i) => Math.abs(v - (full.fitted[split + i] ?? full.next[0] ?? 0)));
  const mae = errors.reduce((a, b) => a + b, 0) / Math.max(1, errors.length);
  const mapeValues = test.map((v, i) => (v > 0 ? Math.abs(v - (full.fitted[split + i] ?? full.next[0] ?? 0)) / v * 100 : null)).filter((v): v is number => v !== null);
  const points: ForecastPoint[] = values.map((v, i) => ({
    period: String(i + 1),
    actual: v,
    fitted: round(full.fitted[i] ?? v, 3),
    forecast: null,
    lower95: null,
    upper95: null,
  }));
  for (let i = 0; i < horizon; i += 1) {
    const prediction = Math.max(0, full.next[i] ?? full.next[0] ?? 0);
    const band = 1.96 * residualStd * Math.sqrt(1 + (i + 1) / Math.max(1, values.length));
    points.push({
      period: String(values.length + i + 1),
      actual: null,
      fitted: null,
      forecast: round(prediction, 3),
      lower95: round(Math.max(0, prediction - band), 3),
      upper95: round(prediction + band, 3),
    });
  }
  return {
    method: chosen.name,
    samples: values.length,
    points,
    accuracy: {
      mae: round(mae, 3),
      mapePct: mapeValues.length ? round(mapeValues.reduce((a, b) => a + b, 0) / mapeValues.length, 2) : null,
      rmse: round(best!.rmse, 3),
      backtestSplit: split,
    },
    forecastHorizon: horizon,
  };
}

function robustZScores(values: number[]): number[] {
  if (values.length < 3) return values.map(() => 0);
  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  const deviations = values.map((v) => Math.abs(v - median)).sort((a, b) => a - b);
  const mad = deviations[Math.floor(deviations.length / 2)]!;
  const scale = mad > 0 ? 1.4826 * mad : (sorted.at(-1)! - sorted[0]!) / 4 || 1;
  return values.map((v) => (v - median) / scale);
}

export function buildPredictiveIntelligence(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  inventory: InventoryResult,
  options: { horizonMonths?: number } = {},
): PredictiveResult {
  const horizon = Math.max(1, Math.min(12, options.horizonMonths ?? 3));
  const forecasts: ForecastSeries[] = [];
  const monthlyQty = facts.monthlyTrends.map((m) => m.deliveredQty);
  if (monthlyQty.length >= 3) {
    const fit = fitBestForecast(monthlyQty, horizon);
    forecasts.push({
      seriesId: 'monthly_production_output',
      label: 'Monthly production output (units)',
      evidence: [{ entitySet: 'ProductionOrderHeaders', field: 'ScheduledQuantity,RemainingReportAsFinishedQuantity,EndedDate' }],
      ...fit,
      points: (monthlyQty.map((v, i): ForecastPoint => ({
        period: facts.monthlyTrends[i]!.month,
        actual: v,
        fitted: fit.points[i]?.fitted ?? null,
        forecast: null,
        lower95: null,
        upper95: null,
      })) as ForecastPoint[]).concat(fit.points.slice(monthlyQty.length).map((p, i): ForecastPoint => ({
        ...p,
        period: `forecast+${i + 1}`,
      }))),
      accuracy: fit.accuracy,
    });
  }

  // Item-level daily demand forecasts for the top 5 consumed items.
  const series = dailyDemandSeries(data);
  const topItems = inventory.policies
    .filter((p) => p.avgDailyDemand > 0)
    .sort((a, b) => b.annualDemand * b.unitCost - a.annualDemand * a.unitCost)
    .slice(0, 5);
  for (const policy of topItems) {
    const map = series.get(policy.itemNumber);
    if (!map || map.size < 7) continue;
    const daily = [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, qty]) => qty);
    const fit = fitBestForecast(daily, 7);
    forecasts.push({
      seriesId: `item_${policy.itemNumber}`,
      label: `${policy.itemNumber} daily consumption`,
      evidence: [{ entitySet: 'ProdJournalBomCDREntities', field: 'ItemId,InventConsump,TransDate', note: `${map.size} observed consumption days` }],
      ...fit,
      points: (daily.map((v, i): ForecastPoint => ({
        period: [...map.keys()].sort()[i]!,
        actual: v,
        fitted: fit.points[i]?.fitted ?? null,
        forecast: null,
        lower95: null,
        upper95: null,
      })) as ForecastPoint[]).concat(fit.points.slice(daily.length).map((p, i): ForecastPoint => ({
        ...p,
        period: `day+${i + 1}`,
      }))),
      accuracy: fit.accuracy,
    });
  }

  // Robust anomaly detection on cost variance and material consumption variance.
  const anomalies: AnomalySignal[] = [];
  const costVariances = facts.costs.filter((c) => c.estimatedTotalCost > 0);
  const costZ = robustZScores(costVariances.map((c) => c.variancePct ?? 0));
  costVariances.forEach((c, i) => {
    if (Math.abs(costZ[i]!) >= 3 && Math.abs(c.variancePct ?? 0) >= 10) {
      anomalies.push({
        id: `cost-${c.orderNumber}`,
        category: 'cost_variance',
        entitySet: 'ProdCalcTransBiEntities',
        recordKey: c.orderNumber,
        observedValue: c.variancePct ?? 0,
        baselineMean: 0,
        robustZScore: round(costZ[i]!, 2),
        severity: Math.abs(costZ[i]!) >= 5 ? 'critical' : 'warning',
        explanation: `Cost variance ${c.variancePct}% vs median 0%; robust z-score ${round(costZ[i]!, 2)}.`,
      });
    }
  });
  const consumption = facts.materialConsumption.filter((m) => m.variancePct !== null);
  const consZ = robustZScores(consumption.map((m) => m.variancePct!));
  consumption.forEach((m, i) => {
    if (consZ[i]! >= 3 && m.variancePct! > 10) {
      anomalies.push({
        id: `material-${m.orderNumber}-${m.itemNumber}`,
        category: 'material_consumption',
        entitySet: 'ProdJournalBomCDREntities',
        recordKey: `${m.orderNumber}/${m.itemNumber}`,
        observedValue: m.variancePct!,
        baselineMean: 0,
        robustZScore: round(consZ[i]!, 2),
        severity: consZ[i]! >= 5 ? 'critical' : 'warning',
        explanation: `Material consumption ${m.variancePct}% above planned BOM (excess cost ${m.excessCost}).`,
      });
    }
  });
  const scrapValues = facts.orders.map((o) => o.scrapRatePct);
  const scrapZ = robustZScores(scrapValues);
  facts.orders.forEach((o, i) => {
    if (scrapZ[i]! >= 3 && o.scrapRatePct > 1) {
      anomalies.push({
        id: `scrap-${o.orderNumber}`,
        category: 'scrap',
        entitySet: 'ProductionRouteTransactions',
        recordKey: o.orderNumber,
        observedValue: o.scrapRatePct,
        baselineMean: 0,
        robustZScore: round(scrapZ[i]!, 2),
        severity: scrapZ[i]! >= 5 ? 'critical' : 'warning',
        explanation: `Reported scrap rate ${o.scrapRatePct}% (${o.errorQty} error units).`,
      });
    }
  });
  anomalies.sort((a, b) => Math.abs(b.robustZScore) - Math.abs(a.robustZScore));

  // Transparent risk scoring for open production orders, calibrated on observed closed-order lateness.
  const closed = facts.orders.filter((o) => o.endedDate !== null);
  const observedLateRate = closed.length ? closed.filter((o) => o.late).length / closed.length : 0;
  const resourceLoad = new Map(facts.resources.map((r) => [r.resourceId, r.utilizationPct ?? 0]));
  const avgLead = facts.orders.reduce((s, o) => s + (o.plannedLeadDays ?? 0), 0) / Math.max(1, facts.orders.length);
  const delayPredictions: DelayPrediction[] = facts.orders
    .filter((o) => o.endedDate === null && o.remainingRafQty > 0)
    .map((o): DelayPrediction => {
      const drivers: string[] = [];
      let score = observedLateRate * 40;
      if (o.priority > 0) { score += 8; drivers.push(`ERP priority ${o.priority}`); }
      if (o.plannedLeadDays !== null && avgLead > 0 && o.plannedLeadDays < avgLead * 0.75) {
        score += 12;
        drivers.push(`Tight planned lead time (${o.plannedLeadDays}d vs avg ${round(avgLead, 1)}d)`);
      }
      const completion = o.completionPct;
      if (completion < 50) { score += 10; drivers.push(`Only ${completion}% reported as finished`); }
      const load = Math.max(...o.siteId ? [...resourceLoad.values()] : [0]);
      if (load > 85) { score += 10; drivers.push(`Resource utilization ${round(load, 1)}%`); }
      const riskScore = Math.round(Math.max(2, Math.min(98, score)));
      return {
        orderNumber: o.orderNumber,
        itemNumber: o.itemNumber,
        status: o.status,
        remainingQty: o.remainingRafQty,
        scheduledLeadDays: o.plannedLeadDays,
        priority: o.priority,
        riskScore,
        riskBand: riskScore >= 60 ? 'high' : riskScore >= 35 ? 'medium' : 'low',
        drivers,
      };
    }).sort((a, b) => b.riskScore - a.riskScore);

  return {
    generatedAt: new Date().toISOString(),
    forecasts,
    anomalies,
    delayPredictions,
    modelQuality: {
      closedOrdersCalibrationSample: closed.length,
      observedLateOrders: closed.filter((o) => o.late).length,
      observedLateRatePct: round(observedLateRate * 100, 1),
      methodologyNote: 'Forecasts select the lowest holdout RMSE among naive, moving average, SES and OLS trend with 95% residual-based intervals. Anomalies use median/MAD robust z-scores. Open-order delay scores are transparent additive heuristics anchored to observed ERP late rate, not a black-box probability.',
    },
    assumptions: [
      'Time series are built from actual ERP dated transactions; calendar gaps are treated as zero demand.',
      'Forecast model selection uses a 70/30 chronological train/holdout split per series.',
      'Historical production master data in this environment spans 2016-2021; seasonality cannot be reliably estimated without multi-year aligned peaks.',
    ],
  };
}
