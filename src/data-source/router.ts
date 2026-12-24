import { AsyncLocalStorage } from 'node:async_hooks';
import type { DataSourceMode } from '../config';
import type { MetadataCatalogData } from '../metadata/types';
import type {
  D365Response,
  ErpDataProvider,
  PageScan,
  PageScanOptions,
  ProviderConnectionTest,
} from '../d365/client';
import { ValidationError } from '../errors';
import type { Logger } from '../logger';
import type { StagingFileDiagnostic } from './staging-store';
import type { StagingJsonProvider } from './staging-client';

export interface DataSourceContext {
  mode: DataSourceMode;
  userId?: string;
}

const storage = new AsyncLocalStorage<DataSourceContext>();

export function runWithDataSource<T>(context: DataSourceContext, fn: () => T): T {
  return storage.run(context, fn);
}

export function dataSourceContext(): DataSourceContext | undefined {
  return storage.getStore();
}

export function activeDataSourceMode(): DataSourceMode | undefined {
  return storage.getStore()?.mode;
}

export interface DataSourceStatus {
  mode: DataSourceMode;
  defaultMode: DataSourceMode;
  readOnly: true;
  live: {
    configured: boolean;
    status: 'ready' | 'unavailable';
  };
  staging: {
    available: boolean;
    entityCount: number;
    indexedEntityCount: number;
    totalRows: number;
    lastIndexedAt?: string;
    reason?: string;
  };
  switchable: boolean;
}

export interface DataSourceRouterOptions {
  defaultMode: DataSourceMode;
  d365Configured: boolean;
  logger?: Logger;
}

/**
 * Per-request, read-only router between live D365 OData and the local staging
 * snapshot. Every ERP read path receives this router as its client, so a mode
 * switch affects dashboard, chat, analytics, leakage and intelligence together
 * without mutating any service or sending writes to either source.
 */
export class DataSourceRouter implements ErpDataProvider {
  private defaultMode: DataSourceMode;
  private readonly userModes = new Map<string, DataSourceMode>();
  private readonly listeners = new Set<(mode: DataSourceMode) => void>();
  private readonly d365Configured: boolean;

  constructor(
    private readonly live: ErpDataProvider,
    private readonly staging: StagingJsonProvider | undefined,
    options: DataSourceRouterOptions,
  ) {
    this.defaultMode = options.defaultMode;
    this.d365Configured = options.d365Configured;
    this.options = options;
  }

  private readonly options: DataSourceRouterOptions;

  get dataRoot(): string {
    return this.active.dataRoot;
  }

  get origin(): string {
    return this.active.origin;
  }

  get mode(): DataSourceMode {
    return this.resolveMode();
  }

  get default(): DataSourceMode {
    return this.defaultMode;
  }

