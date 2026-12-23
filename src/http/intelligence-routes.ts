import type { Express, NextFunction, Request, RequestHandler, Response } from 'express';
import { ValidationError } from '../errors';
import type { AppServices } from '../runtime';
import { requireAuth } from './auth';
import { requireRole } from './role-guard';
import type { InventoryOptions } from '../intelligence/or/inventory';
import type { ProcurementOptions } from '../intelligence/or/procurement';
import type { SchedulingOptions } from '../intelligence/or/scheduling';
import type { WorkforceOptions } from '../intelligence/or/workforce';
import type { ReportFilters, ReportCategory } from '../intelligence/reporting';

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

function asyncHandler(handler: AsyncHandler): RequestHandler {
  return (req, res, next) => { handler(req, res, next).catch(next); };
}

function pathParam(req: Request, name: string): string {
  const value = req.params[name];
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function numParam(raw: unknown, name: string, min: number, max: number): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new ValidationError(`Parameter "${name}" must be between ${min} and ${max}.`);
  }
  return value;
}

function strParam(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed ? trimmed.slice(0, 200) : undefined;
}

function queryOrBody(req: Request): Record<string, unknown> {
  const q = req.query && typeof req.query === 'object' ? req.query as Record<string, unknown> : {};
  const b = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body as Record<string, unknown> : {};
  return { ...q, ...b };
}

const OR_SECTIONS = new Set(['scheduling', 'inventory', 'procurement', 'workforce', 'financial', 'scenario', 'history', 'overview']);
const REPORT_CATEGORIES = new Set<ReportCategory>([
  'production_orders', 'material_consumption', 'inventory', 'suppliers',
  'resources', 'cost_variances', 'leakage', 'kpis',
]);

function parseOrParams(section: string, input: Record<string, unknown>): { opts: object; force: boolean } {
  const force = input.refresh === 'true' || input.refresh === true || input.refresh === '1';
  if (section === 'scheduling') {
    const rule = strParam(input.rule);
    if (rule && !['edd', 'spt', 'critical_ratio', 'wspt', 'fcfs'].includes(rule)) {
      throw new ValidationError('Invalid scheduling priority rule.');
    }
    const opts: SchedulingOptions = {
      ...(numParam(input.hoursPerDay, 'hoursPerDay', 1, 24) !== undefined ? { hoursPerDay: numParam(input.hoursPerDay, 'hoursPerDay', 1, 24) } : {}),
      ...(numParam(input.horizonDays, 'horizonDays', 1, 730) !== undefined ? { horizonDays: numParam(input.horizonDays, 'horizonDays', 1, 730) } : {}),
      ...(rule ? { rule: rule as SchedulingOptions['rule'] } : {}),
      ...(input.includeCompleted === true || input.includeCompleted === 'true' ? { includeCompleted: true } : {}),
    };
    return { opts, force };
  }
  if (section === 'inventory') {
    const opts: InventoryOptions = {};
    const serviceLevel = numParam(input.serviceLevel, 'serviceLevel', 0.8, 0.99);
    const orderingCost = numParam(input.orderingCost, 'orderingCost', 1, 1_000_000);
    const carryingRate = numParam(input.carryingRate, 'carryingRate', 0.01, 1);
    const minDemandSamples = numParam(input.minDemandSamples, 'minDemandSamples', 2, 365);
    if (serviceLevel !== undefined) opts.serviceLevel = serviceLevel;
    if (orderingCost !== undefined) opts.orderingCost = orderingCost;
    if (carryingRate !== undefined) opts.carryingRate = carryingRate;
    if (minDemandSamples !== undefined) opts.minDemandSamples = Math.trunc(minDemandSamples);
    return { opts, force };
  }
  if (section === 'procurement') {
    const opts: ProcurementOptions = {};
    const priceWeight = numParam(input.priceWeight, 'priceWeight', 0, 100);
    const deliveryWeight = numParam(input.deliveryWeight, 'deliveryWeight', 0, 100);
    const qualityWeight = numParam(input.qualityWeight, 'qualityWeight', 0, 100);
    const leadTimeWeight = numParam(input.leadTimeWeight, 'leadTimeWeight', 0, 100);
    const maxVendorShare = numParam(input.maxVendorShare, 'maxVendorShare', 0.1, 1);
    const itemNumber = strParam(input.itemNumber);
    if (priceWeight !== undefined) opts.priceWeight = priceWeight;
    if (deliveryWeight !== undefined) opts.deliveryWeight = deliveryWeight;
    if (qualityWeight !== undefined) opts.qualityWeight = qualityWeight;
    if (leadTimeWeight !== undefined) opts.leadTimeWeight = leadTimeWeight;
    if (maxVendorShare !== undefined) opts.maxVendorShare = maxVendorShare;
    if (itemNumber) opts.itemNumber = itemNumber;
    return { opts, force };
  }
  if (section === 'workforce') {
    const opts: WorkforceOptions = {};
    const hoursPerDay = numParam(input.hoursPerDay, 'hoursPerDay', 1, 24);
    const targetUtilizationPct = numParam(input.targetUtilizationPct, 'targetUtilizationPct', 10, 100);
    if (hoursPerDay !== undefined) opts.hoursPerDay = hoursPerDay;
    if (targetUtilizationPct !== undefined) opts.targetUtilizationPct = targetUtilizationPct;
    return { opts, force };
  }
  if (section === 'scenario') {
    const scenario = {} as Record<string, number>;
    for (const key of [
      'demandChangePct', 'leadTimeChangePct', 'scrapChangePct',
      'capacityChangePct', 'priceChangePct',
    ]) {
      const v = numParam(input[key], key, -90, 200);
      if (v !== undefined) scenario[key] = v;
    }
    const serviceLevel = numParam(input.serviceLevel, 'serviceLevel', 0.8, 0.99);
    const orderingCost = numParam(input.orderingCost, 'orderingCost', 1, 1_000_000);
    const carryingRate = numParam(input.carryingRate, 'carryingRate', 0.01, 1);
    if (serviceLevel !== undefined) scenario.serviceLevel = serviceLevel;
    if (orderingCost !== undefined) scenario.orderingCost = orderingCost;
    if (carryingRate !== undefined) scenario.carryingRate = carryingRate;
    return { opts: scenario, force };
  }
  return { opts: {}, force };
}

