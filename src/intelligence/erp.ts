import type { AppConfig } from '../config';
import type { ErpReadClient, PageScan } from '../d365/client';
import { ValidationError } from '../errors';
import type { Logger } from '../logger';
import type { MetadataService } from '../metadata/service';
import type { QueryBuilder } from '../query/builder';
import { activeDataSourceMode } from '../data-source/router';

export interface Dataset<T = Record<string, unknown>> {
  entitySet: string;
  rows: T[];
  fetchedAt: string;
  complete: boolean;
  totalMatches?: number;
  pages: number;
  fields: string[];
  filter?: string;
  /** Populated when the upstream entity failed; the rest of the dataset still loads. */
  error?: string;
}

export interface DatasetReadOptions {
  filter?: string;
  maxRows?: number;
  force?: boolean;
  signal?: AbortSignal;
}

interface CacheEntry {
  expiresAt: number;
  dataset: Dataset;
}

export interface ErpServiceOptions {
  client: ErpReadClient;
  metadata: MetadataService;
  queryBuilder: QueryBuilder;
  config: AppConfig;
  logger: Logger;
  cacheTtlMs?: number;
  maxConcurrentRequests?: number;
}

/**
 * Bounded, metadata-validated, cached read layer for analytical workloads.
 * Every read records freshness and completeness; failures are isolated per
 * entity so one unavailable entity never breaks an entire analysis.
 */
export class ErpDatasetService {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly cacheTtlMs: number;
  private readonly maxConcurrentRequests: number;
  private activeRequests = 0;
  private readonly waiters: Array<() => void> = [];

  constructor(private readonly options: ErpServiceOptions) {
    this.cacheTtlMs = options.cacheTtlMs ?? 5 * 60 * 1000;
    this.maxConcurrentRequests = options.maxConcurrentRequests ?? 6;
  }

  get cacheSize(): number {
    return this.cache.size;
  }

  invalidate(): void {
    this.cache.clear();
  }

  private async acquire(signal?: AbortSignal): Promise<void> {
    while (this.activeRequests >= this.maxConcurrentRequests) {
      await new Promise<void>((resolve, reject) => {
        const onSignal = () => {
          const idx = this.waiters.indexOf(waiter);
          if (idx >= 0) this.waiters.splice(idx, 1);
          reject(new Error('Request aborted while waiting for ERP query slot.'));
        };
        const waiter = () => {
          signal?.removeEventListener('abort', onSignal);
          resolve();
        };
        this.waiters.push(waiter);
        signal?.addEventListener('abort', onSignal, { once: true });
      });
    }
    this.activeRequests += 1;
  }

  private release(): void {
    this.activeRequests -= 1;
    const next = this.waiters.shift();
    if (next) next();
  }

