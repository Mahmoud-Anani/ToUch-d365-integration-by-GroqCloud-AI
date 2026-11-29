import { describe, expect, it, vi } from 'vitest';
import { FinancialLeakageService } from '../src/financial-leakage/service';
import { createConfig } from '../src/config';

function makeCatalog(entities: any[]) {
  const by = new Map(entities.map((e) => [e.entitySet.toLowerCase(), e]));
  return {
    getEntity: (name: string) => by.get(String(name).toLowerCase()),
  } as any;
}

function entity(entitySet: string, keys: string[], props: Array<[string, string, boolean?, boolean?]>) {
  return {
    entitySet,
    entityType: `NS.${entitySet}`,
    keys,
    metadataAvailable: true,
    properties: props.map(([name, type, isKey = false, nullable = true]) => ({ name, type, nullable, isKey })),
  };
}

describe('FinancialLeakageService', () => {
  it('returns unavailable/limited result when cost field missing for margin detection', async () => {
    const config = createConfig({ NODE_ENV: 'test', D365_BASE_URL: 'https://example.operations.dynamics.com' } as any);
    const catalog = makeCatalog([
      entity('SalesInvoiceLines', ['InvoiceNumber','LineCreationSequenceNumber','dataAreaId','InvoiceDate'], [['dataAreaId','Edm.String',true,false],['InvoiceNumber','Edm.String',true,false],['LineCreationSequenceNumber','Edm.Int32',true,false],['InvoiceDate','Edm.DateTimeOffset',true,false],['ItemNumber','Edm.String'],['LineAmount','Edm.Decimal'],['CurrencyCode','Edm.String']]),
      entity('PurchaseOrderLinesV2', ['dataAreaId','PurchaseOrderNumber','LineNumber'], [['dataAreaId','Edm.String',true,false],['PurchaseOrderNumber','Edm.String',true,false],['LineNumber','Edm.Int64',true,false],['ItemNumber','Edm.String'],['PurchasePrice','Edm.Decimal'],['OrderedPurchaseQuantity','Edm.Decimal'],['CurrencyCode','Edm.String'],['ConfirmedDeliveryDate','Edm.DateTimeOffset']]),
      entity('SalesInvoiceHeadersV2', ['InvoiceNumber','InvoiceDate','dataAreaId'], [['dataAreaId','Edm.String',true,false],['InvoiceNumber','Edm.String',true,false],['InvoiceDate','Edm.DateTimeOffset',true,false],['InvoiceCustomerAccountNumber','Edm.String'],['CurrencyCode','Edm.String']]),
    ]);
    const metadata = { getCatalog: vi.fn(async () => catalog) } as any;
    const queryBuilder = { validate: vi.fn(async (q: any) => q), toScanParams: vi.fn((q: any) => q) } as any;
    const client = { fetchAllPages: vi.fn(async () => ({ rows: [], complete: true, scanned: 0, totalMatches: 0 })) } as any;
    const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() } as any;
    const svc = new FinancialLeakageService({ client, metadata, queryBuilder, config, logger });
    const res = await svc.dashboard({ dateFrom: '2026-01-01', dateTo: '2026-01-31', compareDateFrom: '2025-12-01', compareDateTo: '2025-12-31' });
    expect(res.readOnly).toBe(true);
    expect(res.deterministic).toBe(true);
    expect(res.sections.marginDeterioration.available).toBe(false);
    expect(res.sections.marginDeterioration.limitations.join(' ')).toMatch(/cost/i);
  });

  it('detects purchase cost increase deterministically', async () => {
    const config = createConfig({ NODE_ENV: 'test', D365_BASE_URL: 'https://example.operations.dynamics.com' } as any);
    const catalog = makeCatalog([
      entity('PurchaseOrderLinesV2', ['dataAreaId','PurchaseOrderNumber','LineNumber'], [['dataAreaId','Edm.String',true,false],['PurchaseOrderNumber','Edm.String',true,false],['LineNumber','Edm.Int64',true,false],['ItemNumber','Edm.String'],['PurchasePrice','Edm.Decimal'],['OrderedPurchaseQuantity','Edm.Decimal'],['CurrencyCode','Edm.String'],['ConfirmedDeliveryDate','Edm.DateTimeOffset']]),
      entity('PurchaseOrderHeadersV2', ['dataAreaId','PurchaseOrderNumber'], [['dataAreaId','Edm.String',true,false],['PurchaseOrderNumber','Edm.String',true,false],['OrderVendorAccountNumber','Edm.String']]),
      entity('SalesInvoiceLines', ['InvoiceNumber','LineCreationSequenceNumber','dataAreaId','InvoiceDate'], [['dataAreaId','Edm.String',true,false],['InvoiceNumber','Edm.String',true,false],['LineCreationSequenceNumber','Edm.Int32',true,false],['InvoiceDate','Edm.DateTimeOffset',true,false],['ItemNumber','Edm.String'],['LineAmount','Edm.Decimal'],['CurrencyCode','Edm.String'],['CostAmount','Edm.Decimal']]),
      entity('SalesInvoiceHeadersV2', ['InvoiceNumber','InvoiceDate','dataAreaId'], [['dataAreaId','Edm.String',true,false],['InvoiceNumber','Edm.String',true,false],['InvoiceDate','Edm.DateTimeOffset',true,false],['InvoiceCustomerAccountNumber','Edm.String'],['CurrencyCode','Edm.String']]),
      entity('CustomersV3', ['dataAreaId','CustomerAccount'], [['dataAreaId','Edm.String',true,false],['CustomerAccount','Edm.String',true,false],['OrganizationName','Edm.String']]),
      entity('WarehousesOnHandV2', ['dataAreaId','ItemNumber'], [['dataAreaId','Edm.String',true,false],['ItemNumber','Edm.String',true,false],['OnHandQuantity','Edm.Decimal']]),
      entity('ReleasedProductsV2', ['dataAreaId','ItemNumber'], [['dataAreaId','Edm.String',true,false],['ItemNumber','Edm.String',true,false],['UnitCost','Edm.Decimal']]),
    ]);
    const metadata = { getCatalog: vi.fn(async () => catalog) } as any;
    const queryBuilder = { validate: vi.fn(async (q: any) => q), toScanParams: vi.fn((q: any) => q) } as any;
    const client = { fetchAllPages: vi.fn(async (entitySet: string, query: any) => {
      if (entitySet === 'PurchaseOrderLinesV2' && String(query.filter).includes('2026-01')) {
        return { rows: [{ dataAreaId:'USMF', PurchaseOrderNumber:'PO1', LineNumber:1, ItemNumber:'I1', PurchasePrice:120, OrderedPurchaseQuantity:10, CurrencyCode:'USD', ConfirmedDeliveryDate:'2026-01-10T00:00:00Z' }], complete: true, scanned: 1, totalMatches: 1 };
      }
      if (entitySet === 'PurchaseOrderLinesV2' && String(query.filter).includes('2025-12')) {
        return { rows: [{ dataAreaId:'USMF', PurchaseOrderNumber:'PO0', LineNumber:1, ItemNumber:'I1', PurchasePrice:100, OrderedPurchaseQuantity:10, CurrencyCode:'USD', ConfirmedDeliveryDate:'2025-12-10T00:00:00Z' }], complete: true, scanned: 1, totalMatches: 1 };
      }
      if (entitySet === 'PurchaseOrderHeadersV2') {
        return { rows: [{ dataAreaId:'USMF', PurchaseOrderNumber:'PO1', OrderVendorAccountNumber:'V1' },{ dataAreaId:'USMF', PurchaseOrderNumber:'PO0', OrderVendorAccountNumber:'V1' }], complete: true, scanned: 2, totalMatches: 2 };
      }
      return { rows: [], complete: true, scanned: 0, totalMatches: 0 };
    }) } as any;
    const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() } as any;
    const svc = new FinancialLeakageService({ client, metadata, queryBuilder, config, logger });
    const res = await svc.dashboard({ dateFrom: '2026-01-01', dateTo: '2026-01-31', compareDateFrom: '2025-12-01', compareDateTo: '2025-12-31' });
    expect(res.sections.purchaseCostIncreases.issues.length).toBe(1);
    expect(res.sections.purchaseCostIncreases.issues[0].percentageVariance).toBe(20);
    expect(res.sections.purchaseCostIncreases.issues[0].financialImpact.amount).toBe(200);
  });
});