function parseReportFilters(input: Record<string, unknown>): ReportFilters {
  const categoryRaw = strParam(input.category);
  if (!categoryRaw || !REPORT_CATEGORIES.has(categoryRaw as ReportCategory)) {
    throw new ValidationError('A valid report category is required.');
  }
  const sortDir = input.sortDir === 'asc' || input.sortDir === 'desc' ? input.sortDir : undefined;
  const offset = numParam(input.offset, 'offset', 0, 1_000_000);
  const limit = numParam(input.limit, 'limit', 1, 1000);
  return {
    category: categoryRaw as ReportCategory,
    ...(strParam(input.from) ? { from: strParam(input.from) } : {}),
    ...(strParam(input.to) ? { to: strParam(input.to) } : {}),
    ...(strParam(input.search) ? { search: strParam(input.search) } : {}),
    ...(strParam(input.sortBy) ? { sortBy: strParam(input.sortBy) } : {}),
    ...(sortDir ? { sortDir } : {}),
    ...(offset !== undefined ? { offset: Math.trunc(offset) } : {}),
    ...(limit !== undefined ? { limit: Math.trunc(limit) } : {}),
    ...(strParam(input.compareFrom) ? { compareFrom: strParam(input.compareFrom) } : {}),
    ...(strParam(input.compareTo) ? { compareTo: strParam(input.compareTo) } : {}),
  };
}