  async read(
    entitySet: string,
    fields: readonly string[],
    options: DatasetReadOptions = {},
  ): Promise<Dataset> {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,199}$/.test(entitySet)) {
      throw new ValidationError('Invalid D365 entity set name.');
    }
    const maxRows = Math.max(1, Math.min(options.maxRows ?? this.options.config.d365.analyticsMaxRows, 100_000));
    const key = `${activeDataSourceMode() ?? 'live'}|${entitySet}|${fields.join(',')}|${options.filter ?? ''}|${maxRows}`;
    const cached = this.cache.get(key);
    if (!options.force && cached && cached.expiresAt > Date.now()) {
      return { ...cached.dataset, rows: [...cached.dataset.rows] };
    }

    let dataset: Dataset;
    await this.acquire(options.signal);
    try {
      const query = await this.options.queryBuilder.validate({
        entityName: entitySet,
        select: [...fields],
        ...(options.filter ? { filter: options.filter } : {}),
      });
      const scan: PageScan = await this.options.client.fetchAllPages(
        entitySet,
        this.options.queryBuilder.toScanParams(query),
        {
          maxRows,
          pageSize: this.options.config.d365.pageSize,
          ...(options.signal ? { signal: options.signal } : {}),
        },
      );
      dataset = {
        entitySet,
        rows: scan.rows,
        fetchedAt: new Date().toISOString(),
        complete: scan.complete,
        ...(scan.totalMatches !== undefined ? { totalMatches: scan.totalMatches } : {}),
        pages: scan.pages,
        fields: query.select,
        ...(options.filter ? { filter: options.filter } : {}),
      };
      this.cache.set(key, { expiresAt: Date.now() + this.cacheTtlMs, dataset });
      this.options.logger.debug('ERP analytical read', {
        entitySet,
        rows: scan.rows.length,
        complete: scan.complete,
        pages: scan.pages,
      });
      return { ...dataset, rows: [...dataset.rows] };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ERP read failed.';
      this.options.logger.warn('ERP analytical read failed', { entitySet, message: message.slice(0, 200) });
      // Preserve last known snapshot with an explicit stale marker rather than
      // inventing data or discarding a previously verified result.
      if (cached) {
        return {
          ...cached.dataset,
          rows: [...cached.dataset.rows],
          error: `Showing last successful snapshot; refresh failed: ${message.slice(0, 180)}`,
        };
      }
      return {
        entitySet,
        rows: [],
        fetchedAt: new Date().toISOString(),
        complete: false,
        pages: 0,
        fields: [...fields],
        ...(options.filter ? { filter: options.filter } : {}),
        error: message.slice(0, 240),
      };
    } finally {
      this.release();
    }
  }

  /** Read several entities in parallel with bounded concurrency and isolated errors. */
  async readMany(
    specs: ReadonlyArray<{ key: string; entitySet: string; fields: readonly string[]; filter?: string; maxRows?: number }>,
    options: { force?: boolean; signal?: AbortSignal } = {},
  ): Promise<Record<string, Dataset>> {
    const entries = await Promise.all(
      specs.map(async (spec) => {
        const dataset = await this.read(spec.entitySet, spec.fields, {
          ...(spec.filter ? { filter: spec.filter } : {}),
          ...(spec.maxRows !== undefined ? { maxRows: spec.maxRows } : {}),
          ...(options.force ? { force: true } : {}),
          ...(options.signal ? { signal: options.signal } : {}),
        });
        return [spec.key, dataset] as const;
      }),
    );
    return Object.fromEntries(entries);
  }
}

