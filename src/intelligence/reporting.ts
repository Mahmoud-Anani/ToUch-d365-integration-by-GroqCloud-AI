import * as ExcelJS from 'exceljs';
import { ValidationError } from '../errors';
import { round } from './erp';
import type { ManufacturingFacts, KpiDefinition } from './metrics';
import type { InventoryResult } from './or/inventory';
import type { ProcurementResult } from './or/procurement';
import type { FinancialResult } from './or/financial';
import type { LeakageDetectionResult } from './leakage';
import { buildPdfReport, type PdfColumn } from './pdf';

export type ReportCategory =
  | 'production_orders'
  | 'material_consumption'
  | 'inventory'
  | 'suppliers'
  | 'resources'
  | 'cost_variances'
  | 'leakage'
  | 'kpis';

export interface ReportFilters {
  category: ReportCategory;
  from?: string;
  to?: string;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  compareFrom?: string;
  compareTo?: string;
}

export interface ReportResult {
  category: ReportCategory;
  generatedAt: string;
  columns: Array<{ key: string; label: string; type: 'text' | 'number' }>;
  rows: Array<Record<string, unknown>>;
  totalRows: number;
  returnedRows: number;
  period: { from: string; to: string };
  comparison: { applied: boolean; from?: string; to?: string; currentValue: number | null; previousValue: number | null; delta: number | null; deltaPct: number | null; metric: string } | null;
  provenance: { entitySets: string[]; formulas: string[] };
}

const CATEGORY_META: Record<ReportCategory, { entitySets: string[]; formula: string; dateField: string; valueField: string; valueLabel: string }> = {
  production_orders: { entitySets: ['ProductionOrderHeaders', 'ProdCalcTransBiEntities', 'ProductionRouteTransactions'], formula: 'ScheduledQuantity - RemainingReportAsFinishedQuantity; delay = EndedDate - DeliveryDate', dateField: 'endedDate', valueField: 'deliveredQty', valueLabel: 'Delivered quantity' },
  material_consumption: { entitySets: ['ProductionOrderBillOfMaterialLines', 'ProdJournalBomCDREntities', 'InventItemPricesV3'], formula: 'excessCost = MAX(0, actualQty - plannedQty) × active unitCost', dateField: 'orderNumber', valueField: 'excessCost', valueLabel: 'Excess material cost' },
  inventory: { entitySets: ['InventorySitesOnHandV2', 'InventItemPricesV3', 'ProdJournalBomCDREntities'], formula: 'valuation = OnHandQuantity × active price; turnover = consumption value / valuation', dateField: 'itemNumber', valueField: 'valuation', valueLabel: 'Inventory valuation' },
  suppliers: { entitySets: ['PurchaseOrderHeadersV2', 'PurchaseOrderLinesV2', 'VendPackingSlipTransBiEntities'], formula: 'onTimePct = on-time lines / dated lines; priceVarianceValue = receipt amount - PO price × qty', dateField: 'vendorAccount', valueField: 'orderValue', valueLabel: 'Order value' },
  resources: { entitySets: ['ProductionOrderRouteJobs', 'ResourceSetups'], formula: 'utilizationPct = scheduled hours / (active days × assumed shift hours) × 100', dateField: 'resourceId', valueField: 'scheduledHours', valueLabel: 'Scheduled hours' },
  cost_variances: { entitySets: ['ProdCalcTransBiEntities'], formula: 'variance = RealCostAmount - CostAmount', dateField: 'orderNumber', valueField: 'totalVariance', valueLabel: 'Cost variance' },
  leakage: { entitySets: ['ProdCalcTransBiEntities', 'ProdJournalBomCDREntities', 'VendPackingSlipTransBiEntities', 'InventorySitesOnHandV2'], formula: 'Deterministic rule-based financial impact per finding', dateField: 'affectedId', valueField: 'estimatedImpact', valueLabel: 'Estimated impact' },
  kpis: { entitySets: ['ProductionOrderHeaders', 'InventorySitesOnHandV2', 'PurchaseOrderLinesV2', 'ProdCalcTransBiEntities'], formula: 'Executive KPI formulas documented per indicator', dateField: 'id', valueField: 'value', valueLabel: 'KPI value' },
};

