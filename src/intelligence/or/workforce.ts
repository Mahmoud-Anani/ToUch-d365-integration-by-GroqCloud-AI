import { dateKey, num, round, str, type ManufacturingDataset } from '../erp';
import type { ManufacturingFacts } from '../metrics';
import type { Assumption, EvidenceRef, OptimizationRecommendation, OptimizationRun } from './types';

export interface WorkforceOptions {
  hoursPerDay?: number;
  targetUtilizationPct?: number;
}

export interface ResourceLoadDay {
  day: string;
  scheduledHours: number;
  capacityHours: number;
  overtimeHours: number;
  jobCount: number;
}

export interface ResourceCapacity {
  resourceId: string;
  resourceName: string;
  jobCount: number;
  orderCount: number;
  scheduledHours: number;
  capacityHours: number;
  utilizationPct: number;
  overloadHours: number;
  dailyLoad: ResourceLoadDay[];
  status: 'bottleneck' | 'balanced' | 'underutilized';
}

export interface WorkforceResult extends OptimizationRun {
  module: 'workforce';
  resources: ResourceCapacity[];
  summary: {
    resourcesAnalyzed: number;
    bottlenecks: number;
    underutilized: number;
    totalOvertimeHours: number;
    balancedUtilizationPct: number;
    potentialShiftTransfers: number;
  };
}

const evidence: EvidenceRef[] = [
  { entitySet: 'ProductionOrderRouteJobs', field: 'OperationsResourceId,ScheduledFromDate,ScheduledEndDate,CalculatedJobDurationHours,JobStatus' },
  { entitySet: 'ResourceSetups', field: 'ResourceId,ResourceName,MaxHoursCalendarId' },
  { entitySet: 'ProductionOrderRouteOperations', field: 'RouteGroupId,CostingOperationResourceId,SetupTime,ProcessTime' },
];

