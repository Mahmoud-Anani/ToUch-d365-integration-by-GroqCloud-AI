import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { MetadataError } from '../errors';
import { activeDataSourceMode } from '../data-source/router';
import type { DataSourceMode } from '../config';
import type { Logger } from '../logger';
import type { ErpReadClient } from '../d365/client';
import { MetadataCatalog } from './catalog';
import { resolveBusinessEntities, type BusinessResolution } from './business';
import { parseCsdlMetadata } from './parser';
import type { EntityMetadata, EntitySearchResult, MetadataCatalogData, RelatedEntity } from './types';

export interface MetadataServiceOptions {
  cacheTtlMs: number;
  cacheDir: string;
  maxBytes: number;
  baseUrl: string;
  logger?: Logger;
  initialCatalog?: MetadataCatalogData;
  defaultMode?: DataSourceMode;
}

export interface MetadataStatus {
  loaded: boolean;
  entityCount: number;
  queryableEntityCount: number;
  advertisedEntitySetCount?: number;
  fetchedAt?: string;
  ageSeconds?: number;
  stale: boolean;
  source?: 'memory' | 'disk' | 'network' | 'initial' | 'staging';
  lastError?: string;
  warnings: string[];
  dataSourceMode?: DataSourceMode;
}

interface CatalogState {
  catalog?: MetadataCatalog;
  loadedAt: number;
  source?: 'memory' | 'disk' | 'network' | 'initial' | 'staging';
  stale: boolean;
  lastError?: string;
  loadPromise?: Promise<MetadataCatalog>;
}

export class MetadataService {
  private readonly options: MetadataServiceOptions;
  private readonly cacheFile: string;
  private readonly states = new Map<DataSourceMode, CatalogState>();

  constructor(private readonly client: ErpReadClient, options: MetadataServiceOptions) {
    this.options = options;
    this.cacheFile = path.join(options.cacheDir, 'metadata-cache.json');
    if (options.initialCatalog) {
      this.states.set('live', {
        catalog: new MetadataCatalog(options.initialCatalog),
        loadedAt: options.initialCatalog.fetchedAt,
        source: 'initial',
        stale: false,
      });
    }
  }

  private get mode(): DataSourceMode {
    return activeDataSourceMode() ?? this.options.defaultMode ?? 'live';
  }

  private state(): CatalogState {
    let state = this.states.get(this.mode);
    if (!state) {
      state = { loadedAt: 0, stale: false };
      this.states.set(this.mode, state);
    }
    return state;
  }

  getCatalogSync(): MetadataCatalog | undefined {
    return this.state().catalog;
  }

  setCatalogData(
    data: MetadataCatalogData,
    source: 'initial' | 'disk' | 'network' | 'staging' = 'initial',
  ): void {
    const state = this.state();
    state.catalog = new MetadataCatalog(data);
    state.loadedAt = data.fetchedAt;
    state.source = source;
    state.stale = false;
    state.lastError = undefined;
  }

  /**
   * Returns the catalog for the active data source, refreshing it when the TTL
   * expires. If a refresh fails but a cached catalog exists, the stale catalog
   * is used and flagged; otherwise a MetadataError is thrown.
   */
  async getCatalog(options: { forceRefresh?: boolean } = {}): Promise<MetadataCatalog> {
    const state = this.state();
    const now = Date.now();
    const fresh =
      state.catalog !== undefined &&
      (this.options.cacheTtlMs <= 0 ? false : now - state.loadedAt < this.options.cacheTtlMs);

    if (!options.forceRefresh && fresh && state.catalog) {
      return state.catalog;
    }

    if (state.loadPromise) return state.loadPromise;

    state.loadPromise = this.load(state, options.forceRefresh === true).finally(() => {
      state.loadPromise = undefined;
    });
    return state.loadPromise;
  }

  async refresh(): Promise<MetadataStatus> {
    await this.getCatalog({ forceRefresh: true });
    return this.status();
  }