function categoryRows(
  category: ReportCategory,
  facts: ManufacturingFacts,
  inventory: InventoryResult,
  procurement: ProcurementResult,
  financial: FinancialResult,
  leakage: LeakageDetectionResult,
  kpis: KpiDefinition[],
): Array<Record<string, unknown>> {
  switch (category) {
    case 'production_orders':
      return facts.orders.map((o) => ({
        orderNumber: o.orderNumber, itemNumber: o.itemNumber, name: o.name, status: o.status,
        scheduledQty: o.scheduledQty, deliveredQty: o.deliveredQty, completionPct: o.completionPct,
        scheduledStart: o.scheduledStart, scheduledEnd: o.scheduledEnd, endedDate: o.endedDate,
        deliveryDate: o.deliveryDate, delayDays: o.delayDays, late: o.late,
        estimatedCost: o.estimatedCost, actualCost: o.actualCost, costVariance: o.costVariance,
        laborHours: o.laborHours, errorQty: o.errorQty, scrapRatePct: o.scrapRatePct,
      }));
    case 'material_consumption':
      return facts.materialConsumption.map((m) => ({
        orderNumber: m.orderNumber, itemNumber: m.itemNumber, plannedQty: m.plannedQty,
        actualQty: m.actualQty, varianceQty: m.varianceQty, variancePct: m.variancePct,
        scrapQty: m.scrapQty, unitCost: m.unitCost, excessCost: m.excessCost,
      }));
    case 'inventory':
      return inventory.policies.map((p) => ({
        itemNumber: p.itemNumber, productName: p.productName, abcXyz: p.abcXyz,
        onHandQty: p.onHandQty, availableQty: p.availableQty, onOrderQty: p.onOrderQty,
        unitCost: p.unitCost, valuation: p.valuation, avgDailyDemand: p.avgDailyDemand,
        leadTimeDays: p.leadTimeDays, eoq: p.eoq, safetyStock: p.safetyStock,
        reorderPoint: p.reorderPoint, stockoutRiskPct: p.stockoutRiskPct,
        turnover: p.turnover, daysOfCover: p.daysOfCover, excessQty: p.excessQty,
        excessValue: p.excessValue, status: p.status,
      }));
    case 'suppliers':
      return facts.suppliers.map((s) => {
        const score = procurement.supplierScores.find((p) => p.vendorAccount === s.vendorAccount);
        return {
          vendorAccount: s.vendorAccount, vendorName: s.vendorName, currency: s.currency,
          poLines: s.poLines, orderedQty: s.orderedQty, receivedQty: s.receivedQty,
          orderValue: s.orderValue, receivedValue: s.receivedValue,
          priceVarianceValue: s.priceVarianceValue, priceVariancePct: s.priceVariancePct,
          onTimeLines: s.onTimeLines, lateLines: s.lateLines, onTimePct: s.onTimePct,
          avgLeadDays: s.avgLeadDays, qualityRejectQty: s.qualityRejectQty,
          compositeScore: score?.compositeScore ?? null,
        };
      });
    case 'resources':
      return facts.resources.map((r) => ({
        resourceId: r.resourceId, resourceName: r.resourceName, jobCount: r.jobCount,
        orderCount: r.orderCount, scheduledHours: r.scheduledHours,
        activeDays: r.activeDays, utilizationPct: r.utilizationPct, errorQty: r.errorQty,
      }));
    case 'cost_variances':
      return financial.variances.map((v) => ({
        orderNumber: v.orderNumber, itemNumber: v.itemNumber,
        estimatedMaterialCost: v.estimatedMaterialCost, actualMaterialCost: v.actualMaterialCost,
        estimatedLaborCost: v.estimatedLaborCost, actualLaborCost: v.actualLaborCost,
        materialVariance: v.materialVariance, laborVariance: v.laborVariance,
        totalVariance: v.totalVariance, classification: v.classification,
      }));
    case 'leakage':
      return leakage.findings.map((f) => ({
        id: f.id, ruleId: f.ruleId, severity: f.severity, title: f.title,
        affectedType: f.affectedType, affectedId: f.affectedId,
        estimatedImpact: f.estimatedImpact, impactBasis: f.impactBasis,
        formula: f.formula, explanation: f.explanation,
        sourceEntities: f.evidence.map((e) => e.entitySet).join(', '),
      }));
    case 'kpis':
      return kpis.map((k) => ({
        id: k.id, name: k.name, category: k.category, value: k.value, unit: k.unit,
        formula: k.formula, sourceEntities: k.sourceEntities.join(', '),
        status: k.status, periodFrom: k.period.from, periodTo: k.period.to,
      }));
  }
}

function inferColumns(rows: Array<Record<string, unknown>>): Array<{ key: string; label: string; type: 'text' | 'number' }> {
  if (!rows.length) return [];
  return Object.keys(rows[0]!).map((key) => ({
    key,
    label: key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()),
    type: typeof rows[0]![key] === 'number' ? 'number' : 'text',
  }));
}

function safeCell(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const text = String(value).replace(/^[=+\-@]/, "'$&");
  return text.slice(0, 1000);
}