/** Field projections deliberately bounded to <= 25 validated fields per entity. */
export const ERP_FIELDS = {
  productionOrders: [
    'dataAreaId', 'ProductionOrderNumber', 'ProductionOrderName', 'ItemNumber', 'ProductionOrderStatus',
    'ProductionOrderRemainderStatus', 'ScheduledQuantity', 'StartedQuantity', 'RemainingReportAsFinishedQuantity',
    'EstimatedQuantity', 'ScheduledStartDate', 'ScheduledEndDate', 'DeliveryDate', 'StartedDate',
    'EndedDate', 'ReportedAsFinishedDate', 'ProductionOrderPriority', 'PlanningPriority', 'SourceBOMId',
    'SourceRouteId', 'ProductionSiteId', 'ProductionWarehouseId', 'ProductionGroupId', 'ProductionPoolId',
  ],
  productionBomLines: [
    'dataAreaId', 'ProductionOrderNumber', 'LineNumber', 'ItemNumber', 'BOMLineQuantity',
    'BOMLineQuantityDenominator', 'EstimatedBOMLineQuantity', 'StartedBOMLineQuantity',
    'RemainingBOMLineQuantity', 'EstimatedInventoryQuantity', 'StartedInventoryQuantity',
    'VariableScrapPercentage', 'ConstantScrapBOMLineQuantity', 'LineType', 'RouteOperationNumber',
    'ConsumptionSiteId', 'ConsumptionWarehouseId', 'LineRemainderStatus', 'IsFullyConsumed',
    'BOMLineUnitSymbol', 'SourceBOMId',
  ],
  productionRouteOperations: [
    'dataAreaId', 'ProductionOrderNumber', 'OperationNumber', 'OperationPriority', 'OperationId',
    'RouteGroupId', 'CostingOperationResourceId', 'ProcessTime', 'SetupTime', 'EstimatedProcessTime',
    'EstimatedSetupTime', 'EstimatedOperationQuantity', 'ProcessQuantity', 'ScrapPercentage',
    'AccumulatedScrapPercentage', 'ProcessCompletionPercentage', 'IsOperationStarted',
    'IsOperationCompleted', 'ScheduledFromDate', 'ScheduledEndDate', 'ScheduledFromTime',
    'ScheduledEndTime', 'RouteOperationSequence', 'NextOperationNumber', 'ResourceQuantity',
  ],
  productionRouteJobs: [
    'dataAreaId', 'JobId', 'ProductionOrderNumber', 'OperationNumber', 'OperationsResourceId',
    'ScheduledFromDate', 'ScheduledEndDate', 'ScheduledFromTime', 'ScheduledEndTime',
    'CalculatedJobDurationHours', 'ScheduledJobDurationHours', 'JobStatus', 'RouteJobType',
    'JobSequence', 'IsJobCancelled', 'JobProcessingPercentage', 'ActualFromDate', 'ActualEndDate',
    'ActualFromTime', 'ActualEndTime',
  ],
  productionRouteTransactions: [
    'dataAreaId', 'RecordId', 'OperationNumber', 'OperationId', 'OperationResourceId',
    'ProductionUnitId', 'RegisteredHours', 'CostAmount', 'HourlyCostCategoryRate',
    'ReportedGoodInventoryQuantity', 'ReportedErrorInventoryQuantity', 'ErrorCause',
    'RouteCostCategoryId', 'RealizedAccountingDate', 'EstimatedAccountingDate', 'IsCostAccounted',
  ],
  prodCalcTrans: [
    'dataAreaId', 'SourceKey', 'TransRefId', 'CollectRefProdId', 'TransRefType', 'CalcType',
    'Resource', 'CostGroupId', 'Qty', 'RealQty', 'RealConsump', 'CostAmount', 'RealCostAmount',
    'RealCostAdjustment', 'TransDate', 'OprNum', 'BOM', 'ConsumpType', 'UnitId',
  ],
  prodJournalBom: [
    'SourceKey', 'ProdId', 'ItemId', 'LineNum', 'OprNum', 'BOMProposal',
    'BOMConsump', 'BOMScrap', 'InventProposal', 'InventConsump', 'InventReturnFlag',
    'ErrorCause', 'TransDate', 'JournalId', 'Voucher', 'BOMUnitId',
  ],
  inventorySitesOnHand: [
    'dataAreaId', 'ItemNumber', 'ProductName', 'InventorySiteId', 'OnHandQuantity',
    'AvailableOnHandQuantity', 'ReservedOnHandQuantity', 'OnOrderQuantity',
    'OrderedQuantity', 'TotalAvailableQuantity', 'AvailableOrderedQuantity',
  ],
  inventoryOnHand: [
    'dataAreaId', 'ItemNumber', 'SiteId', 'WarehouseId', 'AvailPhysical',
    'CalculatedAvailablePhysical', 'IsWarehouseItem', 'InventoryStatus',
  ],
  purchaseOrderHeaders: [
    'dataAreaId', 'PurchaseOrderNumber', 'OrderVendorAccountNumber', 'InvoiceVendorAccountNumber',
    'CurrencyCode', 'AccountingDate', 'RequestedDeliveryDate', 'ConfirmedDeliveryDate',
    'PurchaseOrderStatus', 'DeliveryModeId', 'BuyerGroupId', 'PurchaseOrderPoolId',
  ],
  purchaseOrderLines: [
    'dataAreaId', 'PurchaseOrderNumber', 'LineNumber', 'ItemNumber', 'OrderedPurchaseQuantity',
    'PurchasePrice', 'LineAmount', 'RequestedDeliveryDate', 'ConfirmedDeliveryDate',
    'PurchaseUnitSymbol', 'ReceivingSiteId', 'ReceivingWarehouseId', 'LineDescription',
    'IsDeleted', 'PurchasePriceQuantity', 'PurchaseOrderLineStatus', 'LineDiscountAmount',
  ],
  vendPackingSlipTrans: [
    'dataAreaId', 'SourceKey', 'OrigPurchid', 'ItemId', 'Qty', 'Ordered', 'LineAmount_W',
    'PriceUnit', 'DeliveryDate', 'PurchaseLineExpectedDeliveryDate', 'PackingSlipId',
    'CurrencyCode_W', 'InventDate', 'AccountingDate', 'CancelledQty', 'RejectedQty_IN',
    'VendPackingSlipJour', 'SourceDocumentLine', 'PurchUnit', 'Name',
  ],
  vendors: [
    'dataAreaId', 'VendorAccountNumber', 'VendorOrganizationName', 'VendorGroupId',
    'CurrencyCode', 'OnHoldStatus', 'VendorLeadTime', 'DefaultPaymentTermsName',
    'VendorKnownAsName',
  ],
  releasedProducts: [
    'dataAreaId', 'ItemNumber', 'ProductNumber', 'ProductSearchName', 'ProductType',
    'ProductionType', 'ItemModelGroupId', 'SalesPrice', 'UnitCost', 'BOMUnitSymbol',
    'CarryingCostABCCode', 'MarginABCCode', 'CostCalculationBOMLevel',
  ],
  itemPrices: [
    'dataAreaId', 'ItemNumber', 'Price', 'PriceType', 'PriceQuantity', 'FromDate',
    'PriceCreatedDateTime', 'IsActive', 'CostingVersionId', 'PriceSiteId', 'ProductUnitSymbol',
  ],
  inventoryMovements: [
    'dataAreaId', 'JournalNumber', 'ItemNumber', 'InventorySiteId', 'InventoryWarehouseId',
    'InventoryQuantity', 'UnitCost', 'CostAmount', 'TransactionDate', 'JournalNameId',
    'OffsetMainAccountIdDisplayValue', 'LineNumber',
  ],
  inventoryAdjustments: [
    'dataAreaId', 'JournalNumber', 'ItemNumber', 'InventoryQuantity', 'CostAmount',
    'TransactionDate', 'UnitCost', 'LineNumber',
  ],
  qualityOrders: [
    'dataAreaId', 'QualityOrderNumber', 'ItemNumber', 'QualityOrderStatus', 'QualityOrderPolicyType',
    'InventoryQuantity', 'ProductionOrderNumber', 'PurchaseOrderNumber', 'VendorAccountNumber',
    'ValidatedDateTime', 'QualityTestGroupId', 'AcceptableQualityLevelPercentage',
    'FailedBatchDispositionCode', 'PassedBatchDispositionCode',
  ],
  resources: [
    'ResourceLegalEntityDataArea', 'ResourceId', 'ResourceName', 'PeriodId', 'MaxHoursCalendarId',
    'UseResourceRate',
  ],
  employees: [
    'PersonnelNumber', 'FirstName', 'LastName', 'Name', 'EmploymentStartDate',
    'EmploymentEndDate', 'TerminationDate', 'SeniorityDate', 'NameAlias',
  ],
  salesOrderLines: [
    'dataAreaId', 'SalesOrderNumber', 'LineNumber', 'ItemNumber', 'OrderedSalesQuantity',
    'SalesPrice', 'LineAmount', 'CurrencyCode', 'RequestedShippingDate',
    'ConfirmedShippingDate', 'SalesOrderLineStatus', 'FulfillmentStatus',
  ],
} as const;