  async search(term: string, limit = 10): Promise<EntitySearchResult[]> {
    const catalog = await this.getCatalog();
    return catalog.search(term, limit);
  }

  async getEntity(name: string): Promise<EntityMetadata | undefined> {
    const catalog = await this.getCatalog();
    return catalog.getEntity(name);
  }

  /**
   * Business-domain discovery over the verified catalog. Combines the existing
   * metadata search with Arabic/English terminology signals so callers can find
   * the right fact entity without hardcoding entity names.
   */
  async resolveBusiness(question: string, limit = 8): Promise<BusinessResolution> {
    const catalog = await this.getCatalog();
    const searchResults = catalog.search(question, 25);
    return resolveBusinessEntities(catalog.data, question, { limit, searchResults });
  }

  async getSchema(
    entityName: string,
    options: { fieldContains?: string; maxFields: number },
  ): Promise<ReturnType<MetadataCatalog['getSchema']>> {
    const catalog = await this.getCatalog();
    return catalog.getSchema(entityName, options);
  }

  async getRelated(
    entityName: string,
    limit = 40,
  ): Promise<{ entity: EntityMetadata; related: RelatedEntity[] } | undefined> {
    const catalog = await this.getCatalog();
    return catalog.getRelated(entityName, limit);
  }

  status(): MetadataStatus {
    const state = this.state();
    const catalog = state.catalog;
    const data = catalog?.data;
    return {
      loaded: Boolean(catalog),
      entityCount: catalog?.entityCount ?? 0,
      queryableEntityCount: catalog?.queryableEntityCount ?? 0,
      ...(data ? { advertisedEntitySetCount: data.advertisedEntitySetCount } : {}),
      ...(data ? { fetchedAt: new Date(data.fetchedAt).toISOString() } : {}),
      ...(data ? { ageSeconds: Math.max(0, Math.round((Date.now() - data.fetchedAt) / 1_000)) } : {}),
      stale: state.stale,
      ...(state.source ? { source: state.source } : {}),
      ...(state.lastError ? { lastError: state.lastError } : {}),
      dataSourceMode: this.mode,
      warnings: data?.warnings ?? [],
    };
  }

  private async load(state: CatalogState, forceRefresh: boolean): Promise<MetadataCatalog> {
    const mode = this.mode;
    const disk = state.catalog ? undefined : this.tryLoadDiskCache(mode);
    const cachedCatalog = state.catalog ?? disk?.catalog;
    const cachedLoadedAt = state.catalog ? state.loadedAt : (disk?.loadedAt ?? 0);
    const cachedSource = state.catalog ? (state.source ?? 'memory') : (disk?.source ?? 'disk');
    const cacheUsable =
      cachedCatalog !== undefined &&
      (this.options.cacheTtlMs <= 0 ? false : Date.now() - cachedLoadedAt < this.options.cacheTtlMs);

    if (!forceRefresh && cacheUsable && cachedCatalog) {
      state.catalog = cachedCatalog;
      state.loadedAt = cachedLoadedAt;
      state.source = cachedSource;
      state.stale = false;
      return cachedCatalog;
    }

    try {
      const fresh = await this.fetchCatalog(mode);
      state.catalog = fresh;
      state.loadedAt = fresh.data.fetchedAt;
      state.source = mode === 'staging' ? 'staging' : 'network';
      state.stale = false;
      state.lastError = undefined;
      if (mode === 'live') this.persist(fresh.data);
      return fresh;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown metadata error';
      state.lastError = message;
      if (cachedCatalog) {
        state.catalog = cachedCatalog;
        state.loadedAt = cachedLoadedAt;
        state.source = cachedSource;
        state.stale = true;
        this.options.logger?.warn('Metadata refresh failed; serving stale catalog', {
          mode,
          error: error instanceof Error ? error.name : 'UnknownError',
          ageSeconds: Math.round((Date.now() - cachedLoadedAt) / 1_000),
        });
        return cachedCatalog;
      }
      this.options.logger?.error('Metadata load failed and no cache is available', {
        mode,
        error: error instanceof Error ? error.name : 'UnknownError',
      });
      throw error;
    }
  }