  onModeChange(listener: (mode: DataSourceMode) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setDefaultMode(mode: DataSourceMode): void {
    this.defaultMode = mode;
    this.notify(mode);
  }

  setUserMode(userId: string, mode: DataSourceMode): void {
    this.userModes.set(userId, mode);
    this.notify(mode);
  }

  resetUserMode(userId: string): void {
    if (this.userModes.delete(userId)) this.notify(this.defaultMode);
  }

  modeForUser(userId?: string): DataSourceMode {
    const contextMode = dataSourceContext()?.mode;
    if (contextMode) return this.validateMode(contextMode, 'request');
    if (userId) {
      const userMode = this.userModes.get(userId);
      if (userMode) return this.validateMode(userMode, 'user preference');
    }
    return this.validateMode(this.defaultMode, 'default');
  }

  /** Resolves and validates the mode for an incoming request. */
  resolveMode(requested?: DataSourceMode, userId?: string): DataSourceMode {
    if (requested) return this.validateMode(requested, 'request');
    return this.modeForUser(userId);
  }

  status(userId?: string, contextMode?: DataSourceMode): DataSourceStatus {
    let mode: DataSourceMode;
    try {
      mode = contextMode
        ? this.validateMode(contextMode, 'header')
        : this.modeForUser(userId);
    } catch {
      // Keep the selector usable when the configured default is unavailable.
      mode = this.staging?.available ? 'staging' : 'live';
    }
    const stagingInfo = this.staging?.status();
    return {
      mode,
      defaultMode: this.defaultMode,
      readOnly: true,
      live: {
        configured: this.d365Configured,
        status: this.d365Configured ? 'ready' : 'unavailable',
      },
      staging: stagingInfo
        ? { ...stagingInfo, ...(stagingInfo.reason ? { reason: stagingInfo.reason } : {}) }
        : {
        available: false,
        entityCount: 0,
        indexedEntityCount: 0,
        totalRows: 0,
        reason: 'Staging snapshot directory is not available.',
      },
      switchable: Boolean(this.staging?.available),
    };
  }

  private get active(): ErpDataProvider {
    const mode = this.mode;
    if (mode === 'staging') {
      if (!this.staging) {
        throw new ValidationError(
          'Staging data is not available. Set STAGING_DATA_DIR to a directory containing staging JSON entity exports.',
        );
      }
      return this.staging;
    }
    return this.live;
  }

  private validateMode(mode: DataSourceMode, source: string): DataSourceMode {
    if (mode === 'staging' && !this.staging?.available) {
      throw new ValidationError(`Cannot use staging mode (${source}): no staging entity files are available.`);
    }
    if (mode === 'live' && !this.d365Configured) {
      throw new ValidationError(
        `Cannot use live mode (${source}): D365 is not configured. Switch to staging data or configure D365_BASE_URL and credentials.`,
      );
    }
    return mode;
  }

  private notify(mode: DataSourceMode): void {
    for (const listener of this.listeners) {
      try { listener(mode); } catch (error) {
        this.options.logger?.warn('Data source mode change listener failed', {
          error: error instanceof Error ? error.name : 'UnknownError',
        });
      }
    }
  }

  validateEntitySet(entitySet: string): string {
    return this.active.validateEntitySet(entitySet);
  }

  async getServiceDocument(): Promise<string[]> {
    return this.active.getServiceDocument();
  }

  async getMetadataXml(maxBytes: number, timeoutMs?: number): Promise<string> {
    return this.active.getMetadataXml(maxBytes, timeoutMs);
  }

  /** Routes direct catalog reads to the active provider; never falls back. */
  async getCatalogData(): Promise<MetadataCatalogData> {
    const provider = this.active;
    if (!provider.getCatalogData) {
      throw new ValidationError('The active data source does not provide a direct metadata catalog.');
    }
    return provider.getCatalogData();
  }

  async testConnection(): Promise<ProviderConnectionTest> {
    const provider = this.active;
    if (!provider.testConnection) {
      return {
        ok: true,
        mode: this.mode,
        message: 'Provider is configured; no dedicated connection probe is available.',
        latencyMs: 0,
      };
    }
    return provider.testConnection();
  }

  async getEntity<T = Record<string, unknown>>(
    entitySet: string,
    params: Record<string, string> | URLSearchParams,
    options: { signal?: AbortSignal; maxBytes?: number; timeoutMs?: number } = {},
  ): Promise<D365Response<T>> {
    return this.active.getEntity<T>(entitySet, params, options);
  }

  async getAbsolute<T = Record<string, unknown>>(
    rawUrl: string,
    options: { signal?: AbortSignal; maxBytes?: number; timeoutMs?: number } = {},
  ): Promise<D365Response<T>> {
    return this.active.getAbsolute<T>(rawUrl, options);
  }

  async fetchAllPages(
    entitySet: string,
    params: Record<string, string>,
    options: PageScanOptions,
  ): Promise<PageScan> {
    return this.active.fetchAllPages(entitySet, params, options);
  }

  async count(entitySet: string, filter?: string, signal?: AbortSignal): Promise<number | undefined> {
    return this.active.count(entitySet, filter, signal);
  }

  validateUrl(rawUrl: string): URL {
    return this.active.validateUrl(rawUrl);
  }
}