export type ManufacturingDataset = Record<
  | 'productionOrders'
  | 'productionBomLines'
  | 'productionRouteOperations'
  | 'productionRouteJobs'
  | 'productionRouteTransactions'
  | 'prodCalcTrans'
  | 'prodJournalBom'
  | 'inventorySitesOnHand'
  | 'inventoryOnHand'
  | 'purchaseOrderHeaders'
  | 'purchaseOrderLines'
  | 'vendPackingSlipTrans'
  | 'vendors'
  | 'releasedProducts'
  | 'itemPrices'
  | 'inventoryMovements'
  | 'qualityOrders'
  | 'resources'
  | 'salesOrderLines',
  Dataset
>;

export const MANUFACTURING_ENTITY_MAP = {
  productionOrders: 'ProductionOrderHeaders',
  productionBomLines: 'ProductionOrderBillOfMaterialLines',
  productionRouteOperations: 'ProductionOrderRouteOperations',
  productionRouteJobs: 'ProductionOrderRouteJobs',
  productionRouteTransactions: 'ProductionRouteTransactions',
  prodCalcTrans: 'ProdCalcTransBiEntities',
  prodJournalBom: 'ProdJournalBomCDREntities',
  inventorySitesOnHand: 'InventorySitesOnHandV2',
  inventoryOnHand: 'InventoryOnHandForAI',
  purchaseOrderHeaders: 'PurchaseOrderHeadersV2',
  purchaseOrderLines: 'PurchaseOrderLinesV2',
  vendPackingSlipTrans: 'VendPackingSlipTransBiEntities',
  vendors: 'VendorsV2',
  releasedProducts: 'ReleasedProductsV2',
  itemPrices: 'InventItemPricesV3',
  inventoryMovements: 'InventoryMovementJournalEntriesV2',
  qualityOrders: 'QualityOrderHeadersV2',
  resources: 'ResourceSetups',
  salesOrderLines: 'SalesOrderLines',
} as const satisfies Record<keyof ManufacturingDataset, string>;

