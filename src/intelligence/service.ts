import type { AppConfig } from '../config';
import type { UserRole } from '../auth/users';
import type { ErpReadClient } from '../d365/client';
import type { Logger } from '../logger';
import { activeDataSourceMode } from '../data-source/router';
import type { MetadataService } from '../metadata/service';
import type { QueryBuilder } from '../query/builder';
import { ValidationError } from '../errors';
import {
  ErpDatasetService,
  MANUFACTURING_READ_SPECS,
  datasetFreshness,
  type Dataset,
  type ManufacturingDataset,
} from './erp';
import {
  buildExecutiveKpis,
  buildIntelligenceFeed,
  computeManufacturingFacts,
  type KpiDefinition,
  type ManufacturingFacts,
} from './metrics';
import { optimizeInventory, type InventoryOptions, type InventoryResult } from './or/inventory';
import { solveProductionSchedule, type SchedulingOptions, type SchedulingResult } from './or/scheduling';
import { optimizeProcurement, type ProcurementOptions, type ProcurementResult } from './or/procurement';
import { optimizeWorkforce, type WorkforceOptions, type WorkforceResult } from './or/workforce';
import { optimizeFinancial, type FinancialResult } from './or/financial';
import { simulateScenario, type ScenarioParameters, type ScenarioResult } from './or/scenarios';
import { OptimizationHistory, type HistoryEntry } from './or/history';
import { buildPredictiveIntelligence, type PredictiveResult } from './predictive';
import { detectManufacturingLeakage, type LeakageDetectionResult } from './leakage';
import { ASSISTANTS, answerAsAssistant, findAssistant, type AssistantAnswer } from './assistants';
import { buildCrossDepartmentIntelligence, type CrossDepartmentResult } from './crossDepartment';
import {
  buildEnterpriseReport,
  exportReportExcel,
  exportReportPdf,
  type ReportFilters,
  type ReportResult,
} from './reporting';

export interface IntelligenceOptions {
  client: ErpReadClient;
  metadata: MetadataService;
  queryBuilder: QueryBuilder;
  config: AppConfig;
  logger: Logger;
  cacheTtlMs?: number;
  historyFilePath?: string;
}

interface Foundation {
  dataset: ManufacturingDataset;
  facts: ManufacturingFacts;
  kpis: KpiDefinition[];
  feed: ReturnType<typeof buildIntelligenceFeed>;
  freshness: ReturnType<typeof datasetFreshness>;
  inventory: InventoryResult;
  schedule: SchedulingResult;
  procurement: ProcurementResult;
  workforce: WorkforceResult;
  financial: FinancialResult;
  predictive: PredictiveResult;
  leakage: LeakageDetectionResult;
  crossDepartment: CrossDepartmentResult;
  generatedAt: string;
}

/**
 * Orchestrates the complete manufacturing intelligence stack on top of
 * metadata-validated, cached ERP reads. Every result carries formulas,
 * assumptions, freshness and entity-level provenance.
 */
export class IntelligenceService {
  readonly erp: ErpDatasetService;
  readonly history: OptimizationHistory;
  private readonly foundationCache = new Map<string, Foundation>();
  private readonly cacheTtlMs: number;

  constructor(private readonly options: IntelligenceOptions) {
    this.cacheTtlMs = options.cacheTtlMs ?? 5 * 60 * 1000;
    this.erp = new ErpDatasetService({
      client: options.client,
      metadata: options.metadata,
      queryBuilder: options.queryBuilder,
      config: options.config,
      logger: options.logger,
      cacheTtlMs: this.cacheTtlMs,
    });
    this.history = new OptimizationHistory({
      filePath: options.historyFilePath ?? 'data/intelligence-history.json',
      logger: options.logger,
    });
  }

  invalidate(): void {
    this.erp.invalidate();
    this.foundationCache.clear();
  }

