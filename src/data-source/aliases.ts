/**
 * Explicit, auditable mappings from canonical D365 entity/field names used by
 * the analytics modules to equivalent staging snapshot exports. Only genuinely
 * equivalent fields are mapped; fields absent from the staging snapshot are
 * omitted so modules report missing evidence instead of inventing values.
 */
export interface StagingEntityAlias {
  canonical: string;
  target: string;
  /** Canonical field name -> staging field name (identity when omitted). */
  fieldMap?: Record<string, string>;
  /** Canonical fields that do not exist in the staging snapshot. */
  omitFields?: string[];
}

export const STAGING_ENTITY_ALIASES: readonly StagingEntityAlias[] = [
  { canonical: 'ProductionRouteTransactions', target: 'ProductionRouteTransactions' },
  {
    canonical: 'PurchaseOrderLinesV2',
    target: 'PurchaseOrderLines',
    omitFields: ['IsDeleted'],
  },
  {
    canonical: 'ReleasedProductsV2',
    target: 'ReleasedDistinctProducts',
    omitFields: ['CostCalculationBOMLevel'],
  },
  {
    canonical: 'SalesOrderLines',
    target: 'CDSSalesOrderLines',
    fieldMap: { LineNumber: 'LineCreationSequenceNumber' },
    omitFields: ['ItemNumber', 'FulfillmentStatus'],
  },
];

export function findStagingAlias(entitySet: string): StagingEntityAlias | undefined {
  return STAGING_ENTITY_ALIASES.find((alias) => alias.canonical === entitySet);
}

export function aliasCanonicalField(alias: StagingEntityAlias, field: string): string | undefined {
  if (alias.omitFields?.includes(field)) return undefined;
  return alias.fieldMap?.[field] ?? field;
}

export function aliasStagingField(alias: StagingEntityAlias, field: string): string {
  for (const [canonical, staging] of Object.entries(alias.fieldMap ?? {})) {
    if (staging === field) return canonical;
  }
  return field;
}