  private async fetchCatalog(mode: DataSourceMode): Promise<MetadataCatalog> {
    const started = Date.now();
    if (mode === 'staging') {
      if (typeof this.client.getCatalogData !== 'function') {
        throw new MetadataError('The active staging provider does not expose a metadata catalog.');
      }
      const data = await this.client.getCatalogData();
      const catalog = new MetadataCatalog(data);
      this.options.logger?.info('Staging metadata catalog loaded', {
        entitySets: catalog.entityCount,
        durationMs: Date.now() - started,
      });
      return catalog;
    }

    this.options.logger?.info('Loading D365 metadata catalog');
    const advertised = await this.client.getServiceDocument();
    const xml = await this.client.getMetadataXml(this.options.maxBytes);
    const data = parseCsdlMetadata(xml, {
      baseUrl: this.options.baseUrl,
      fetchedAt: Date.now(),
      advertisedEntitySets: advertised,
    });
    const catalog = new MetadataCatalog(data);
    this.options.logger?.info('D365 metadata catalog loaded', {
      entitySets: catalog.entityCount,
      queryable: catalog.queryableEntityCount,
      advertised: advertised.length,
      bytes: xml.length,
      durationMs: Date.now() - started,
      warnings: data.warnings.length,
    });
    return catalog;
  }

  private tryLoadDiskCache(mode: DataSourceMode): { catalog: MetadataCatalog; source: 'disk'; loadedAt: number } | undefined {
    if (mode !== 'live' || !existsSync(this.cacheFile)) return undefined;
    try {
      const stats = statSync(this.cacheFile);
      if (stats.size > 250 * 1024 * 1024) {
        this.options.logger?.warn('Metadata cache file is too large; ignoring it');
        return undefined;
      }
      const raw = readFileSync(this.cacheFile, 'utf8');
      const data = JSON.parse(raw) as MetadataCatalogData;
      if (
        !data ||
        data.schemaVersion !== 1 ||
        data.baseUrl !== this.options.baseUrl ||
        !Array.isArray(data.entities) ||
        data.entities.length === 0
      ) {
        return undefined;
      }
      const catalog = new MetadataCatalog(data);
      this.options.logger?.info('Loaded D365 metadata from disk cache', {
        entitySets: catalog.entityCount,
        ageSeconds: Math.round((Date.now() - data.fetchedAt) / 1_000),
      });
      return { catalog, source: 'disk', loadedAt: data.fetchedAt };
    } catch (error) {
      this.options.logger?.warn('Unable to read metadata cache file', {
        error: error instanceof Error ? error.name : 'UnknownError',
      });
      return undefined;
    }
  }

  private persist(data: MetadataCatalogData): void {
    try {
      mkdirSync(this.options.cacheDir, { recursive: true });
      const temp = `${this.cacheFile}.tmp-${process.pid}`;
      writeFileSync(temp, JSON.stringify(data), { encoding: 'utf8', mode: 0o600 });
      try {
        renameSync(temp, this.cacheFile);
      } catch {
        try {
          unlinkSync(this.cacheFile);
        } catch {
          // ignore
        }
        renameSync(temp, this.cacheFile);
      }
    } catch (error) {
      this.options.logger?.warn('Unable to persist metadata cache', {
        error: error instanceof Error ? error.name : 'UnknownError',
      });
    }
  }
}

export function createMetadataFromXml(
  xml: string,
  options: { baseUrl: string; advertisedEntitySets?: string[] },
): MetadataCatalogData {
  try {
    return parseCsdlMetadata(xml, options);
  } catch (error) {
    if (error instanceof MetadataError) throw error;
    throw new MetadataError('Unable to parse D365 metadata.', {
      code: 'METADATA_PARSE_ERROR',
      cause: error,
    });
  }
}
