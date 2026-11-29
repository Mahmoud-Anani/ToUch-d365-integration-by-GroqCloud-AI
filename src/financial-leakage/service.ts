import { createHash } from 'node:crypto';
import type { AppConfig } from '../config';
import type { D365Client } from '../d365/client';
import { ValidationError } from '../errors';
import type { Logger } from '../logger';
import type { MetadataService } from '../metadata/service';
import type { EntityMetadata, EntityProperty } from '../metadata/types';
import type { QueryBuilder, ValidatedQuery } from '../query/builder';
import {
  costVariance,
  costVariancePct,
  grossMarginPct,
  grossProfit,
  inventoryExposure,
  isHighRisk,
  money,
  normalizeCurrency,
  percentChange,
  round,
  sumAmounts,
  toFiniteNumber,
} from './calculations';
import {
  clampThresholds,
  inventoryExposureSeverity,
  lowMarginSeverity,
  marginDropSeverity,
  productionVarianceSeverity,
  purchaseIncreaseSeverity,
} from './rules';
import type {
  FinancialLeakageDashboard,
  FinancialLeakageFilters,
  FinancialLeakageThresholds,
  LeakageIssue,
  LeakageSectionResult,
  MetricState,
  SourceRecordRef,
} from './types';

export interface FinancialLeakageServiceOptions {
  client: D365Client;
  metadata: MetadataService;
  queryBuilder: QueryBuilder;
  config: AppConfig;
  logger: Logger;
  thresholds?: Partial<FinancialLeakageThresholds>;
}

interface EntityRead {
  entity: EntityMetadata;
  rows: Record<string, unknown>[];
  complete: boolean;
  scanned: number;
  totalMatches?: number;
}

interface DateRange {
  from: string;
  to: string;
}

const DEFAULT_LOOKBACK_DAYS = 90;
const MAX_SECTION_ROWS = 200;

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function startOfDayUtc(dateStr: string): string {
  return `${dateStr}T00:00:00Z`;
}

function endOfDayUtc(dateStr: string): string {
  return `${dateStr}T23:59:59Z`;
}

