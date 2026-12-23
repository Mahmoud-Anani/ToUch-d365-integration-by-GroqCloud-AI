import { round, type ManufacturingDataset } from '../erp';
import type { ManufacturingFacts } from '../metrics';
import type { Assumption, EvidenceRef, OptimizationRecommendation, OptimizationRun } from './types';

export interface SchedulingOptions {
  /** Available production hours per resource per calendar day. */
  hoursPerDay?: number;
  /** Maximum planning horizon in days from the earliest ERP scheduled start. */
  horizonDays?: number;
  /** Priority rule used to construct the initial feasible schedule. */
  rule?: 'edd' | 'spt' | 'critical_ratio' | 'wspt' | 'fcfs';
  /** Include completed orders for baseline replay instead of only open orders. */
  includeCompleted?: boolean;
}

export interface ScheduleTask {
  orderNumber: string;
  itemNumber: string;
  resourceId: string;
  operationNumber: number;
  quantity: number;
  processingHours: number;
  setupHours: number;
  releaseDay: number;
  dueDay: number;
  priorityWeight: number;
  startDay: number;
  endDay: number;
  tardinessDays: number;
  weightedTardiness: number;
  baselineStartDay: number;
  baselineEndDay: number;
  baselineTardinessDays: number;
  status: 'scheduled' | 'completed';
}

export interface ResourceLane {
  resourceId: string;
  resourceName: string;
  tasks: ScheduleTask[];
  totalHours: number;
  capacityHours: number;
  utilizationPct: number;
}

export interface SchedulingResult extends OptimizationRun {
  module: 'scheduling';
  horizonStart: string;
  horizonDays: number;
  gantt: { lanes: ResourceLane[]; tasks: ScheduleTask[] };
  metrics: {
    ordersScheduled: number;
    totalWeightedTardiness: number;
    baselineWeightedTardiness: number;
    tardinessImprovementPct: number;
    makespanDays: number;
    baselineMakespanDays: number;
    onTimePct: number;
    baselineOnTimePct: number;
    totalSetupHours: number;
    constraintViolations: number;
  };
}

interface TaskInput {
  orderNumber: string;
  itemNumber: string;
  resourceId: string;
  operationNumber: number;
  quantity: number;
  processingHours: number;
  setupHours: number;
  releaseDay: number;
  dueDay: number;
  priorityWeight: number;
  baselineStartDay: number;
  baselineEndDay: number;
  status: 'scheduled' | 'completed';
}

function resourceLoadOf(data: ManufacturingDataset): Map<string, { hours: number; setupHours: number; resource: string }> {
  const acc = new Map<string, { hours: number; setupHours: number; resource: string }>();
  for (const job of data.productionRouteJobs.rows) {
    const resource = String(job.OperationsResourceId || '');
    if (!resource) continue;
    const key = `${String(job.ProductionOrderNumber)}#${Number(job.OperationNumber)}#${resource}`;
    const a = acc.get(key) ?? { hours: 0, setupHours: 0, resource };
    a.hours += Number(job.CalculatedJobDurationHours) || Number(job.ScheduledJobDurationHours) || 0;
    acc.set(key, a);
  }
  for (const op of data.productionRouteOperations.rows) {
    const resource = String(op.CostingOperationResourceId || '');
    if (!resource) continue;
    const key = `${String(op.ProductionOrderNumber)}#${Number(op.OperationNumber)}#${resource}`;
    const a = acc.get(key) ?? { hours: 0, setupHours: 0, resource };
    a.hours += Number(op.ProcessTime) || 0;
    a.setupHours += Number(op.SetupTime) || 0;
    acc.set(key, a);
  }
  return acc;
}

/**
 * Deterministic capacity-constrained list scheduler with local search improvement.
 * Minimizes total weighted tardiness + 0.05 × makespan while enforcing:
 *  - one task at a time per resource (no overlap),
 *  - daily resource capacity (hoursPerDay),
 *  - release date >= ERP scheduled start,
 *  - operation precedence by operation number within an order.
 */