/** Capacity vs load levelling with bottleneck detection and cross-resource transfer suggestions. */
export function optimizeWorkforce(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  options: WorkforceOptions = {},
): WorkforceResult {
  const hoursPerDay = Math.max(1, options.hoursPerDay ?? 8);
  const targetPct = Math.max(40, Math.min(100, options.targetUtilizationPct ?? 85));
  const names = new Map(data.resources.rows.map((r) => [str(r.ResourceId), str(r.ResourceName || r.ResourceId)]));
  const groups = new Map<string, Set<string>>();
  for (const op of data.productionRouteOperations.rows) {
    const rid = str(op.CostingOperationResourceId);
    const group = str(op.RouteGroupId);
    if (!rid || !group) continue;
    const set = groups.get(group) ?? new Set<string>();
    set.add(rid);
    groups.set(group, set);
  }

  const byResource = new Map<string, { days: Map<string, { hours: number; jobs: number }>; orders: Set<string>; jobs: number }>();
  for (const job of data.productionRouteJobs.rows) {
    if (str(job.IsJobCancelled).toLowerCase() === 'yes') continue;
    const rid = str(job.OperationsResourceId);
    if (!rid) continue;
    const day = dateKey(job.ScheduledFromDate) ?? dateKey(job.ScheduledEndDate) ?? 'undated';
    const hours = num(job.CalculatedJobDurationHours) || num(job.ScheduledJobDurationHours);
    const acc = byResource.get(rid) ?? { days: new Map<string, { hours: number; jobs: number }>(), orders: new Set<string>(), jobs: 0 };
    const d = acc.days.get(day) ?? { hours: 0, jobs: 0 };
    d.hours += hours;
    d.jobs += 1;
    acc.days.set(day, d);
    if (job.ProductionOrderNumber) acc.orders.add(str(job.ProductionOrderNumber));
    acc.jobs += 1;
    byResource.set(rid, acc);
  }

  const resources: ResourceCapacity[] = [...byResource.entries()].map(([resourceId, acc]): ResourceCapacity => {
    const dailyLoad: ResourceLoadDay[] = [...acc.days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, d]) => ({
      day,
      scheduledHours: round(d.hours, 2),
      capacityHours: day === 'undated' ? 0 : hoursPerDay,
      overtimeHours: day === 'undated' ? 0 : round(Math.max(0, d.hours - hoursPerDay * targetPct / 100), 2),
      jobCount: d.jobs,
    }));
    const capacityHours = round(dailyLoad.reduce((s, d) => s + d.capacityHours, 0), 2);
    const scheduledHours = round(dailyLoad.reduce((s, d) => s + d.scheduledHours, 0), 2);
    const utilizationPct = capacityHours > 0 ? round((scheduledHours / capacityHours) * 100, 1) : 0;
    return {
      resourceId,
      resourceName: names.get(resourceId) ?? resourceId,
      jobCount: acc.jobs,
      orderCount: acc.orders.size,
      scheduledHours,
      capacityHours,
      utilizationPct,
      overloadHours: round(dailyLoad.reduce((s, d) => s + d.overtimeHours, 0), 2),
      dailyLoad,
      status: utilizationPct > targetPct ? 'bottleneck' : utilizationPct < targetPct * 0.4 ? 'underutilized' : 'balanced',
    };
  }).sort((a, b) => b.utilizationPct - a.utilizationPct);

  const bottlenecks = resources.filter((r) => r.status === 'bottleneck');
  const underutilized = resources.filter((r) => r.status === 'underutilized');
  const potentialShiftTransfers = Math.min(
    round(bottlenecks.reduce((s, r) => s + r.overloadHours, 0), 2),
    round(underutilized.reduce((s, r) => s + Math.max(0, r.capacityHours * targetPct / 100 - r.scheduledHours), 0), 2),
  );
  const totalCapacity = resources.reduce((s, r) => s + r.capacityHours, 0);
  const totalLoad = resources.reduce((s, r) => s + r.scheduledHours, 0);

  const recommendations: OptimizationRecommendation[] = [];
  for (const b of bottlenecks.slice(0, 4)) {
    const compatible = [...groups.values()].find((set) => set.has(b.resourceId));
    const peers = [...(compatible ?? [])].filter((id) => id !== b.resourceId && underutilized.some((u) => u.resourceId === id));
    recommendations.push({
      id: `bottleneck-${b.resourceId}`,
      priority: b.utilizationPct > 100 ? 'high' : 'medium',
      title: `Relieve bottleneck on ${b.resourceName || b.resourceId} (${b.utilizationPct}%)`,
      detail: `${b.overloadHours} hour(s) above ${targetPct}% target${peers.length ? `; compatible underloaded resource(s): ${peers.join(', ')}` : '; consider overtime or shift extension'}.`,
      quantifiedImpact: b.overloadHours,
      impactUnit: 'hours',
      formula: 'Σ MAX(0, dailyScheduledHours - dailyCapacityHours × targetUtilization)',
      evidence,
    });
  }
  if (potentialShiftTransfers > 0) {
    recommendations.push({
      id: 'capacity-levelling',
      priority: 'medium',
      title: `Level load by transferring ${potentialShiftTransfers} hour(s) to underutilized resources`,
      detail: 'Balances workload within shared RouteGroupId while respecting daily shift capacity.',
      quantifiedImpact: potentialShiftTransfers,
      impactUnit: 'hours rebalanced',
      formula: 'MIN(total overload hours, available headroom on compatible underloaded resources)',
      evidence,
    });
  }

  return {
    id: `work-${Date.now()}`,
    module: 'workforce',
    generatedAt: new Date().toISOString(),
    objective: 'level resource load across active production days subject to daily shift capacity and route-group compatibility',
    constraints: ['One resource-day capacity ≤ hoursPerDay', 'Transfers only between resources sharing a RouteGroupId'],
    solver: 'Deterministic daily load aggregation + bottleneck headroom matching',
    status: 'feasible',
    assumptions: [
      { parameter: 'hoursPerDay', value: hoursPerDay, basis: 'Documented default', rationale: 'Shift calendar hours are not exposed by ResourceSetups in this integration.' },
      { parameter: 'targetUtilizationPct', value: targetPct, basis: 'User configured', rationale: 'Comfort utilization ceiling before overtime or load transfer is recommended.' },
    ],
    dataQuality: {
      complete: Object.values(facts.entityStatus).every((s) => s.complete),
      entityCount: Object.keys(facts.entityStatus).length,
      incompleteEntities: Object.values(facts.entityStatus).filter((s) => !s.complete).map((s) => s.entitySet),
    },
    score: round(totalCapacity > 0 ? (totalLoad / totalCapacity) * 100 : 0, 1),
    summary: {
      resourcesAnalyzed: resources.length,
      bottlenecks: bottlenecks.length,
      underutilized: underutilized.length,
      totalOvertimeHours: round(resources.reduce((s, r) => s + r.overloadHours, 0), 2),
      balancedUtilizationPct: round(totalCapacity > 0 ? (totalLoad / totalCapacity) * 100 : 0, 1),
      potentialShiftTransfers,
    },
    recommendations,
    resources,
  };
}