export function buildEnterpriseReport(
  filters: ReportFilters,
  deps: {
    facts: ManufacturingFacts;
    inventory: InventoryResult;
    procurement: ProcurementResult;
    financial: FinancialResult;
    leakage: LeakageDetectionResult;
    kpis: KpiDefinition[];
  },
): ReportResult {
  const meta = CATEGORY_META[filters.category];
  if (!meta) throw new ValidationError('Unknown report category.');
  let rows = categoryRows(filters.category, deps.facts, deps.inventory, deps.procurement, deps.financial, deps.leakage, deps.kpis);
  const dateKeys = Object.keys(rows[0] ?? {}).filter((k) => /date|^endedDate$|^scheduledStart$|^scheduledEnd$|^deliveryDate$/.test(k));
  if (filters.from) rows = rows.filter((r) => dateKeys.some((k) => typeof r[k] === 'string' && (r[k] as string) >= filters.from!));
  if (filters.to) rows = rows.filter((r) => dateKeys.some((k) => typeof r[k] === 'string' && (r[k] as string) <= filters.to!));
  if (filters.search) {
    const q = filters.search.toLowerCase();
    rows = rows.filter((r) => Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q)));
  }
  const columns = inferColumns(rows.length ? rows : categoryRows(filters.category, deps.facts, deps.inventory, deps.procurement, deps.financial, deps.leakage, deps.kpis));
  const sortBy = filters.sortBy && columns.some((c) => c.key === filters.sortBy) ? filters.sortBy : undefined;
  if (sortBy) {
    const dir = filters.sortDir === 'asc' ? 1 : -1;
    rows = [...rows].sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }
  const totalRows = rows.length;
  const offset = Math.max(0, Math.min(filters.offset ?? 0, totalRows));
  const limit = Math.max(1, Math.min(1000, filters.limit ?? 200));
  const page = rows.slice(offset, offset + limit);

  let comparison: ReportResult['comparison'] = null;
  const currentValue = totalRows ? round(rows.reduce((s, r) => s + (Number(r[meta.valueField]) || 0), 0), 2) : null;
  if (filters.compareFrom || filters.compareTo) {
    const pred = (r: Record<string, unknown>, from?: string, to?: string) => {
      if (!from && !to) return true;
      return dateKeys.some((k) => {
        const v = r[k];
        if (typeof v !== 'string') return false;
        return (!from || v >= from) && (!to || v <= to);
      });
    };
    const allRows = categoryRows(filters.category, deps.facts, deps.inventory, deps.procurement, deps.financial, deps.leakage, deps.kpis);
    const previousRows = allRows.filter((r) => pred(r, filters.compareFrom, filters.compareTo));
    const previousValue = previousRows.length ? round(previousRows.reduce((s, r) => s + (Number(r[meta.valueField]) || 0), 0), 2) : null;
    const delta = currentValue !== null && previousValue !== null ? round(currentValue - previousValue, 2) : null;
    comparison = {
      applied: true,
      ...(filters.compareFrom ? { from: filters.compareFrom } : {}),
      ...(filters.compareTo ? { to: filters.compareTo } : {}),
      currentValue, previousValue, delta,
      deltaPct: delta !== null && previousValue ? round((delta / Math.abs(previousValue)) * 100, 2) : null,
      metric: meta.valueLabel,
    };
  }

  return {
    category: filters.category,
    generatedAt: new Date().toISOString(),
    columns,
    rows: page,
    totalRows,
    returnedRows: page.length,
    period: { from: filters.from ?? deps.facts.period.from, to: filters.to ?? deps.facts.period.to },
    comparison,
    provenance: { entitySets: meta.entitySets, formulas: [meta.formula] },
  };
}

export async function exportReportExcel(report: ReportResult, title: string): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Touch El-Zanouki Business Intelligence';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(title.slice(0, 28) || 'Report');
  sheet.columns = report.columns.map((c) => ({ header: c.label, key: c.key, width: Math.max(14, Math.min(38, c.key.length + 10)) }));
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  for (const row of report.rows) {
    const values: Record<string, unknown> = {};
    for (const col of report.columns) values[col.key] = safeCell(row[col.key]);
    sheet.addRow(values);
  }
  const meta = workbook.addWorksheet('Provenance');
  meta.columns = [{ header: 'Field', key: 'field', width: 26 }, { header: 'Value', key: 'value', width: 110 }];
  meta.addRow({ field: 'Report', value: title });
  meta.addRow({ field: 'Generated at', value: report.generatedAt });
  meta.addRow({ field: 'Category', value: report.category });
  meta.addRow({ field: 'Rows', value: report.totalRows });
  meta.addRow({ field: 'Period', value: `${report.period.from} .. ${report.period.to}` });
  meta.addRow({ field: 'Source entities', value: report.provenance.entitySets.join(', ') });
  meta.addRow({ field: 'Formulas', value: report.provenance.formulas.join(' | ') });
  if (report.comparison) {
    meta.addRow({ field: 'Comparison', value: `${report.comparison.currentValue} vs ${report.comparison.previousValue} (${report.comparison.deltaPct}%)` });
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export function exportReportPdf(report: ReportResult, title: string): Buffer {
  const columns: PdfColumn[] = report.columns.map((c) => ({ header: c.label, key: c.key, width: Math.max(70, c.label.length * 6 + 20) }));
  const rows = report.rows.map((r) => Object.fromEntries(report.columns.map((c) => [c.key, String(safeCell(r[c.key]) ?? '')])));
  return buildPdfReport({
    title,
    subtitle: `Category: ${report.category} | ${report.totalRows} rows | Period ${report.period.from} .. ${report.period.to}`,
    generatedAt: report.generatedAt,
    columns,
    rows,
    notes: [`Source entities: ${report.provenance.entitySets.join(', ')}`, ...report.provenance.formulas],
  });
}