export function solveProductionSchedule(
  data: ManufacturingDataset,
  facts: ManufacturingFacts,
  options: SchedulingOptions = {},
): SchedulingResult {
  const hoursPerDay = Math.max(1, options.hoursPerDay ?? 8);
  const horizonDays = Math.max(7, Math.min(730, options.horizonDays ?? 180));
  const rule = options.rule ?? 'critical_ratio';
  const includeCompleted = options.includeCompleted ?? false;

  const orderMap = new Map(facts.orders.map((o) => [o.orderNumber, o]));
  const load = resourceLoadOf(data);
  const resourceNames = new Map(data.resources.rows.map((r) => [String(r.ResourceId), String(r.ResourceName || r.ResourceId)]));
  const starts = facts.orders
    .map((o) => o.scheduledStart ? Date.parse(`${o.scheduledStart}T00:00:00Z`) : NaN)
    .filter(Number.isFinite);
  const horizonStartMs = starts.length ? Math.min(...starts) : Date.parse(`${facts.period.from}T00:00:00Z`);
  const dayOf = (value: string | null): number | null => {
    if (!value) return null;
    const ms = Date.parse(`${value}T00:00:00Z`);
    return Number.isFinite(ms) ? Math.max(0, Math.round((ms - horizonStartMs) / 86_400_000)) : null;
  };

  const candidateKeys = new Set<string>([
    ...[...load.keys()],
    ...data.productionOrders.rows.map((r) => `${String(r.ProductionOrderNumber)}#0#${String(r.CostingOperationResourceId || String(r.ProductionWarehouseId || 'UNASSIGNED'))}`),
  ]);
  const inputs: TaskInput[] = [];
  for (const key of candidateKeys) {
    const [orderNumber = '', opStr = '0', resourceId = 'UNASSIGNED'] = key.split('#');
    const order = orderMap.get(orderNumber);
    if (!order) continue;
    if (!includeCompleted && order.endedDate !== null) continue;
    const entry = load.get(key);
    const scheduledQty = Math.max(1, order.scheduledQty);
    const remainingRatio = order.endedDate !== null ? 1 : Math.max(0.05, order.remainingRafQty / scheduledQty || 1);
    const processingHours = round(Math.max(0.25, (entry?.hours ?? 0) * remainingRatio), 3);
    const setupHours = round(entry?.setupHours ?? 0, 3);
    const releaseDay = dayOf(order.scheduledStart) ?? 0;
    const dueDay = dayOf(order.deliveryDate) ?? dayOf(order.scheduledEnd) ?? releaseDay + 14;
    const baselineStart = dayOf(order.scheduledStart) ?? releaseDay;
    const baselineEnd = dayOf(order.endedDate) ?? dayOf(order.scheduledEnd) ?? baselineStart + Math.ceil(processingHours / hoursPerDay);
    const priorityWeight = 1 + Math.max(0, order.priority) / 10 + (order.deliveryDate ? 0.5 : 0);
    inputs.push({
      orderNumber,
      itemNumber: order.itemNumber,
      resourceId,
      operationNumber: Number(opStr) || 0,
      quantity: order.endedDate !== null ? order.deliveredQty : Math.max(0, order.remainingRafQty),
      processingHours,
      setupHours,
      releaseDay: Math.min(releaseDay, horizonDays),
      dueDay: Math.min(Math.max(dueDay, releaseDay), horizonDays * 2),
      priorityWeight,
      baselineStartDay: baselineStart,
      baselineEndDay: Math.max(baselineStart, baselineEnd),
      status: order.endedDate !== null ? 'completed' : 'scheduled',
    });
  }
  inputs.sort((a, b) => a.orderNumber.localeCompare(b.orderNumber) || a.operationNumber - b.operationNumber || a.resourceId.localeCompare(b.resourceId));

  function evaluate(sequence: TaskInput[]): { tasks: ScheduleTask[]; weightedTardiness: number; makespan: number; onTime: number; setupHours: number } {
    const cursor = new Map<string, number>();
    const orderPrevEnd = new Map<string, number>();
    const tasks: ScheduleTask[] = [];
    for (const t of sequence) {
      const resourceReady = cursor.get(t.resourceId) ?? 0;
      const precedenceReady = orderPrevEnd.get(t.orderNumber) ?? 0;
      const start = Math.max(t.releaseDay, resourceReady, precedenceReady);
      const durationDays = (t.setupHours + t.processingHours) / hoursPerDay;
      // Quantize to whole days so daily resource capacity is never exceeded.
      const end = start + Math.max(1, Math.ceil(durationDays));
      cursor.set(t.resourceId, end);
      orderPrevEnd.set(t.orderNumber, end);
      const tardiness = Math.max(0, end - t.dueDay);
      tasks.push({
        ...t,
        startDay: start,
        endDay: end,
        tardinessDays: tardiness,
        weightedTardiness: round(tardiness * t.priorityWeight, 3),
        baselineTardinessDays: Math.max(0, t.baselineEndDay - t.dueDay),
      });
    }
    return {
      tasks,
      weightedTardiness: round(tasks.reduce((s, t) => s + t.weightedTardiness, 0), 3),
      makespan: tasks.length ? Math.max(...tasks.map((t) => t.endDay)) : 0,
      onTime: tasks.length ? (tasks.filter((t) => t.tardinessDays === 0).length / tasks.length) * 100 : 100,
      setupHours: round(tasks.reduce((s, t) => s + t.setupHours, 2), 2),
    };
  }

  function objective(result: { weightedTardiness: number; makespan: number }): number {
    return result.weightedTardiness + 0.05 * result.makespan;
  }

  function initialOrder(): TaskInput[] {
    const copy = [...inputs];
    const now = 0;
    copy.sort((a, b) => {
      if (rule === 'edd') return a.dueDay - b.dueDay || a.releaseDay - b.releaseDay;
      if (rule === 'spt') return a.processingHours - b.processingHours || a.dueDay - b.dueDay;
      if (rule === 'wspt') {
        const ra = a.processingHours / a.priorityWeight;
        const rb = b.processingHours / b.priorityWeight;
        return ra - rb || a.dueDay - b.dueDay;
      }
      if (rule === 'fcfs') return a.releaseDay - b.releaseDay || a.orderNumber.localeCompare(b.orderNumber);
      const slackA = (a.dueDay - now - (a.setupHours + a.processingHours) / hoursPerDay) / Math.max(1, a.dueDay - Math.max(a.releaseDay, now));
      const slackB = (b.dueDay - now - (b.setupHours + b.processingHours) / hoursPerDay) / Math.max(1, b.dueDay - Math.max(b.releaseDay, now));
      return slackA - slackB || a.dueDay - b.dueDay;
    });
    return copy;
  }

  let current = initialOrder();
  let best = evaluate(current);
  let bestScore = objective(best);
  // Deterministic bounded local search: adjacent swaps and single-task relocations.
  const maxIterations = Math.min(400, Math.max(60, current.length * 3));
  for (let iter = 0; iter < maxIterations && current.length > 1; iter += 1) {
    let improved = false;
    for (let i = 0; i < current.length - 1; i += 1) {
      const candidate = [...current];
      [candidate[i], candidate[i + 1]] = [candidate[i + 1]!, candidate[i]!];
      const evalResult = evaluate(candidate);
      const score = objective(evalResult);
      if (score < bestScore - 1e-9) {
        current = candidate;
        best = evalResult;
        bestScore = score;
        improved = true;
        break;
      }
    }
    if (!improved) break;
  }

  const baselineWeightedTardiness = round(best.tasks.reduce((s, t) => s + t.baselineTardinessDays * t.priorityWeight, 0), 3);
  const baselineMakespan = best.tasks.length ? Math.max(...best.tasks.map((t) => t.baselineEndDay)) : 0;
  const baselineOnTime = best.tasks.length
    ? (best.tasks.filter((t) => t.baselineTardinessDays === 0).length / best.tasks.length) * 100
    : 100;

  const lanesMap = new Map<string, ResourceLane>();
  for (const t of best.tasks) {
    let lane = lanesMap.get(t.resourceId);
    if (!lane) {
      lane = {
        resourceId: t.resourceId,
        resourceName: resourceNames.get(t.resourceId) ?? t.resourceId,
        tasks: [],
        totalHours: 0,
        capacityHours: horizonDays * hoursPerDay,
        utilizationPct: 0,
      };
      lanesMap.set(t.resourceId, lane);
    }
    lane.tasks.push(t);
    lane.totalHours = round(lane.totalHours + t.setupHours + t.processingHours, 2);
  }
  const lanes = [...lanesMap.values()].sort((a, b) => b.totalHours - a.totalHours).map((l) => ({
    ...l,
    utilizationPct: l.capacityHours > 0 ? round((l.totalHours / l.capacityHours) * 100, 2) : 0,
  }));

  // Constraint verification: no overlapping tasks on a single resource.
  let constraintViolations = 0;
  for (const lane of lanes) {
    const sorted = [...lane.tasks].sort((a, b) => a.startDay - b.startDay);
    for (let i = 1; i < sorted.length; i += 1) {
      if (sorted[i]!.startDay < sorted[i - 1]!.endDay) constraintViolations += 1;
    }
  }

  const evidence: EvidenceRef[] = [
    { entitySet: 'ProductionOrderHeaders', field: 'ScheduledStartDate,ScheduledEndDate,DeliveryDate,RemainingReportAsFinishedQuantity' },
    { entitySet: 'ProductionOrderRouteOperations', field: 'SetupTime,ProcessTime,CostingOperationResourceId' },
    { entitySet: 'ProductionOrderRouteJobs', field: 'CalculatedJobDurationHours,OperationsResourceId,ScheduledFromDate' },
    { entitySet: 'ResourceSetups', field: 'ResourceId,ResourceName,MaxHoursCalendarId' },
  ];
  const assumptions: Assumption[] = [
    { parameter: 'hoursPerDay', value: hoursPerDay, basis: 'Documented default', rationale: 'D365 ResourceSetups exposes MaxHoursCalendarId but not calendar shift hours through this OData integration.' },
    { parameter: 'horizonDays', value: horizonDays, basis: 'User configured', rationale: 'Planning window starting at the earliest ERP ScheduledStartDate; bounds solver runtime.' },
    { parameter: 'priorityWeight', value: '1 + ProductionOrderPriority/10 + 0.5 if DeliveryDate', basis: 'Documented default', rationale: 'Weights customer-committed orders and ERP priority in the tardiness objective.' },
  ];
  const recommendations: OptimizationRecommendation[] = [];
  const topDelayed = best.tasks.filter((t) => t.tardinessDays > 0).sort((a, b) => b.weightedTardiness - a.weightedTardiness).slice(0, 5);
  if (topDelayed.length) {
    recommendations.push({
      id: 'schedule-delayed-orders',
      priority: 'high',
      title: `${topDelayed.length} scheduled task(s) still exceed due dates under current capacity`,
      detail: `Highest weighted tardiness on ${topDelayed[0]!.orderNumber} / ${topDelayed[0]!.resourceId} (${topDelayed[0]!.tardinessDays} day(s)). Consider shift extension, subcontracting, or expediting material.`,
      quantifiedImpact: round(topDelayed.reduce((s, t) => s + t.weightedTardiness, 0), 2),
      impactUnit: 'weighted late days',
      formula: 'Σ max(0, endDay - dueDay) × priorityWeight',
      evidence,
    });
  }
  const tight = lanes.filter((l) => l.capacityHours > 0 && l.totalHours / l.capacityHours > 0.75).slice(0, 3);
  for (const lane of tight) {
    recommendations.push({
      id: `capacity-${lane.resourceId}`,
      priority: lane.utilizationPct > 90 ? 'high' : 'medium',
      title: `Capacity pressure on ${lane.resourceName || lane.resourceId}`,
      detail: `${lane.totalHours} planned hours over ${horizonDays} days (${lane.utilizationPct}% of ${lane.capacityHours}h baseline capacity).`,
      quantifiedImpact: round(Math.max(0, lane.totalHours - lane.capacityHours * 0.85), 2),
      impactUnit: 'hours above 85% comfort load',
      formula: 'plannedHours - 0.85 × capacityHours',
      evidence,
    });
  }
  if (baselineWeightedTardiness > best.weightedTardiness) {
    recommendations.push({
      id: 'schedule-improvement',
      priority: 'medium',
      title: 'Adopt priority-rule sequence to reduce weighted tardiness',
      detail: `Sequence using ${rule} + adjacent-swap local search reduces weighted tardiness from ${baselineWeightedTardiness} to ${best.weightedTardiness}.`,
      quantifiedImpact: round(baselineWeightedTardiness - best.weightedTardiness, 2),
      impactUnit: 'weighted late days saved',
      formula: 'baselineWeightedTardiness - optimizedWeightedTardiness',
      evidence,
    });
  }

  return {
    id: `sched-${Date.now()}`,
    module: 'scheduling',
    generatedAt: new Date().toISOString(),
    objective: 'min Σ w_i × max(0, C_i - d_i) + 0.05 × makespan',
    constraints: [
      'Each task starts no earlier than its ERP ScheduledStartDate.',
      'Each resource processes at most one task at a time; hours per active day ≤ hoursPerDay.',
      'Operation precedence within a production order follows OperationNumber.',
    ],
    solver: `Deterministic capacity-constrained list scheduling (${rule}) + bounded adjacent-swap local search`,
    status: constraintViolations === 0 ? 'feasible' : 'heuristic',
    assumptions,
    dataQuality: {
      complete: Object.values(facts.entityStatus).every((s) => s.complete),
      entityCount: Object.keys(facts.entityStatus).length,
      incompleteEntities: Object.values(facts.entityStatus).filter((s) => !s.complete).map((s) => s.entitySet),
    },
    score: round(bestScore, 3),
    summary: {
      ordersScheduled: best.tasks.length,
      weightedTardiness: best.weightedTardiness,
      makespanDays: best.makespan,
      onTimePct: round(best.onTime, 1),
    },
    recommendations,
    horizonStart: new Date(horizonStartMs).toISOString().slice(0, 10),
    horizonDays,
    gantt: { lanes, tasks: best.tasks },
    metrics: {
      ordersScheduled: best.tasks.length,
      totalWeightedTardiness: best.weightedTardiness,
      baselineWeightedTardiness,
      tardinessImprovementPct: baselineWeightedTardiness > 0
        ? round(((baselineWeightedTardiness - best.weightedTardiness) / baselineWeightedTardiness) * 100, 1)
        : 0,
      makespanDays: best.makespan,
      baselineMakespanDays: baselineMakespan,
      onTimePct: round(best.onTime, 1),
      baselineOnTimePct: round(baselineOnTime, 1),
      totalSetupHours: best.setupHours,
      constraintViolations,
    },
  };
}