/** Registers all enterprise intelligence endpoints under /api/intelligence. */
export function registerIntelligenceRoutes(app: Express, services: AppServices): void {
  const intel = services.intelligence;
  const forceOf = (req: Request) => req.query.refresh === 'true' || req.query.refresh === '1';

  app.get('/api/intelligence/sources', requireRole('viewer'), asyncHandler(async (req, res) => {
    res.json(await intel.sources(forceOf(req)));
  }));

  app.get('/api/intelligence/executive', requireRole('viewer'), asyncHandler(async (req, res) => {
    res.json(await intel.executive(forceOf(req)));
  }));

  app.get('/api/intelligence/manufacturing', requireRole('viewer'), asyncHandler(async (req, res) => {
    res.json(await intel.manufacturing(forceOf(req)));
  }));

  const handleOrGet = asyncHandler(async (req, res) => {
    const section = pathParam(req, 'section');
    if (!OR_SECTIONS.has(section)) throw new ValidationError('Unknown optimization section.');
    const input = queryOrBody(req);
    const { opts, force } = parseOrParams(section, input);
    const actor = requireAuth(req);
    const compareRaw = [strParam(input.compareLeft), strParam(input.compareRight)];
    const compare = compareRaw[0] && compareRaw[1] ? [compareRaw[0], compareRaw[1]] as [string, string] : undefined;
    res.json(await intel.orCenter(
      section as Parameters<typeof intel.orCenter>[0],
      {
        ...(section === 'scheduling' ? { scheduling: opts as SchedulingOptions } : {}),
        ...(section === 'inventory' ? { inventory: opts as InventoryOptions } : {}),
        ...(section === 'procurement' ? { procurement: opts as ProcurementOptions } : {}),
        ...(section === 'workforce' ? { workforce: opts as WorkforceOptions } : {}),
        ...(section === 'scenario' ? { scenario: opts as Partial<import('../intelligence/or/scenarios').ScenarioParameters> } : {}),
        ...(section === 'history' ? {
          ...(strParam(input.module) ? { historyModule: strParam(input.module) } : {}),
          ...(numParam(input.limit, 'limit', 1, 100) !== undefined ? { historyLimit: Math.trunc(numParam(input.limit, 'limit', 1, 100)!) } : {}),
          ...(compare ? { compare } : {}),
        } : {}),
      },
      { username: actor.username, role: actor.role },
      force,
    ));
  });
  app.get('/api/intelligence/or/overview', requireRole('viewer'), handleOrGet);
  app.get('/api/intelligence/or/history', requireRole('viewer'), handleOrGet);
  app.get('/api/intelligence/or/:section', requireRole('analyst'), handleOrGet);

  app.post('/api/intelligence/or/:section', requireRole('analyst'), asyncHandler(async (req, res) => {
    const section = pathParam(req, 'section');
    if (!OR_SECTIONS.has(section) || ['history', 'overview'].includes(section)) {
      throw new ValidationError('Unknown optimization section.');
    }
    const input = queryOrBody(req);
    const { opts, force } = parseOrParams(section, input);
    const actor = requireAuth(req);
    res.json(await intel.orCenter(
      section as Parameters<typeof intel.orCenter>[0],
      {
        ...(section === 'scheduling' ? { scheduling: opts as SchedulingOptions } : {}),
        ...(section === 'inventory' ? { inventory: opts as InventoryOptions } : {}),
        ...(section === 'procurement' ? { procurement: opts as ProcurementOptions } : {}),
        ...(section === 'workforce' ? { workforce: opts as WorkforceOptions } : {}),
        ...(section === 'scenario' ? { scenario: opts as Partial<import('../intelligence/or/scenarios').ScenarioParameters> } : {}),
      },
      { username: actor.username, role: actor.role },
      force,
    ));
  }));

  app.get('/api/intelligence/predictive', requireRole('viewer'), asyncHandler(async (req, res) => {
    res.json(await intel.predictive(forceOf(req)));
  }));

  app.get('/api/intelligence/leakage', requireRole('analyst'), asyncHandler(async (req, res) => {
    res.json(await intel.leakage(forceOf(req)));
  }));

  app.get('/api/intelligence/assistants', requireRole('viewer'), asyncHandler(async (_req, res) => {
    res.json({ assistants: await intel.assistants() });
  }));

  app.post('/api/intelligence/assistants/:role/ask', requireRole('viewer'), asyncHandler(async (req, res) => {
    const role = pathParam(req, 'role');
    const body = (req.body ?? {}) as { question?: unknown; locale?: unknown };
    if (typeof body.question !== 'string') throw new ValidationError('A question is required.');
    const locale = body.locale === 'ar' ? 'ar' : 'en';
    const actor = requireAuth(req);
    res.json(await intel.askAssistant(role, body.question, actor.role, locale, forceOf(req)));
  }));

  app.get('/api/intelligence/cross-department', requireRole('viewer'), asyncHandler(async (req, res) => {
    res.json(await intel.crossDepartment(forceOf(req)));
  }));

  app.get('/api/intelligence/reports', requireRole('viewer'), asyncHandler(async (req, res) => {
    res.json(await intel.report(parseReportFilters(req.query as Record<string, unknown>), forceOf(req)));
  }));

  app.get('/api/intelligence/reports/export', requireRole('analyst'), asyncHandler(async (req, res) => {
    const format = req.query.format === 'pdf' ? 'pdf' : req.query.format === 'xlsx' ? 'xlsx' : null;
    if (!format) throw new ValidationError('format must be "xlsx" or "pdf".');
    const exported = await intel.exportReport(parseReportFilters(req.query as Record<string, unknown>), format, forceOf(req));
    res.setHeader('Content-Type', exported.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(exported.buffer);
  }));
}