export const MANUFACTURING_READ_SPECS = Object.entries(MANUFACTURING_ENTITY_MAP).map(([key, entitySet]) => ({
  key,
  entitySet,
  fields: ERP_FIELDS[key as keyof typeof ERP_FIELDS],
}));

export async function loadManufacturingDataset(
  erp: ErpDatasetService,
  options: { force?: boolean; signal?: AbortSignal } = {},
): Promise<ManufacturingDataset> {
  const rows = await erp.readMany(MANUFACTURING_READ_SPECS, options);
  return rows as ManufacturingDataset;
}

export function num(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function nullableNum(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function str(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

/** OData JSON dates are frequently sent as "/Date(...)/" or ISO strings. */
export function dateOf(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string') {
    if (value.startsWith('/Date(')) {
      const ms = Number(value.slice(6).replace(/\).*$/, ''));
      return Number.isFinite(ms) ? new Date(ms) : null;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    // D365 uses 1900-01-01 as an unset-date sentinel.
    if (parsed.getUTCFullYear() <= 1900) return null;
    return parsed;
  }
  return null;
}

export function dateKey(value: unknown): string | null {
  const d = dateOf(value);
  return d ? d.toISOString().slice(0, 10) : null;
}

export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function datasetFreshness(datasets: Dataset[]): {
  generatedAt: string;
  lastUpdate: string;
  stale: boolean;
  entityStatus: Array<{ entitySet: string; rows: number; complete: boolean; fetchedAt: string; error?: string }>;
} {
  const timestamps = datasets.map((d) => Date.parse(d.fetchedAt)).filter(Number.isFinite);
  const lastUpdate = timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : new Date().toISOString();
  return {
    generatedAt: new Date().toISOString(),
    lastUpdate,
    stale: datasets.some((d) => Boolean(d.error)),
    entityStatus: datasets.map((d) => ({
      entitySet: d.entitySet,
      rows: d.rows.length,
      complete: d.complete,
      fetchedAt: d.fetchedAt,
      ...(d.error ? { error: d.error } : {}),
    })),
  };
}