  private async getFoundation(force = false): Promise<Foundation> {
    const mode = activeDataSourceMode() ?? 'live';
    const cached = this.foundationCache.get(mode);
    if (!force && cached && Date.now() - Date.parse(cached.generatedAt) < this.cacheTtlMs) {
      return cached;
    }
    const dataset = await this.erp.readMany(
      MANUFACTURING_READ_SPECS.map((s) => ({ ...s })),
      { force },
    ) as ManufacturingDataset;
    const facts = computeManufacturingFacts(dataset);
    const kpis = buildExecutiveKpis(facts, dataset);
    const feed = buildIntelligenceFeed(facts, kpis);
    const freshness = datasetFreshness(Object.values(dataset) as Dataset[]);
    const inventory = optimizeInventory(dataset, facts);
    const schedule = solveProductionSchedule(dataset, facts);
    const procurement = optimizeProcurement(dataset, facts, inventory);
    const workforce = optimizeWorkforce(dataset, facts);
    const financial = optimizeFinancial(dataset, facts, inventory);
    const predictive = buildPredictiveIntelligence(dataset, facts, inventory);
    const leakage = detectManufacturingLeakage(dataset, facts, inventory, financial.productMargins);
    const crossDepartment = buildCrossDepartmentIntelligence(facts, inventory, procurement, workforce, financial, leakage);
    const foundation: Foundation = {
      dataset, facts, kpis, feed, freshness,
      inventory, schedule, procurement, workforce, financial, predictive, leakage, crossDepartment,
      generatedAt: new Date().toISOString(),
    };
    this.foundationCache.set(mode, foundation);
    return foundation;
  }

  async executive(force = false) {
    const f = await this.getFoundation(force);
    return {
      generatedAt: f.generatedAt,
      period: f.facts.period,
      freshness: f.freshness,
      kpis: f.kpis,
      intelligenceFeed: f.feed,
      monthlyTrends: f.facts.monthlyTrends,
      topLeakage: f.leakage.findings.slice(0, 6),
      topRecommendations: [
        ...f.schedule.recommendations,
        ...f.inventory.recommendations,
        ...f.financial.recommendations,
      ].sort((a, b) => (a.priority === 'high' ? -1 : 0) - (b.priority === 'high' ? -1 : 0)).slice(0, 10),
      assumptions: f.facts.assumptions,
    };
  }

  async manufacturing(force = false) {
    const f = await this.getFoundation(force);
    return {
      generatedAt: f.generatedAt,
      period: f.facts.period,
      freshness: f.freshness,
      orders: f.facts.orders,
      materialConsumption: f.facts.materialConsumption,
      inventory: f.facts.inventory,
      suppliers: f.facts.suppliers,
      resources: f.facts.resources,
      costs: f.facts.costs,
      monthlyTrends: f.facts.monthlyTrends,
      assumptions: f.facts.assumptions,
      entityStatus: f.facts.entityStatus,
    };
  }

  async orCenter(
    section: 'scheduling' | 'inventory' | 'procurement' | 'workforce' | 'financial' | 'scenario' | 'history' | 'overview',
    params: {
      scheduling?: SchedulingOptions;
      inventory?: InventoryOptions;
      procurement?: ProcurementOptions;
      workforce?: WorkforceOptions;
      scenario?: Partial<ScenarioParameters>;
      historyModule?: string;
      historyLimit?: number;
      compare?: [string, string];
    } = {},
    actor?: { username: string; role: string },
    force = false,
  ) {
    const f = await this.getFoundation(force);
    const record = (run: Parameters<OptimizationHistory['record']>[0], parameters?: Record<string, unknown>) => {
      if (!actor) return null;
      return this.history.record(run, actor, parameters);
    };
    if (section === 'overview') {
      return {
        generatedAt: f.generatedAt,
        modules: ['scheduling', 'inventory', 'procurement', 'workforce', 'financial', 'scenario', 'history'],
        summary: {
          scheduling: f.schedule.summary,
          inventory: f.inventory.summary,
          procurement: f.procurement.summary,
          workforce: f.workforce.summary,
          financial: f.financial.summary,
        },
        totalRecommendations: f.schedule.recommendations.length + f.inventory.recommendations.length + f.procurement.recommendations.length + f.workforce.recommendations.length + f.financial.recommendations.length,
        freshness: f.freshness,
      };
    }
    if (section === 'history') {
      if (params.compare) return this.history.compare(params.compare[0], params.compare[1]);
      return { entries: this.history.list({ module: params.historyModule, limit: params.historyLimit }) };
    }
    if (section === 'scheduling') {
      const opts = params.scheduling;
      const result = opts && Object.keys(opts).length
        ? solveProductionSchedule(f.dataset, f.facts, opts)
        : f.schedule;
      const entry = record(result, opts as Record<string, unknown> | undefined);
      return { ...result, historyEntryId: entry?.id ?? null };
    }
    if (section === 'inventory') {
      const opts = params.inventory;
      const result = opts && Object.keys(opts).length
        ? optimizeInventory(f.dataset, f.facts, opts)
        : f.inventory;
      const entry = record(result, opts as Record<string, unknown> | undefined);
      return { ...result, historyEntryId: entry?.id ?? null };
    }
    if (section === 'procurement') {
      const opts = params.procurement;
      const result = opts && Object.keys(opts).length
        ? optimizeProcurement(f.dataset, f.facts, f.inventory, opts)
        : f.procurement;
      const entry = record(result, opts as Record<string, unknown> | undefined);
      return { ...result, historyEntryId: entry?.id ?? null };
    }
    if (section === 'workforce') {
      const opts = params.workforce;
      const result = opts && Object.keys(opts).length
        ? optimizeWorkforce(f.dataset, f.facts, opts)
        : f.workforce;
      const entry = record(result, opts as Record<string, unknown> | undefined);
      return { ...result, historyEntryId: entry?.id ?? null };
    }
    if (section === 'financial') {
      const entry = record(f.financial);
      return { ...f.financial, historyEntryId: entry?.id ?? null };
    }
    if (section === 'scenario') {
      const result = simulateScenario(f.dataset, f.facts, f.inventory, f.schedule, params.scenario ?? {});
      const entry = record(result, params.scenario as Record<string, unknown> | undefined);
      return { ...result, historyEntryId: entry?.id ?? null };
    }
    throw new ValidationError('Unknown optimization section.');
  }

