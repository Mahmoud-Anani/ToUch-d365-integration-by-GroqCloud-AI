export type LeakageSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type LeakageCategory =
  | 'profit-margin-deterioration'
  | 'unusual-purchase-cost-increase'
  | 'high-revenue-low-profit-customer'
  | 'production-cost-variance'
  | 'financially-inefficient-inventory';

export type MetricState = 'actual' | 'estimated' | 'unavailable';

export interface MoneyValue {
  amount: number | null;
  currency: string | null;
  state: MetricState;
  note?: string;
}

export interface SourceRecordRef {
  entitySet: string;
  key: Record<string, unknown>;
  label?: string;
  fields?: Record<string, unknown>;
}

export interface LeakageIssue {
  issueId: string;
  category: LeakageCategory;
  title: string;
  affected: {
    type: 'product' | 'customer' | 'supplier' | 'order' | 'inventory';
    id: string;
    name?: string;
  };
  currentValue: number | null;
  previousOrBenchmarkValue: number | null;
  financialImpact: MoneyValue;
  percentageVariance: number | null;
  severity: LeakageSeverity;
  explanation: string;
  sourceRecords: SourceRecordRef[];
  detectedAt: string;
  metrics: Record<string, MoneyValue | number | string | boolean | null>;
}

export interface LeakageSectionResult<TDetail = Record<string, unknown>> {
  id: LeakageCategory;
  title: string;
  status: 'ok' | 'partial' | 'unavailable';
  available: boolean;
  summary: {
    issueCount: number;
    totalExposure: MoneyValue;
    highRiskCount: number;
  };
  issues: LeakageIssue[];
  details: TDetail[];
  dataSources: Array<{ entitySet: string; fields: string[]; status: 'used' | 'missing' | 'partial'; note?: string }>;
  limitations: string[];
}

export interface FinancialLeakageFilters {
  dateFrom?: string;
  dateTo?: string;
  compareDateFrom?: string;
  compareDateTo?: string;
  company?: string;
}

export interface FinancialLeakageDashboard {
  generatedAt: string;
  readOnly: true;
  deterministic: true;
  aiAvailableForExplanation: boolean;
  filters: FinancialLeakageFilters;
  kpis: {
    totalIdentifiedExposure: MoneyValue;
    issueCount: number;
    highRiskIssueCount: number;
    decliningMarginProducts: number;
    unusualPurchaseCostIncreases: number;
    lowProfitCustomers: number;
    productionCostOverruns: number;
    inefficientInventoryItems: number;
  };
  sections: {
    marginDeterioration: LeakageSectionResult;
    purchaseCostIncreases: LeakageSectionResult;
    highRevenueLowProfitCustomers: LeakageSectionResult;
    productionCostVariance: LeakageSectionResult;
    inefficientInventory: LeakageSectionResult;
  };
  issues: LeakageIssue[];
  limitations: string[];
  sourceTrace: Array<{ issueId: string; category: LeakageCategory; sourceRecords: SourceRecordRef[] }>;
}

export interface FinancialLeakageThresholds {
  marginDropWarningPct: number;
  marginDropHighPct: number;
  marginDropCriticalPct: number;
  lowMarginWarningPct: number;
  negativeMarginSeverity: LeakageSeverity;
  purchaseIncreaseWarningPct: number;
  purchaseIncreaseHighPct: number;
  purchaseIncreaseCriticalPct: number;
  customerLowMarginWarningPct: number;
  customerLowMarginHighPct: number;
  customerLowMarginCriticalPct: number;
  customerMinRevenue: number;
  productionVarianceWarningPct: number;
  productionVarianceHighPct: number;
  productionVarianceCriticalPct: number;
  inventorySlowDays: number;
  inventoryExposureWarning: number;
  inventoryExposureHigh: number;
  inventoryExposureCritical: number;
}
