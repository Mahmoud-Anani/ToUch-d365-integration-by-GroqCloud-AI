import type {
  D365Response,
  ErpDataProvider,
  ODataRequestDiagnostic,
  PageScan,
  PageScanOptions,
  ProviderConnectionTest,
} from '../d365/client';
import { findStagingAlias } from './aliases';
import { ValidationError } from '../errors';
import type { Logger } from '../logger';
import type { MetadataCatalogData } from '../metadata/types';
import type { StagingFileDiagnostic, StagingStore } from './staging-store';

const ENTITY_SET_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,199}$/;

export interface StagingClientOptions {
  baseUrl?: string;
  logger?: Logger;
}

function toParams(params: Record<string, string> | URLSearchParams): Record<string, string> {
  if (params instanceof URLSearchParams) return Object.fromEntries(params.entries());
  return { ...params };
}

/**
 * OData-compatible read client backed entirely by the local staging snapshot.
 * Returns the same response shapes as the live D365 client so all downstream
 * services run unmodified.
 */
export class StagingJsonProvider implements ErpDataProvider {
  private readonly baseUrl: string;
  private readonly dataRootValue = 'staging://data';

  constructor(
    private readonly store: StagingStore,
    options: StagingClientOptions = {},
  ) {
    this.baseUrl = options.baseUrl ?? 'staging://local';
  }

  get dataRoot(): string {
    return this.dataRootValue;
  }

  get origin(): string {
    return this.baseUrl;
  }

  /** Direct catalog access avoids serialising staging schemas through CSDL XML. */
  async getCatalogData(): Promise<MetadataCatalogData> {
    return this.store.getCatalogData(this.baseUrl);
  }

  async testConnection(): Promise<ProviderConnectionTest> {
    const started = Date.now();
    const status = this.status();
    return {
      ok: status.available,
      mode: 'staging',
      message: status.available
        ? `Local staging snapshot available (${status.entityCount} entity files, ${status.indexedEntityCount} indexed).`
        : (status.reason ?? 'No readable staging entity files were found.'),
      latencyMs: Date.now() - started,
    };
  }

  get entitySets(): string[] {
    return this.store.entitySets;
  }

  get available(): boolean {
    return this.store.entitySets.length > 0;
  }

  status(): {
    available: boolean;
    entityCount: number;
    indexedEntityCount: number;
    totalRows: number;
    lastIndexedAt?: string;
    reason?: string;
    diagnostics: readonly StagingFileDiagnostic[];
  } {
    const indexed = this.store.entitySets
      .map((entitySet) => this.store.getInfo(entitySet))
      .filter((info): info is NonNullable<typeof info> => Boolean(info));
    const last = indexed
      .map((info) => info.ingestedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .pop();
    const diagnostics = this.store.diagnostics;
    const problemFiles = diagnostics.filter((item) => item.status !== 'ok' && item.status !== 'empty');
    const statusReason = !this.available
      ? 'No readable staging entity files were found.'
      : problemFiles.length > 0
        ? `${problemFiles.length} staging file(s) could not be read: ${problemFiles.slice(0, 3).map((item) => `${item.file} (${item.reason ?? item.status})`).join('; ')}`
        : undefined;
    return {
      available: this.available,
      entityCount: this.store.entitySets.length,
      indexedEntityCount: indexed.length,
      totalRows: indexed.reduce((sum, info) => sum + info.rowCount, 0),
      ...(last ? { lastIndexedAt: last } : {}),
      ...(statusReason ? { reason: statusReason } : {}),
      diagnostics,
    };
  }

  validateEntitySet(entitySet: string): string {
    if (!ENTITY_SET_PATTERN.test(entitySet)) {
      throw new ValidationError('Invalid staging entity set name.');
    }
    const alias = findStagingAlias(entitySet);
    if (!this.store.hasEntity(alias?.target ?? entitySet)) {
      throw new ValidationError(`Entity set "${entitySet}" is not present in the staging snapshot.`);
    }
    return entitySet;
  }

  async getServiceDocument(): Promise<string[]> {
    return this.store.entitySets;
  }

  async getMetadataXml(): Promise<string> {
    throw new ValidationError('Staging metadata is served as a catalog directly; CSDL XML is not used.');
  }

  async getEntity<T = Record<string, unknown>>(
    entitySet: string,
    params: Record<string, string> | URLSearchParams,
    options: { signal?: AbortSignal } = {},
  ): Promise<D365Response<T>> {
    this.validateEntitySet(entitySet);
    const query = toParams(params);
    const result = await this.store.query(entitySet, query, options.signal);
    const search = new URLSearchParams(query).toString();
    const payload = {
      value: result.rows,
      ...(result.totalMatches !== undefined ? { '@odata.count': result.totalMatches } : {}),
    };
    return {
      data: payload as T,
      status: 200,
      url: `${this.dataRootValue}/${entitySet}${search ? `?${search}` : ''}`,
      count: result.totalMatches,
    };
  }

  async getAbsolute<T = Record<string, unknown>>(
    rawUrl: string,
    options: { signal?: AbortSignal } = {},
  ): Promise<D365Response<T>> {
    const url = this.validateUrl(rawUrl);
    const match = /\/([A-Za-z][A-Za-z0-9_]{0,199})$/.exec(url.pathname.replace(/\/+$/, ''));
    if (!match) throw new ValidationError('Invalid staging request URL.');
    const params: Record<string, string> = {};
    for (const [key, value] of url.searchParams.entries()) params[key] = value;
    return this.getEntity<T>(match[1] as string, params, options);
  }

  async fetchAllPages(
    entitySet: string,
    params: Record<string, string>,
    options: PageScanOptions,
  ): Promise<PageScan> {
    this.validateEntitySet(entitySet);
    const query: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
      if (key !== '$top' && key !== '$skip') query[key] = value;
    }
    query.$count = 'true';
    const result = await this.store.query(entitySet, query, options.signal);
    const maxRows = Math.max(1, options.maxRows);
    const rows = result.rows.slice(0, maxRows);
    const totalMatches = result.totalMatches;
    const complete = totalMatches !== undefined
      ? result.rows.length <= maxRows
      : result.rows.length < maxRows;
    const pages = Math.max(1, Math.ceil(rows.length / Math.max(1, options.pageSize)));
    const requests: ODataRequestDiagnostic[] = [{
      url: `${this.dataRootValue}/${entitySet}?${new URLSearchParams(query).toString()}`,
      status: 200,
      rows: rows.length,
      page: 1,
    }];
    return {
      rows,
      complete,
      totalMatches,
      pages,
      scanned: rows.length,
      requests,
    };
  }

  async count(entitySet: string, filter?: string, signal?: AbortSignal): Promise<number> {
    this.validateEntitySet(entitySet);
    return this.store.count(entitySet, filter, signal);
  }

  validateUrl(rawUrl: string): URL {
    let url: URL;
    try {
      url = new URL(rawUrl, `${this.dataRootValue}/`);
    } catch {
      throw new ValidationError('Invalid staging pagination URL.');
    }
    if (url.protocol !== 'staging:' || !url.pathname.startsWith('/data/')) {
      throw new ValidationError('Invalid staging pagination URL.');
    }
    if (url.username || url.password) {
      throw new ValidationError('Invalid staging pagination URL.');
    }
    return url;
  }
}

/** Backwards-compatible name for the local staging JSON provider implementation. */
export { StagingJsonProvider as StagingClient };