  async predictive(force = false) {
    const f = await this.getFoundation(force);
    return f.predictive;
  }

  async leakage(force = false) {
    const f = await this.getFoundation(force);
    return f.leakage;
  }

  async crossDepartment(force = false) {
    const f = await this.getFoundation(force);
    return f.crossDepartment;
  }

  async assistants(force = false) {
    await this.getFoundation(force);
    return ASSISTANTS.map(({ minRole, ...rest }) => rest);
  }

  async askAssistant(
    role: string,
    question: string,
    userRole: UserRole,
    locale: 'en' | 'ar' = 'en',
    force = false,
  ): Promise<AssistantAnswer> {
    if (!findAssistant(role)) throw new ValidationError('Unknown departmental assistant role.');
    if (typeof question !== 'string' || question.trim().length < 2 || question.length > 1000) {
      throw new ValidationError('A question between 2 and 1000 characters is required.');
    }
    const f = await this.getFoundation(force);
    return answerAsAssistant(role as AssistantAnswer['role'], question.trim(), userRole, {
      facts: f.facts, kpis: f.kpis, schedule: f.schedule, inventory: f.inventory,
      procurement: f.procurement, workforce: f.workforce, financial: f.financial,
      predictive: f.predictive, leakage: f.leakage,
    }, locale);
  }

  async report(filters: ReportFilters, force = false): Promise<ReportResult> {
    const f = await this.getFoundation(force);
    return buildEnterpriseReport(filters, {
      facts: f.facts, inventory: f.inventory, procurement: f.procurement,
      financial: f.financial, leakage: f.leakage, kpis: f.kpis,
    });
  }

  async exportReport(filters: ReportFilters, format: 'xlsx' | 'pdf', force = false): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
    const report = await this.report({ ...filters, limit: 1000 }, force);
    const safe = report.category.replace(/[^a-z0-9_-]/gi, '-');
    const date = new Date().toISOString().slice(0, 10);
    if (format === 'pdf') {
      return {
        buffer: exportReportPdf(report, `Touch El-Zanouki - ${safe}`),
        filename: `intelligence-${safe}-${date}.pdf`,
        contentType: 'application/pdf',
      };
    }
    return {
      buffer: await exportReportExcel(report, `Touch El-Zanouki - ${safe}`),
      filename: `intelligence-${safe}-${date}.xlsx`,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  async sources(force = false) {
    const f = await this.getFoundation(force);
    return {
      generatedAt: f.generatedAt,
      freshness: f.freshness,
      assumptions: f.facts.assumptions,
      entityStatus: f.facts.entityStatus,
    };
  }
}