function parseDateOnly(input: unknown, name: string): string | undefined {
  if (input === undefined || input === null || input === '') return undefined;
  if (typeof input !== 'string') throw new ValidationError(`${name} must be a date string (YYYY-MM-DD).`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) throw new ValidationError(`${name} must use YYYY-MM-DD format.`);
  const d = new Date(`${input}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new ValidationError(`${name} is not a valid date.`);
  return input;
}

function defaultRanges(now = new Date()): { current: DateRange; previous: DateRange } {
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - (DEFAULT_LOOKBACK_DAYS - 1));
  const prevTo = new Date(from);
  prevTo.setUTCDate(prevTo.getUTCDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setUTCDate(prevFrom.getUTCDate() - (DEFAULT_LOOKBACK_DAYS - 1));
  return { current: { from: isoDate(from), to: isoDate(to) }, previous: { from: isoDate(prevFrom), to: isoDate(prevTo) } };
}

function resolveFilters(filters: FinancialLeakageFilters | undefined): { current: DateRange; previous: DateRange; company?: string } {
  const defs = defaultRanges();
  const dateFrom = parseDateOnly(filters?.dateFrom, 'dateFrom');
  const dateTo = parseDateOnly(filters?.dateTo, 'dateTo');
  const compareDateFrom = parseDateOnly(filters?.compareDateFrom, 'compareDateFrom');
  const compareDateTo = parseDateOnly(filters?.compareDateTo, 'compareDateTo');

  const current = { from: dateFrom ?? defs.current.from, to: dateTo ?? defs.current.to };
  if (current.from > current.to) throw new ValidationError('dateFrom must be before or equal to dateTo.');
  const prev = { from: compareDateFrom ?? defs.previous.from, to: compareDateTo ?? defs.previous.to };
  if (compareDateFrom || compareDateTo) {
    if (!compareDateFrom || !compareDateTo) throw new ValidationError('compareDateFrom and compareDateTo must be provided together.');
  }
  if (prev.from > prev.to) throw new ValidationError('compareDateFrom must be before or equal to compareDateTo.');

  const company = typeof filters?.company === 'string' && filters.company.trim() ? filters.company.trim() : undefined;
  if (company && !/^[A-Za-z0-9_-]{1,32}$/.test(company)) {
    throw new ValidationError('company must be a valid legal entity identifier.');
  }
  return { current, previous: prev, ...(company ? { company } : {}) };
}

function pickProp(entity: EntityMetadata, candidates: string[]): EntityProperty | undefined {
  const lower = new Map(entity.properties.map((p) => [p.name.toLowerCase(), p]));
  for (const c of candidates) {
    const p = lower.get(c.toLowerCase());
    if (p) return p;
  }
  return undefined;
}

function hasField(entity: EntityMetadata, name: string): boolean {
  return entity.properties.some((p) => p.name.toLowerCase() === name.toLowerCase());
}

function toSourceKey(entity: EntityMetadata, row: Record<string, unknown>): Record<string, unknown> {
  const key: Record<string, unknown> = {};
  for (const k of entity.keys) key[k] = row[k] ?? null;
  return key;
}

function issueId(category: string, affectedId: string, extra: string): string {
  return createHash('sha1').update(`${category}|${affectedId}|${extra}`).digest('hex').slice(0, 16);
}

function unavailableSection(id: LeakageSectionResult['id'], title: string, limitations: string[], dataSources: LeakageSectionResult['dataSources'] = []): LeakageSectionResult {
  return {
    id,
    title,
    status: 'unavailable',
    available: false,
    summary: { issueCount: 0, totalExposure: money(null, null, 'unavailable', 'No data available.'), highRiskCount: 0 },
    issues: [],
    details: [],
    dataSources,
    limitations,
  };
}

function sectionFromIssues(id: LeakageSectionResult['id'], title: string, issues: LeakageIssue[], details: Record<string, unknown>[], dataSources: LeakageSectionResult['dataSources'], limitations: string[], partial: boolean): LeakageSectionResult {
  const totalExposure = sumAmounts(issues.map((i) => i.financialImpact));
  const status = issues.length === 0 && limitations.length > 0 ? (partial ? 'partial' : 'ok') : (partial ? 'partial' : 'ok');
  return {
    id,
    title,
    status: partial ? 'partial' : (limitations.length > 0 && issues.length === 0 ? 'partial' : 'ok'),
    available: true,
    summary: {
      issueCount: issues.length,
      totalExposure,
      highRiskCount: issues.filter((i) => isHighRisk(i.severity)).length,
    },
    issues,
    details,
    dataSources,
    limitations,
  };
}

export class FinancialLeakageService {
  private readonly thresholds: FinancialLeakageThresholds;

  constructor(private readonly options: FinancialLeakageServiceOptions) {
    this.thresholds = clampThresholds(options.thresholds);
  }

  async dashboard(filters: FinancialLeakageFilters = {}, opts: { signal?: AbortSignal } = {}): Promise<FinancialLeakageDashboard> {
    const resolved = resolveFilters(filters);
    const company = resolved.company ?? this.options.config.d365.dataArea;
    const detectedAt = new Date().toISOString();

    const [marginDeterioration, purchaseCostIncreases, highRevenueLowProfitCustomers, productionCostVariance, inefficientInventory] = await Promise.all([
      this.detectMarginDeterioration(resolved.current, resolved.previous, company, detectedAt, opts.signal),
      this.detectPurchaseCostIncreases(resolved.current, resolved.previous, company, detectedAt, opts.signal),
      this.detectHighRevenueLowProfitCustomers(resolved.current, company, detectedAt, opts.signal),
      this.detectProductionCostVariance(resolved.current, company, detectedAt, opts.signal),
      this.detectInefficientInventory(resolved.current, company, detectedAt, opts.signal),
    ]);

    const sections = {
      marginDeterioration,
      purchaseCostIncreases,
      highRevenueLowProfitCustomers,
      productionCostVariance,
      inefficientInventory,
    };
    const issues = Object.values(sections).flatMap((s) => s.issues);
    const totalIdentifiedExposure = sumAmounts(issues.map((i) => i.financialImpact));
    const limitations = Object.values(sections).flatMap((s) => s.limitations);
    const kpis = {
      totalIdentifiedExposure,
      issueCount: issues.length,
      highRiskIssueCount: issues.filter((i) => isHighRisk(i.severity)).length,
      decliningMarginProducts: marginDeterioration.issues.length,
      unusualPurchaseCostIncreases: purchaseCostIncreases.issues.length,
      lowProfitCustomers: highRevenueLowProfitCustomers.issues.length,
      productionCostOverruns: productionCostVariance.issues.length,
      inefficientInventoryItems: inefficientInventory.issues.length,
    };

    return {
      generatedAt: detectedAt,
      readOnly: true,
      deterministic: true,
      aiAvailableForExplanation: false,
      filters: { dateFrom: resolved.current.from, dateTo: resolved.current.to, compareDateFrom: resolved.previous.from, compareDateTo: resolved.previous.to, ...(company ? { company } : {}) },
      kpis,
      sections,
      issues,
      limitations,
      sourceTrace: issues.map((i) => ({ issueId: i.issueId, category: i.category, sourceRecords: i.sourceRecords })),
    };
  }

  private async getEntity(entitySet: string): Promise<EntityMetadata | undefined> {
    const catalog = await this.options.metadata.getCatalog();
    return catalog.getEntity(entitySet);
  }

  private async readEntity(entitySet: string, select: string[], filter: string | undefined, signal?: AbortSignal): Promise<EntityRead | null> {
    const entity = await this.getEntity(entitySet);
    if (!entity || !entity.metadataAvailable) return null;
    const resolvedSelect = [...new Set(select)].filter((f) => hasField(entity, f));
    // ensure keys are included for traceability
    for (const k of entity.keys) if (!resolvedSelect.includes(k)) resolvedSelect.push(k);
    if (resolvedSelect.length === 0) return null;
    let query: ValidatedQuery;
    try {
      query = await this.options.queryBuilder.validate({
        entityName: entity.entitySet,
        select: resolvedSelect,
        ...(filter ? { filter } : {}),
        top: Math.min(MAX_SECTION_ROWS, this.options.config.d365.analyticsMaxRows),
        includeCount: true,
      });
    } catch (error) {
      this.options.logger.warn('Financial leakage query validation failed', { entitySet, error: error instanceof Error ? error.message : String(error) });
      return null;
    }
    const scan = await this.options.client.fetchAllPages(entity.entitySet, this.options.queryBuilder.toScanParams(query), {
      maxRows: Math.min(MAX_SECTION_ROWS, this.options.config.d365.analyticsMaxRows),
      pageSize: Math.min(this.options.config.d365.pageSize, 500),
      signal,
    });
    return { entity, rows: scan.rows, complete: scan.complete, scanned: scan.scanned, totalMatches: scan.totalMatches };
  }

  private companyFilter(entity: EntityMetadata, company: string | undefined): string | undefined {
    if (!company) return undefined;
    const field = pickProp(entity, ['dataAreaId']);
    if (!field) return undefined;
    return `${field.name} eq '${company.replace(/'/g, "''")}'`;
  }

  private dateFilter(entity: EntityMetadata, range: DateRange, candidates: string[]): string | undefined {
    const field = pickProp(entity, candidates);
    if (!field) return undefined;
    return `${field.name} ge ${startOfDayUtc(range.from)} and ${field.name} le ${endOfDayUtc(range.to)}`;
  }

  private combine(...parts: Array<string | undefined>): string | undefined {
    const p = parts.filter((x): x is string => Boolean(x && x.trim()));
    if (p.length === 0) return undefined;
    return p.map((x) => `(${x})`).join(' and ');
  }

  // --- A. Margin deterioration ---
  private async detectMarginDeterioration(current: DateRange, previous: DateRange, company: string | undefined, detectedAt: string, signal?: AbortSignal): Promise<LeakageSectionResult> {
    const title = 'Profit Margin Deterioration';
    const entitySet = 'SalesInvoiceLines';
    const entity = await this.getEntity(entitySet);
    if (!entity) return unavailableSection('profit-margin-deterioration', title, [`Required entity ${entitySet} is not available in the verified metadata catalog.`], [{ entitySet, fields: [], status: 'missing' }]);

    const itemField = pickProp(entity, ['ItemNumber', 'ProductNumber']);
    const revenueField = pickProp(entity, ['LineAmount']);
    const qtyField = pickProp(entity, ['InvoicedQuantity']);
    const costField = pickProp(entity, ['CostAmount', 'CostPrice', 'InventoryCost']); // often unavailable
    const dateCandidates = ['InvoiceDate'];
    const currencyField = pickProp(entity, ['CurrencyCode']);
    const nameField = pickProp(entity, ['ProductName', 'ProductDescription']);

    const requiredMissing: string[] = [];
    if (!itemField) requiredMissing.push('item identifier (ItemNumber/ProductNumber)');
    if (!revenueField) requiredMissing.push('revenue (LineAmount)');
    if (requiredMissing.length) {
      return unavailableSection('profit-margin-deterioration', title, [`${entitySet} is missing required fields: ${requiredMissing.join(', ')}.`], [{ entitySet, fields: [], status: 'missing' }]);
    }

    const select = [itemField!.name, revenueField!.name, qtyField?.name, costField?.name, currencyField?.name, nameField?.name, ...entity.keys].filter((x): x is string => Boolean(x));
    const companyF = this.companyFilter(entity, company);
    const currF = this.combine(companyF, this.dateFilter(entity, current, dateCandidates));
    const prevF = this.combine(companyF, this.dateFilter(entity, previous, dateCandidates));

    const [currRead, prevRead] = await Promise.all([
      this.readEntity(entitySet, select, currF, signal),
      this.readEntity(entitySet, select, prevF, signal),
    ]);
    if (!currRead || !prevRead) {
      return unavailableSection('profit-margin-deterioration', title, [`Could not read ${entitySet} with the required fields.`], [{ entitySet, fields: select, status: 'missing' }]);
    }

    const limitations: string[] = [];
    const dataSources: LeakageSectionResult['dataSources'] = [{ entitySet, fields: select, status: currRead.complete && prevRead.complete ? 'used' : 'partial' }];
    if (!currRead.complete || !prevRead.complete) limitations.push(`Scan was bounded; results are partial (current scanned ${currRead.scanned}, previous scanned ${prevRead.scanned}).`);

    if (!costField) {
      limitations.push(`No actual line cost field was found on ${entitySet}; gross margin cannot be calculated deterministically. Margin deterioration detection is unavailable for this data source.`);
      return unavailableSection('profit-margin-deterioration', title, limitations, dataSources);
    }

    type Agg = { revenue: number; cost: number; currency: string | null; name?: string; rows: Record<string, unknown>[] };
    const agg = (rows: Record<string, unknown>[]): Map<string, Agg> => {
      const m = new Map<string, Agg>();
      for (const row of rows) {
        const item = String(row[itemField!.name] ?? '').trim();
        if (!item) continue;
        const revenue = toFiniteNumber(row[revenueField!.name]);
        const cost = toFiniteNumber(row[costField.name]);
        if (revenue === null || cost === null) continue;
        const key = item;
        const existing = m.get(key) ?? { revenue: 0, cost: 0, currency: normalizeCurrency(currencyField ? row[currencyField.name] : null), name: nameField ? String(row[nameField.name] ?? '').trim() || undefined : undefined, rows: [] };
        existing.revenue += revenue;
        existing.cost += cost;
        if (!existing.currency) existing.currency = normalizeCurrency(currencyField ? row[currencyField.name] : null);
        if (existing.rows.length < 5) existing.rows.push(row);
        m.set(key, existing);
      }
      return m;
    };

    const curr = agg(currRead.rows);
    const prev = agg(prevRead.rows);
    const issues: LeakageIssue[] = [];
    const details: Record<string, unknown>[] = [];

    for (const [item, c] of curr.entries()) {
      const p = prev.get(item);
      const currMargin = grossMarginPct(c.revenue, c.cost);
      const prevMargin = p ? grossMarginPct(p.revenue, p.cost) : null;
      const marginDrop = currMargin !== null && prevMargin !== null ? prevMargin - currMargin : null;
      const currProfit = grossProfit(c.revenue, c.cost);
      const prevProfit = p ? grossProfit(p.revenue, p.cost) : null;
      const impactAmount = prevProfit !== null ? round(prevProfit - currProfit, 2) : (currProfit < 0 ? round(Math.abs(currProfit), 2) : 0);
      const isNegative = currMargin !== null && currMargin < 0;
      const isLow = currMargin !== null && currMargin >= 0 && currMargin <= this.thresholds.lowMarginWarningPct;
      const isDrop = marginDrop !== null && marginDrop >= this.thresholds.marginDropWarningPct;
      if (!isNegative && !isLow && !isDrop) continue;

      const severity = isNegative
        ? this.thresholds.negativeMarginSeverity
        : isDrop
          ? marginDropSeverity(marginDrop!, this.thresholds)
          : lowMarginSeverity(currMargin!, this.thresholds);

      const sourceRecords: SourceRecordRef[] = c.rows.slice(0, 3).map((row) => ({ entitySet, key: toSourceKey(entity, row), fields: { [itemField!.name]: row[itemField!.name], [revenueField!.name]: row[revenueField!.name], [costField.name]: row[costField.name] } }));
      const iid = issueId('profit-margin-deterioration', item, `${current.from}:${current.to}`);
      issues.push({
        issueId: iid,
        category: 'profit-margin-deterioration',
        title: `Margin deterioration: ${item}`,
        affected: { type: 'product', id: item, ...(c.name ? { name: c.name } : {}) },
        currentValue: currMargin,
        previousOrBenchmarkValue: prevMargin,
        financialImpact: money(impactAmount > 0 ? impactAmount : 0, c.currency, 'actual', 'Estimated from revenue and line cost deltas for the compared periods.'),
        percentageVariance: marginDrop,
        severity,
        explanation: `Current gross margin is ${currMargin ?? 'unavailable'}%${prevMargin !== null ? ` vs previous ${prevMargin}%` : ''}. ${isNegative ? 'Margin is negative (potential exposure).' : isDrop ? 'Margin dropped significantly.' : 'Margin is unusually low.'}`,
        sourceRecords,
        detectedAt,
        metrics: {
          currentRevenue: c.revenue,
          currentCost: c.cost,
          currentProfit: currProfit,
          previousRevenue: p?.revenue ?? null,
          previousCost: p?.cost ?? null,
          previousProfit: prevProfit,
          currency: c.currency,
        },
      });
      details.push({ item, name: c.name, currentMarginPct: currMargin, previousMarginPct: prevMargin, marginDropPct: marginDrop, currentRevenue: c.revenue, currentCost: c.cost, currentProfit: currProfit, currency: c.currency, severity });
    }

    issues.sort((a, b) => (b.financialImpact.amount ?? 0) - (a.financialImpact.amount ?? 0));
    return sectionFromIssues('profit-margin-deterioration', title, issues, details, dataSources, limitations, !currRead.complete || !prevRead.complete);
  }


  // --- B. Unusual purchase cost increases ---
  private async detectPurchaseCostIncreases(current: DateRange, previous: DateRange, company: string | undefined, detectedAt: string, signal?: AbortSignal): Promise<LeakageSectionResult> {
    const title = 'Unusual Purchase Cost Increases';
    const lineEntitySet = 'PurchaseOrderLinesV2';
    const headerEntitySet = 'PurchaseOrderHeadersV2';
    const lineEntity = await this.getEntity(lineEntitySet);
    const headerEntity = await this.getEntity(headerEntitySet);
    if (!lineEntity) {
      return unavailableSection('unusual-purchase-cost-increase', title, [`Required entity ${lineEntitySet} is not available.`], [{ entitySet: lineEntitySet, fields: [], status: 'missing' }]);
    }
    const itemField = pickProp(lineEntity, ['ItemNumber']);
    const priceField = pickProp(lineEntity, ['PurchasePrice']);
    const qtyField = pickProp(lineEntity, ['OrderedPurchaseQuantity', 'PurchaseQuantity']);
    const currField = pickProp(lineEntity, ['CurrencyCode']);
    const dateField = pickProp(lineEntity, ['ConfirmedDeliveryDate', 'DeliveryDate', 'RequestedDeliveryDate']);
    const poField = pickProp(lineEntity, ['PurchaseOrderNumber']);
    const vendorField = headerEntity ? pickProp(headerEntity, ['OrderVendorAccountNumber']) : undefined;
    const headerPoField = headerEntity ? pickProp(headerEntity, ['PurchaseOrderNumber']) : undefined;

    const missing: string[] = [];
    if (!itemField) missing.push('ItemNumber');
    if (!priceField) missing.push('PurchasePrice');
    if (!dateField) missing.push('date field (ConfirmedDeliveryDate/DeliveryDate/RequestedDeliveryDate)');
    if (missing.length) {
      return unavailableSection('unusual-purchase-cost-increase', title, [`${lineEntitySet} missing required fields: ${missing.join(', ')}`], [{ entitySet: lineEntitySet, fields: [], status: 'missing' }]);
    }

    const select = [itemField!.name, priceField!.name, qtyField?.name, currField?.name, dateField!.name, poField?.name, ...lineEntity.keys].filter((x): x is string => Boolean(x));
    const companyF = this.companyFilter(lineEntity, company);
    const [currRead, prevRead] = await Promise.all([
      this.readEntity(lineEntitySet, select, this.combine(companyF, this.dateFilter(lineEntity, current, [dateField!.name])), signal),
      this.readEntity(lineEntitySet, select, this.combine(companyF, this.dateFilter(lineEntity, previous, [dateField!.name])), signal),
    ]);
    if (!currRead || !prevRead) return unavailableSection('unusual-purchase-cost-increase', title, [`Could not read ${lineEntitySet}.`], [{ entitySet: lineEntitySet, fields: select, status: 'missing' }]);

    const vendorByPo = new Map<string, string>();
    if (headerEntity && vendorField && headerPoField) {
      const headerRead = await this.readEntity(headerEntitySet, [headerPoField.name, vendorField.name, ...headerEntity.keys], this.companyFilter(headerEntity, company), signal);
      if (headerRead) {
        for (const row of headerRead.rows) {
          const po = String(row[headerPoField.name] ?? '').trim();
          const vend = String(row[vendorField.name] ?? '').trim();
          if (po && vend) vendorByPo.set(po, vend);
        }
      }
    }

    const limitations: string[] = [];
    if (!currRead.complete || !prevRead.complete) limitations.push(`Scan bounded (current ${currRead.scanned}, previous ${prevRead.scanned}); results may be partial.`);
    if (!vendorField) limitations.push('Vendor account could not be resolved from purchase headers; supplier attribution may be missing.');

    type Agg = { totalWeighted: number; totalQty: number; currency: string | null; rows: Record<string, unknown>[]; vendors: Set<string> };
    const agg = (rows: Record<string, unknown>[]): Map<string, Agg> => {
      const m = new Map<string, Agg>();
      for (const row of rows) {
        const item = String(row[itemField!.name] ?? '').trim();
        const price = toFiniteNumber(row[priceField!.name]);
        if (!item || price === null) continue;
        const qty = Math.max(0, toFiniteNumber(qtyField ? row[qtyField.name] : null) ?? 1);
        const currency = normalizeCurrency(currField ? row[currField.name] : null);
        const po = String(poField ? row[poField.name] ?? '' : '').trim();
        const vendor = po ? vendorByPo.get(po) : undefined;
        const e = m.get(item) ?? { totalWeighted: 0, totalQty: 0, currency, rows: [], vendors: new Set<string>() };
        e.totalWeighted += price * qty;
        e.totalQty += qty;
        if (!e.currency) e.currency = currency;
        if (vendor) e.vendors.add(vendor);
        if (e.rows.length < 5) e.rows.push(row);
        m.set(item, e);
      }
      return m;
    };

    const curr = agg(currRead.rows);
    const prev = agg(prevRead.rows);
    const issues: LeakageIssue[] = [];
    const details: Record<string, unknown>[] = [];

    for (const [item, c] of curr.entries()) {
      const p = prev.get(item);
      if (!p || p.totalQty <= 0 || c.totalQty <= 0) continue;
      if (c.currency && p.currency && c.currency !== p.currency) {
        limitations.push(`Currency mismatch for item ${item}; skipped to avoid invalid comparison.`);
        continue;
      }
      const currAvg = c.totalWeighted / c.totalQty;
      const prevAvg = p.totalWeighted / p.totalQty;
      const changePct = percentChange(currAvg, prevAvg);
      if (changePct === null || changePct < this.thresholds.purchaseIncreaseWarningPct) continue;
      const impactAmount = Math.round((currAvg - prevAvg) * c.totalQty * 100) / 100;
      const severity = purchaseIncreaseSeverity(changePct, this.thresholds);
      const vendorName = [...c.vendors][0];
      const sourceRecords = c.rows.slice(0, 3).map((row) => ({ entitySet: lineEntitySet, key: toSourceKey(lineEntity, row), fields: { [itemField!.name]: row[itemField!.name], [priceField!.name]: row[priceField!.name], ...(poField ? { [poField.name]: row[poField.name] } : {}) } }));
      issues.push({
        issueId: issueId('unusual-purchase-cost-increase', item, `${current.from}:${current.to}`),
        category: 'unusual-purchase-cost-increase',
        title: `Unusual purchase cost increase: ${item}`,
        affected: { type: vendorName ? 'supplier' : 'product', id: vendorName ?? item, ...(vendorName ? { name: vendorName } : {}) },
        currentValue: Math.round(currAvg * 10000) / 10000,
        previousOrBenchmarkValue: Math.round(prevAvg * 10000) / 10000,
        financialImpact: money(impactAmount > 0 ? impactAmount : 0, c.currency, 'actual', 'Impact estimated as (current avg price - previous avg price) * current quantity.'),
        percentageVariance: changePct,
        severity,
        explanation: `Average purchase price increased by ${changePct}% (${Math.round(prevAvg*100)/100} -> ${Math.round(currAvg*100)/100}). Potential cost leakage exposure, not a confirmed loss.`,
        sourceRecords,
        detectedAt,
        metrics: { item, vendor: vendorName ?? null, currentAvgPrice: Math.round(currAvg*10000)/10000, previousAvgPrice: Math.round(prevAvg*10000)/10000, currentQty: Math.round(c.totalQty*10000)/10000, currency: c.currency },
      });
      details.push({ item, vendor: vendorName ?? null, currentAvgPrice: Math.round(currAvg*10000)/10000, previousAvgPrice: Math.round(prevAvg*10000)/10000, changePct, impactAmount, currentQty: Math.round(c.totalQty*10000)/10000, currency: c.currency, severity });
    }
    issues.sort((a,b)=>(b.financialImpact.amount??0)-(a.financialImpact.amount??0));
    return sectionFromIssues('unusual-purchase-cost-increase', title, issues, details, [{ entitySet: lineEntitySet, fields: select, status: currRead.complete && prevRead.complete ? 'used' : 'partial' }, ...(headerEntity ? [{ entitySet: headerEntitySet, fields: [headerPoField?.name, vendorField?.name].filter((x): x is string => Boolean(x)), status: 'used' as const }] : [])], limitations, !currRead.complete || !prevRead.complete);
  }

  // --- C. High-revenue, low-profit customers ---
  private async detectHighRevenueLowProfitCustomers(current: DateRange, company: string | undefined, detectedAt: string, signal?: AbortSignal): Promise<LeakageSectionResult> {
    const title = 'High-Revenue, Low-Profit Customers';
    const lineSet = 'SalesInvoiceLines';
    const headerSet = 'SalesInvoiceHeadersV2';
    const lineEntity = await this.getEntity(lineSet);
    const headerEntity = await this.getEntity(headerSet);
    if (!lineEntity || !headerEntity) {
      const missing = [!lineEntity ? lineSet : null, !headerEntity ? headerSet : null].filter(Boolean).join(', ');
      return unavailableSection('high-revenue-low-profit-customer', title, [`Required entities unavailable: ${missing}`], [
        { entitySet: lineSet, fields: [], status: lineEntity ? 'used' : 'missing' },
        { entitySet: headerSet, fields: [], status: headerEntity ? 'used' : 'missing' },
      ]);
    }
    const lineInvoice = pickProp(lineEntity, ['InvoiceNumber']);
    const lineDate = pickProp(lineEntity, ['InvoiceDate']);
    const lineAmount = pickProp(lineEntity, ['LineAmount']);
    const lineCost = pickProp(lineEntity, ['CostAmount', 'CostPrice']);
    const lineCurrency = pickProp(lineEntity, ['CurrencyCode']);
    const headerInvoice = pickProp(headerEntity, ['InvoiceNumber']);
    const headerDate = pickProp(headerEntity, ['InvoiceDate']);
    const headerCustomer = pickProp(headerEntity, ['InvoiceCustomerAccountNumber', 'CustomerAccount']);
    const headerCurrency = pickProp(headerEntity, ['CurrencyCode']);
    const missing: string[] = [];
    if (!lineInvoice || !lineDate || !lineAmount) missing.push('SalesInvoiceLines.InvoiceNumber/InvoiceDate/LineAmount');
    if (!headerInvoice || !headerDate || !headerCustomer) missing.push('SalesInvoiceHeadersV2.InvoiceNumber/InvoiceDate/customer');
    if (missing.length) return unavailableSection('high-revenue-low-profit-customer', title, [`Missing required fields: ${missing.join('; ')}`]);

    const [lineRead, headerRead, customerRead] = await Promise.all([
      this.readEntity(lineSet, [lineInvoice!.name, lineDate!.name, lineAmount!.name, lineCost?.name, lineCurrency?.name, ...lineEntity.keys].filter((x): x is string => Boolean(x)), this.combine(this.companyFilter(lineEntity, company), this.dateFilter(lineEntity, current, [lineDate!.name])), signal),
      this.readEntity(headerSet, [headerInvoice!.name, headerDate!.name, headerCustomer!.name, headerCurrency?.name, ...headerEntity.keys].filter((x): x is string => Boolean(x)), this.combine(this.companyFilter(headerEntity, company), this.dateFilter(headerEntity, current, [headerDate!.name])), signal),
      (async () => { const ce = await this.getEntity('CustomersV3'); return ce ? this.readEntity('CustomersV3', ['CustomerAccount','OrganizationName','dataAreaId'], this.companyFilter(ce, company), signal) : null; })(),
    ]);
    if (!lineRead || !headerRead) return unavailableSection('high-revenue-low-profit-customer', title, ['Could not read required invoice entities.']);

    const limitations: string[] = [];
    if (!lineCost) limitations.push('No actual line cost field found on SalesInvoiceLines; profit cannot be calculated deterministically. Customers are not fabricated.');
    if (!lineRead.complete || !headerRead.complete) limitations.push('Invoice scan bounded; results may be partial.');

    const custByInvoice = new Map<string, string>();
    for (const row of headerRead.rows) {
      const inv = String(row[headerInvoice!.name] ?? '').trim();
      const cust = String(row[headerCustomer!.name] ?? '').trim();
      if (inv && cust) custByInvoice.set(inv, cust);
    }
    const custName = new Map<string, string>();
    if (customerRead) for (const row of customerRead.rows) { const a = String(row.CustomerAccount ?? '').trim(); const n = String(row.OrganizationName ?? '').trim(); if (a && n) custName.set(a,n); }

    type Agg = { revenue: number; cost: number; costKnown: boolean; currency: string | null; rows: Record<string, unknown>[] };
    const byCust = new Map<string, Agg>();
    for (const row of lineRead.rows) {
      const inv = String(row[lineInvoice!.name] ?? '').trim();
      const cust = custByInvoice.get(inv);
      if (!cust) continue;
      const rev = toFiniteNumber(row[lineAmount!.name]);
      if (rev === null) continue;
      const cost = lineCost ? toFiniteNumber(row[lineCost.name]) : null;
      const headerRow = headerRead.rows.find(h => String(h[headerInvoice!.name] ?? '') === inv);
      const currency = normalizeCurrency(lineCurrency ? row[lineCurrency.name] : (headerCurrency && headerRow ? headerRow[headerCurrency.name] : null));
      const e = byCust.get(cust) ?? { revenue: 0, cost: 0, costKnown: true, currency, rows: [] };
      e.revenue += rev;
      if (cost === null) e.costKnown = false; else e.cost += cost;
      if (!e.currency) e.currency = currency;
      if (e.rows.length < 4) e.rows.push(row);
      byCust.set(cust, e);
    }

    const issues: LeakageIssue[] = [];
    const details: Record<string, unknown>[] = [];
    for (const [cust, a] of byCust.entries()) {
      if (a.revenue < this.thresholds.customerMinRevenue) continue;
      const profit = a.costKnown ? grossProfit(a.revenue, a.cost) : null;
      const margin = a.costKnown ? grossMarginPct(a.revenue, a.cost) : null;
      if (margin === null) {
        details.push({ customer: cust, name: custName.get(cust), revenue: Math.round(a.revenue*100)/100, cost: null, profit: null, marginPct: null, currency: a.currency, status: 'unavailable' });
        continue;
      }
      const severity = lowMarginSeverity(margin, this.thresholds);
      if (severity === 'Low') continue;
      const impact = profit! < 0 ? Math.round(Math.abs(profit!)*100)/100 : Math.round(a.revenue * ((this.thresholds.customerLowMarginWarningPct - Math.max(margin,0))/100)*100)/100;
      const sourceRecords = a.rows.slice(0,3).map((row)=>({ entitySet: lineSet, key: toSourceKey(lineEntity,row), fields: { [lineInvoice!.name]: row[lineInvoice!.name], [lineAmount!.name]: row[lineAmount!.name], ...(lineCost ? { [lineCost.name]: row[lineCost.name] } : {}) } }));
      issues.push({
        issueId: issueId('high-revenue-low-profit-customer', cust, `${current.from}:${current.to}`),
        category: 'high-revenue-low-profit-customer',
        title: `High revenue, low profit customer: ${cust}`,
        affected: { type: 'customer', id: cust, ...(custName.get(cust) ? { name: custName.get(cust) } : {}) },
        currentValue: margin,
        previousOrBenchmarkValue: this.thresholds.customerLowMarginWarningPct,
        financialImpact: money(Math.max(0, impact), a.currency, 'actual', 'Exposure estimated from low/negative margin on high-revenue customer; not a confirmed loss.'),
        percentageVariance: margin,
        severity,
        explanation: `Customer generated ${Math.round(a.revenue*100)/100} revenue with ${margin}% gross margin. Potential profitability leakage exposure.`,
        sourceRecords,
        detectedAt,
        metrics: { revenue: Math.round(a.revenue*100)/100, cost: Math.round(a.cost*100)/100, profit, marginPct: margin, currency: a.currency },
      });
      details.push({ customer: cust, name: custName.get(cust), revenue: Math.round(a.revenue*100)/100, cost: Math.round(a.cost*100)/100, profit, marginPct: margin, currency: a.currency, severity });
    }
    issues.sort((a,b)=>(b.financialImpact.amount??0)-(a.financialImpact.amount??0));
    return sectionFromIssues('high-revenue-low-profit-customer', title, issues, details, [
      { entitySet: lineSet, fields: [lineInvoice!.name,lineDate!.name,lineAmount!.name,lineCost?.name].filter((x): x is string=>Boolean(x)), status: lineRead.complete ? 'used':'partial' },
      { entitySet: headerSet, fields: [headerInvoice!.name,headerDate!.name,headerCustomer!.name], status: headerRead.complete ? 'used':'partial' },
    ], limitations, !lineRead.complete || !headerRead.complete);
  }

  // --- D. Production cost variance ---
  private async detectProductionCostVariance(current: DateRange, company: string | undefined, detectedAt: string, signal?: AbortSignal): Promise<LeakageSectionResult> {
    const title = 'Production Cost Variance';
    const headerSet = 'ProductionOrderHeaders';
    const prodSet = 'ProdTableBiEntities';
    const headerEntity = await this.getEntity(headerSet);
    const prodEntity = await this.getEntity(prodSet);
    const dataSources: LeakageSectionResult['dataSources'] = [];
    const limitations: string[] = [];

    if (headerEntity) {
      const orderField = pickProp(headerEntity, ['ProductionOrderNumber']);
      const itemField = pickProp(headerEntity, ['ItemNumber']);
      const dateField = pickProp(headerEntity, ['EndedDate','ReportedAsFinishedDate','ScheduledEndDate','DeliveryDate','EstimatedDate']);
      const actualField = pickProp(headerEntity, ['RealizedCostAmount','ActualCostAmount','TotalCostAmount','RealCostAmount']);
      const stdField = pickProp(headerEntity, ['EstimatedCostAmount','StandardCostAmount','EstimatedCost','CostEstimationAmount']);
      if (orderField && itemField && actualField && stdField) {
        const select = [orderField.name,itemField.name,dateField?.name,actualField.name,stdField.name,...headerEntity.keys].filter((x): x is string=>Boolean(x));
        const read = await this.readEntity(headerSet, select, this.combine(this.companyFilter(headerEntity, company), dateField ? this.dateFilter(headerEntity, current, [dateField.name]) : undefined), signal);
        if (read) {
          dataSources.push({ entitySet: headerSet, fields: select, status: read.complete ? 'used':'partial' });
          if (!read.complete) limitations.push('Production scan bounded; results may be partial.');
          const issues: LeakageIssue[] = []; const details: Record<string,unknown>[] = [];
          for (const row of read.rows) {
            const actual = toFiniteNumber(row[actualField.name]);
            const std = toFiniteNumber(row[stdField.name]);
            if (actual === null || std === null) continue;
            const variance = costVariance(actual, std);
            const variancePct = costVariancePct(actual, std);
            if (variancePct === null || variancePct < this.thresholds.productionVarianceWarningPct) continue;
            const severity = productionVarianceSeverity(variancePct, this.thresholds);
            const orderId = String(row[orderField.name] ?? '').trim();
            const itemId = String(row[itemField.name] ?? '').trim();
            issues.push({
              issueId: issueId('production-cost-variance', orderId || itemId, `${current.from}:${current.to}`),
              category: 'production-cost-variance',
              title: `Production cost overrun: ${orderId || itemId}`,
              affected: { type: 'order', id: orderId || itemId, ...(itemId ? { name: itemId } : {}) },
              currentValue: actual,
              previousOrBenchmarkValue: std,
              financialImpact: money(Math.max(0, variance), null, 'actual', 'Variance = actual cost - standard/estimated cost.'),
              percentageVariance: variancePct,
              severity,
              explanation: `Actual production cost ${Math.round(actual*100)/100} exceeded benchmark ${Math.round(std*100)/100} by ${variancePct}% (variance ${Math.round(variance*100)/100}). Potential exposure, not confirmed loss.`,
              sourceRecords: [{ entitySet: headerSet, key: toSourceKey(headerEntity, row), fields: { [orderField.name]: row[orderField.name], [itemField.name]: row[itemField.name], [actualField.name]: row[actualField.name], [stdField.name]: row[stdField.name] } }],
              detectedAt,
              metrics: { order: orderId, item: itemId, actualCost: actual, standardCost: std, variance, variancePct },
            });
            details.push({ order: orderId, item: itemId, actualCost: actual, standardCost: std, variance, variancePct, severity });
          }
          issues.sort((a,b)=>(b.financialImpact.amount??0)-(a.financialImpact.amount??0));
          return sectionFromIssues('production-cost-variance', title, issues, details, dataSources, limitations, !read.complete);
        }
      } else {
        limitations.push(`ProductionOrderHeaders lacks required actual/standard cost fields. Found actual=${actualField?.name ?? 'none'}, standard=${stdField?.name ?? 'none'}.`);
        dataSources.push({ entitySet: headerSet, fields: [], status: 'partial', note: 'Missing actual/standard cost fields for deterministic variance.' });
      }
    } else {
      limitations.push('ProductionOrderHeaders entity not available in verified metadata.');
      dataSources.push({ entitySet: headerSet, fields: [], status: 'missing' });
    }
    if (prodEntity) {
      dataSources.push({ entitySet: prodSet, fields: [], status: 'partial', note: 'ProdTableBiEntities has no deterministic actual-vs-standard cost pair in verified metadata.' });
      limitations.push('ProdTableBiEntities does not expose deterministic actual and standard/estimated cost fields in verified metadata; production cost variance cannot be calculated from it.');
    } else {
      dataSources.push({ entitySet: prodSet, fields: [], status: 'missing' });
    }
    return unavailableSection('production-cost-variance', title, limitations, dataSources);
  }

  // --- E. Financially inefficient inventory ---
  private async detectInefficientInventory(current: DateRange, company: string | undefined, detectedAt: string, signal?: AbortSignal): Promise<LeakageSectionResult> {
    const title = 'Financially Inefficient Inventory';
    const onHandSet = 'WarehousesOnHandV2';
    const onHandAlt = 'InventoryOnHandForAI';
    const productSet = 'ReleasedProductsV2';
    const onHandEntity = (await this.getEntity(onHandSet)) ?? (await this.getEntity(onHandAlt));
    const usedOnHandSet = onHandEntity?.entitySet ?? onHandSet;
    if (!onHandEntity) {
      return unavailableSection('financially-inefficient-inventory', title, ['No verified on-hand inventory entity available (WarehousesOnHandV2 / InventoryOnHandForAI).'], [
        { entitySet: onHandSet, fields: [], status: 'missing' }, { entitySet: onHandAlt, fields: [], status: 'missing' },
      ]);
    }
    const itemField = pickProp(onHandEntity, ['ItemNumber']);
    const qtyField = pickProp(onHandEntity, ['OnHandQuantity','AvailPhysical','AvailableOnHandQuantity']);
    if (!itemField || !qtyField) {
      return unavailableSection('financially-inefficient-inventory', title, [`${usedOnHandSet} missing ItemNumber or quantity field.`], [{ entitySet: usedOnHandSet, fields: [], status: 'missing' }]);
    }

    const onHandRead = await this.readEntity(usedOnHandSet, [itemField.name, qtyField.name, ...onHandEntity.keys].filter((x): x is string=>Boolean(x)), this.companyFilter(onHandEntity, company), signal);
    if (!onHandRead) return unavailableSection('financially-inefficient-inventory', title, [`Could not read ${usedOnHandSet}.`]);
    const limitations: string[] = [];
    if (!onHandRead.complete) limitations.push('On-hand scan bounded; results may be partial.');
    const dataSources: LeakageSectionResult['dataSources'] = [{ entitySet: usedOnHandSet, fields: [itemField.name, qtyField.name], status: onHandRead.complete ? 'used':'partial' }];

    const costMap = new Map<string, { cost: number; currency: string | null; name?: string }>();
    const productEntity = await this.getEntity(productSet);
    if (productEntity) {
      const pItem = pickProp(productEntity, ['ItemNumber']);
      const pCost = pickProp(productEntity, ['UnitCost']);
      const pName = pickProp(productEntity, ['ProductSearchName','ProductName','SearchName']);
      if (pItem && pCost) {
        const pRead = await this.readEntity(productSet, [pItem.name, pCost.name, pName?.name, ...productEntity.keys].filter((x): x is string=>Boolean(x)), this.companyFilter(productEntity, company), signal);
        if (pRead) {
          dataSources.push({ entitySet: productSet, fields: [pItem.name, pCost.name], status: pRead.complete ? 'used':'partial' });
          for (const row of pRead.rows) {
            const item = String(row[pItem.name] ?? '').trim();
            const cost = toFiniteNumber(row[pCost.name]);
            if (item && cost !== null) costMap.set(item, { cost, currency: null, name: pName ? String(row[pName.name] ?? '').trim() || undefined : undefined });
          }
          if (!pRead.complete) limitations.push('Product cost scan bounded; some cost lookups may be missing.');
        }
      } else {
        limitations.push('ReleasedProductsV2 does not provide UnitCost for deterministic inventory exposure; exposure reported unavailable where cost missing.');
        dataSources.push({ entitySet: productSet, fields: [], status: 'partial' });
      }
    } else {
      limitations.push('ReleasedProductsV2 unavailable; cannot attach unit cost to on-hand inventory.');
      dataSources.push({ entitySet: productSet, fields: [], status: 'missing' });
    }

    const soldQtyByItem = new Map<string, number>();
    const salesEntity = await this.getEntity('SalesInvoiceLines');
    if (salesEntity) {
      const sItem = pickProp(salesEntity, ['ItemNumber']);
      const sQty = pickProp(salesEntity, ['InvoicedQuantity']);
      const sDate = pickProp(salesEntity, ['InvoiceDate']);
      if (sItem && sQty && sDate) {
        const lookbackFrom = new Date(`${current.to}T00:00:00Z`); lookbackFrom.setUTCDate(lookbackFrom.getUTCDate() - this.thresholds.inventorySlowDays);
        const fromStr = lookbackFrom.toISOString().slice(0,10);
        const salesRead = await this.readEntity('SalesInvoiceLines', [sItem.name, sQty.name, sDate.name, ...salesEntity.keys], this.combine(this.companyFilter(salesEntity, company), `${sDate.name} ge ${startOfDayUtc(fromStr)} and ${sDate.name} le ${endOfDayUtc(current.to)}`), signal);
        if (salesRead) {
          dataSources.push({ entitySet: 'SalesInvoiceLines', fields: [sItem.name,sQty.name,sDate.name], status: salesRead.complete ? 'used':'partial', note: 'Movement proxy for slow-moving inventory.' });
          for (const row of salesRead.rows) {
            const item = String(row[sItem.name] ?? '').trim();
            const qty = toFiniteNumber(row[sQty.name]);
            if (item && qty !== null) soldQtyByItem.set(item, (soldQtyByItem.get(item) ?? 0) + Math.abs(qty));
          }
          if (!salesRead.complete) limitations.push('Sales movement scan bounded; slow-moving classification may be partial.');
        }
      } else {
        limitations.push('SalesInvoiceLines missing fields required for movement proxy; slow-moving detection limited to exposure only.');
      }
    } else {
      limitations.push('SalesInvoiceLines unavailable; slow-moving detection uses on-hand exposure only.');
    }

    const issues: LeakageIssue[] = [];
    const details: Record<string, unknown>[] = [];
    for (const row of onHandRead.rows) {
      const item = String(row[itemField.name] ?? '').trim();
      if (!item) continue;
      const qty = toFiniteNumber(row[qtyField.name]) ?? 0;
      if (qty <= 0) continue;
      const sold = soldQtyByItem.get(item) ?? 0;
      const costInfo = costMap.get(item);
      const exposureAmount = costInfo ? inventoryExposure(qty, costInfo.cost) : null;
      const isSlow = sold <= 0;
      if (!isSlow && (exposureAmount === null || exposureAmount < this.thresholds.inventoryExposureWarning)) continue;
      if (exposureAmount === null || !costInfo) {
        details.push({ item, name: costInfo?.name, qtyOnHand: Math.round(qty*10000)/10000, soldInWindow: Math.round(sold*10000)/10000, unitCost: null, exposure: null, status: 'unavailable' });
        continue;
      }
      const severity = inventoryExposureSeverity(exposureAmount, this.thresholds);
      const finalSeverity = isSlow && severity === 'Low' ? 'Medium' : severity;
      const cost = costInfo.cost;
      const costName = costInfo.name;
      const costCurrency = costInfo.currency ?? null;
      issues.push({
        issueId: issueId('financially-inefficient-inventory', item, `${current.to}:${qty}`),
        category: 'financially-inefficient-inventory',
        title: `Inefficient inventory: ${item}`,
        affected: { type: 'inventory', id: item, ...(costName ? { name: costName } : {}) },
        currentValue: exposureAmount,
        previousOrBenchmarkValue: sold,
        financialImpact: money(exposureAmount, costCurrency, 'estimated', 'Exposure = quantity on hand * ERP-reported unit cost. Movement uses sales invoice quantity as proxy.'),
        percentageVariance: null,
        severity: finalSeverity,
        explanation: `Item has ${Math.round(qty*100)/100} on hand with ${Math.round(sold*100)/100} sold in last ${this.thresholds.inventorySlowDays} days. Estimated inventory exposure ${Math.round(exposureAmount*100)/100}. Potential working-capital tie-up.`,
        sourceRecords: [{ entitySet: usedOnHandSet, key: toSourceKey(onHandEntity, row), fields: { [itemField.name]: row[itemField.name], [qtyField.name]: row[qtyField.name] } }],
        detectedAt,
        metrics: { qtyOnHand: Math.round(qty*10000)/10000, soldInWindow: Math.round(sold*10000)/10000, unitCost: Math.round(cost*10000)/10000, exposure: exposureAmount, slowMoving: isSlow },
      });
      details.push({ item, name: costName, qtyOnHand: Math.round(qty*10000)/10000, soldInWindow: Math.round(sold*10000)/10000, unitCost: Math.round(cost*10000)/10000, exposure: exposureAmount, slowMoving: isSlow, severity: finalSeverity });
    }
    issues.sort((a,b)=>(b.financialImpact.amount??0)-(a.financialImpact.amount??0));
    return sectionFromIssues('financially-inefficient-inventory', title, issues, details, dataSources, limitations, !onHandRead.complete);
  }

}
