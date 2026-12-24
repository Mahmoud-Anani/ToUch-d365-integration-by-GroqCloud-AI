import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { aliasCanonicalField, aliasStagingField, findStagingAlias, STAGING_ENTITY_ALIASES } from './aliases';
import { ValidationError } from '../errors';
import type { Logger } from '../logger';
import { propertyKind, type EntityMetadata, type MetadataCatalogData } from '../metadata/types';

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ARRAY_MARKER = '"value":[';
const BATCH_SIZE = 2_000;
const MAX_COLUMNS = 400;
const MAX_FILTER_LENGTH = 4_000;

export interface StagingEntityInfo {
  entitySet: string;
  files: string[];
  columns: string[];
  /** EDM type per column, from cached D365 metadata or inferred from JSON values. */
  types: Record<string, string>;
  keys: string[];
  rowCount: number;
  ingestedAt?: string;
  signature?: string;
}

export interface StagingQueryResult {
  rows: Record<string, unknown>[];
  totalMatches?: number;
  columns: string[];
}

export interface StagingStoreOptions {
  dir: string;
  cacheFile: string;
  logger?: Logger;
}

interface ParsedFilter {
  sql: string;
  params: unknown[];
}

interface ColumnSpec {
  name: string;
  type: string;
  /** Physical SQLite column name when an alias remaps the canonical field. */
  sqlName?: string;
}

function quoteIdent(name: string): string {
  if (!IDENTIFIER.test(name)) {
    throw new ValidationError(`Invalid staging field name "${name}".`);
  }
  return `"${name}"`;
}

function sqlTypeFor(edmType: string | undefined): 'INTEGER' | 'REAL' | 'TEXT' {
  if (!edmType) return 'TEXT';
  const kind = propertyKind(edmType);
  if (kind === 'number') {
    const simple = edmType.replace(/^Edm\./, '');
    return ['Int16', 'Int32', 'Int64', 'Byte', 'SByte'].includes(simple) ? 'INTEGER' : 'REAL';
  }
  if (kind === 'boolean') return 'INTEGER';
  return 'TEXT';
}

function inferEdmType(value: unknown): string {
  if (typeof value === 'number') return Number.isInteger(value) ? 'Edm.Int64' : 'Edm.Decimal';
  if (typeof value === 'boolean') return 'Edm.Boolean';
  return 'Edm.String';
}

function toSqlValue(value: unknown, edmType: string | undefined): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return value;
  if (edmType && propertyKind(edmType) === 'number') {
    const n = Number(value);
    return Number.isFinite(n) ? n : value;
  }
  if (edmType && propertyKind(edmType) === 'boolean') {
    if (value === 'true') return 1;
    if (value === 'false') return 0;
  }
  return value;
}

function fromSqlValue(value: unknown, edmType: string | undefined): unknown {
  if (value === null || value === undefined) return null;
  if (edmType && propertyKind(edmType) === 'boolean') {
    if (value === 1 || value === '1') return true;
    if (value === 0 || value === '0') return false;
  }
  return value;
}

function entitySetFromFilename(filename: string): string {
  return filename
    .replace(/\.json$/i, '')
    .replace(/\.part\d+$/i, '');
}

function signatureOf(files: string[]): string {
  return files
    .map((file) => {
      const stat = statSync(file);
      return `${path.basename(file)}:${stat.size}:${Math.trunc(stat.mtimeMs)}`;
    })
    .join('|');
}

/** Parse a canonical OData $filter expression into a parameterised SQLite predicate. */
export function translateODataFilter(
  input: string,
  columns: readonly ColumnSpec[],
): ParsedFilter {
  const trimmed = input.trim();
  if (!trimmed) return { sql: '', params: [] };
  if (trimmed.length > MAX_FILTER_LENGTH) {
    throw new ValidationError('Staging filter is too long.');
  }
  const byName = new Map(columns.map((c) => [c.name.toLowerCase(), c]));
  const tokens = tokenize(trimmed);
  let index = 0;

  const peek = () => tokens[index];
  const next = () => tokens[index++];
  const expect = (value: string) => {
    const token = next();
    if (!token || String(token.value).toLowerCase() !== value.toLowerCase()) {
      throw new ValidationError(`Invalid staging filter: expected "${value}".`);
    }
  };

  const resolveColumn = (name: string): ColumnSpec => {
    const column = byName.get(name.toLowerCase());
    if (!column) throw new ValidationError(`Field "${name}" does not exist in the staging snapshot.`);
    return column;
  };

  const comparison = (column: ColumnSpec, operator: string, raw: string | number | boolean | null): string => {
    const ident = quoteIdent(column.sqlName ?? column.name);
    const kind = propertyKind(column.type);
    if (raw === null) {
      if (operator !== 'eq' && operator !== 'ne') {
        throw new ValidationError('null can only be used with eq or ne.');
      }
      return `${ident} IS ${operator === 'eq' ? '' : 'NOT '}NULL`;
    }
    if (typeof raw === 'boolean') {
      const sqlOp = operator === 'eq' ? '=' : operator === 'ne' ? '!=' : operator;
      if (kind === 'number') {
        return `${ident} ${sqlOp} ?`;
      }
      return `lower(CAST(${ident} AS TEXT)) ${sqlOp} ?`;
    }
    if (typeof raw === 'number') {
      const sqlOp = operator === 'eq' ? '=' : operator === 'ne' ? '!=' : operator;
      if (kind === 'number') return `${ident} ${sqlOp} ?`;
      return `CAST(${ident} AS REAL) ${sqlOp} ?`;
    }
    const sqlOp = operator === 'eq' ? '=' : operator === 'ne' ? '!=' : operator;
    if (kind === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      return `substr(CAST(${ident} AS TEXT), 1, 10) ${sqlOp} ?`;
    }
    if (kind === 'boolean') {
      const lowered = raw.toLowerCase();
      if (lowered === 'true' || lowered === 'false') {
        return `${ident} ${sqlOp} ?`;
      }
    }
    return `${ident} ${sqlOp} ?`;
  };

  const parsePrimary = (): string => {
    const token = peek();
    if (!token) throw new ValidationError('Invalid staging filter: unexpected end of expression.');
    if (token.kind === 'lparen') {
      next();
      const expr = parseOr();
      expect(')');
      return `(${expr})`;
    }
    if (token.kind !== 'identifier') {
      throw new ValidationError('Invalid staging filter: expected a field or function.');
    }
    const name = String(next().value);
    if (peek()?.kind === 'lparen') {
      const fn = name.toLowerCase();
      if (!['startswith', 'endswith', 'contains'].includes(fn)) {
        throw new ValidationError(`Unsupported staging filter function "${name}".`);
      }
      expect('(');
      const fieldToken = next();
      if (!fieldToken || fieldToken.kind !== 'identifier') {
        throw new ValidationError('Staging filter function requires a field name.');
      }
      const column = resolveColumn(String(fieldToken.value));
      expect(',');
      const valueToken = next();
      if (!valueToken || valueToken.kind !== 'string') {
        throw new ValidationError('Staging filter function requires a quoted string.');
      }
      expect(')');
      const ident = quoteIdent(column.sqlName ?? column.name);
      const value = String(valueToken.value);
      if (fn === 'contains') {
        return `instr(CAST(${ident} AS TEXT), ?) > 0`;
      }
      if (fn === 'startswith') {
        return `substr(CAST(${ident} AS TEXT), 1, length(?)) = ?`;
      }
      return `substr(CAST(${ident} AS TEXT), -length(?)) = ?`;
    }
    const column = resolveColumn(name);
    const opToken = next();
    if (!opToken || opToken.kind !== 'operator' || !['eq', 'ne', 'gt', 'ge', 'lt', 'le'].includes(String(opToken.value).toLowerCase())) {
      throw new ValidationError('Invalid staging filter: expected a comparison operator.');
    }
    const valueToken = next();
    if (!valueToken) throw new ValidationError('Invalid staging filter: expected a value.');
    return comparison(column, String(opToken.value).toLowerCase(), valueToken.value);
  };

  const parseNot = (): string => {
    if (peek()?.kind === 'operator' && peek()?.value === 'not') {
      next();
      return `NOT (${parseNot()})`;
    }
    return parsePrimary();
  };

  const parseAnd = (): string => {
    let left = parseNot();
    while (peek()?.kind === 'operator' && peek()?.value === 'and') {
      next();
      left = `(${left} AND ${parseNot()})`;
    }
    return left;
  };

  const parseOr = (): string => {
    let left = parseAnd();
    while (peek()?.kind === 'operator' && peek()?.value === 'or') {
      next();
      left = `(${left} OR ${parseAnd()})`;
    }
    return left;
  };

  const sql = parseOr();
  if (index < tokens.length) {
    throw new ValidationError('Invalid staging filter: unexpected trailing tokens.');
  }
  // Function predicates (startswith/endswith) bind their argument twice; rebuild
  // parameters in predicate order by walking the expression tokens.
  return { sql, params: collectParams(tokens) };
}

type FilterToken = {
  kind: 'identifier' | 'string' | 'number' | 'boolean' | 'null' | 'operator' | 'lparen' | 'rparen' | 'comma';
  value: string | number | boolean | null;
};

function tokenize(input: string): FilterToken[] {
  const tokens: FilterToken[] = [];
  let index = 0;
  while (index < input.length) {
    const char = input[index] as string;
    if (/\s/.test(char)) { index += 1; continue; }
    if (char === '(' || char === ')' || char === ',') {
      tokens.push({ kind: char === '(' ? 'lparen' : char === ')' ? 'rparen' : 'comma', value: char });
      index += 1;
      continue;
    }
    if (char === "'") {
      index += 1;
      let value = '';
      let closed = false;
      while (index < input.length) {
        if (input[index] === "'") {
          if (input[index + 1] === "'") { value += "'"; index += 2; continue; }
          index += 1;
          closed = true;
          break;
        }
        value += input[index];
        index += 1;
      }
      if (!closed) throw new ValidationError('Invalid staging filter: unterminated string.');
      tokens.push({ kind: 'string', value });
      continue;
    }
    if (char === '-' || /[0-9]/.test(char)) {
      const match = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(input.slice(index));
      if (!match) throw new ValidationError('Invalid staging filter: malformed number.');
      tokens.push({ kind: 'number', value: Number(match[0]) });
      index += match[0].length;
      continue;
    }
    const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(input.slice(index));
    if (!match) throw new ValidationError(`Invalid staging filter: unexpected character "${char}".`);
    const raw = match[0];
    const lowered = raw.toLowerCase();
    if (['eq', 'ne', 'gt', 'ge', 'lt', 'le', 'and', 'or', 'not'].includes(lowered)) {
      tokens.push({ kind: 'operator', value: lowered });
    } else if (lowered === 'true' || lowered === 'false') {
      tokens.push({ kind: 'boolean', value: lowered === 'true' });
    } else if (lowered === 'null') {
      tokens.push({ kind: 'null', value: null });
    } else {
      tokens.push({ kind: 'identifier', value: raw });
    }
    index += raw.length;
  }
  return tokens;
}

/** Builds SQL parameter values in the exact order the predicates emit them. */
function collectParams(tokens: FilterToken[]): unknown[] {
  const params: unknown[] = [];
  let index = 0;
  const skipExpr = () => {
    const token = tokens[index];
    if (!token) throw new ValidationError('Invalid staging filter.');
    if (token.kind === 'lparen') {
      index += 1;
      skipExpr();
      if (tokens[index]?.kind === 'rparen') index += 1;
      return;
    }
    if (token.kind === 'operator' && token.value === 'not') {
      index += 1;
      skipExpr();
      return;
    }
    if (token.kind === 'identifier') {
      index += 1;
      if (tokens[index]?.kind === 'lparen') {
        // Function: skip '(' field ',' value ')'
        index += 1;
        index += 1; // field
        index += 1; // comma
        const value = tokens[index];
        if (value?.kind === 'string') {
          params.push(String(value.value));
          if (['startswith', 'endswith'].includes(String(token.value).toLowerCase())) {
            params.push(String(value.value));
          }
        } else if (value?.kind === 'number' || value?.kind === 'boolean') {
          params.push(value.kind === 'boolean' ? (value.value ? 1 : 0) : value.value);
        }
        index += 1;
        if (tokens[index]?.kind === 'rparen') index += 1;
        return;
      }
      index += 1; // operator
      const value = tokens[index];
      if (value && value.kind !== 'null') {
        params.push(value.kind === 'boolean' ? (value.value ? 1 : 0) : value.value);
      }
      index += 1;
      return;
    }
    throw new ValidationError('Invalid staging filter expression.');
  };
  while (index < tokens.length) {
    const token = tokens[index];
    if (token?.kind === 'operator' && ['and', 'or'].includes(String(token.value))) {
      index += 1;
      continue;
    }
    skipExpr();
  }
  return params;
}

/**
 * Local SQLite index over `staging/*.json` OData entity exports.
 *
 * Files are large (hundreds of MB), so each entity set is ingested lazily on
 * first use and cached on disk with a file size/mtime signature. Queries are
 * translated to parameterised SQL against the indexed columns; the original
 * JSON files are never rewritten.
 */
export class StagingStore {
  private readonly db: DatabaseSync;
  private readonly filesByEntity = new Map<string, string[]>();
  private readonly signatures = new Map<string, string>();
  private readonly infos = new Map<string, StagingEntityInfo>();
  private readonly inflight = new Map<string, Promise<StagingEntityInfo>>();
  private readonly typeHints = new Map<string, EntityMetadata>();
  private hintsLoaded = false;
  private disposed = false;

  constructor(private readonly options: StagingStoreOptions) {
    mkdirSync(path.dirname(options.cacheFile), { recursive: true });
    this.db = new DatabaseSync(options.cacheFile);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA temp_store = MEMORY;
      PRAGMA cache_size = -64000;
      CREATE TABLE IF NOT EXISTS staging_entities (
        entity_set TEXT PRIMARY KEY,
        signature TEXT NOT NULL,
        columns_json TEXT NOT NULL,
        types_json TEXT NOT NULL,
        keys_json TEXT NOT NULL,
        row_count INTEGER NOT NULL,
        ingested_at TEXT NOT NULL
      );
    `);
    this.discover();
  }

  get dir(): string {
    return this.options.dir;
  }

  get entitySets(): string[] {
    return [...this.filesByEntity.keys()].sort((a, b) => a.localeCompare(b));
  }

  hasEntity(entitySet: string): boolean {
    return this.filesByEntity.has(entitySet);
  }

  /** Schema metadata for every staged entity set, using cached D365 types where available. */
  getEntityMetadata(): EntityMetadata[] {
    this.loadTypeHints();
    const real = this.entitySets.map((entitySet) => this.buildEntityMetadata(entitySet, entitySet));
    const aliases = STAGING_ENTITY_ALIASES
      .filter((alias) => alias.canonical !== alias.target && this.filesByEntity.has(alias.target))
      .map((alias) => this.buildEntityMetadata(alias.canonical, alias.target, alias.canonical));
    return [...real, ...aliases];
  }

  /** Canonical column names exposed for a real entity set or an alias. */
  getCanonicalColumns(entitySet: string): { info: StagingEntityInfo; columns: string[]; alias: ReturnType<typeof findStagingAlias> } {
    const alias = findStagingAlias(entitySet);
    const target = alias?.target ?? entitySet;
    const files = this.filesByEntity.get(target);
    if (!files) {
      throw new ValidationError(`Entity set "${entitySet}" is not present in the staging snapshot.`);
    }
    const info = this.infos.get(target);
    if (!info) {
      throw new ValidationError(`Staging entity "${target}" has not been indexed yet.`);
    }
    const columns = alias
      ? info.columns
          .map((name) => aliasStagingField(alias, name))
          .filter((name) => !alias.omitFields?.includes(name))
      : [...info.columns];
    return { info, columns, alias };
  }

  /** Builds entity schemas by reading only each file's first JSON record. */
  async getCatalogData(baseUrl: string): Promise<MetadataCatalogData> {
    for (const entitySet of this.entitySets) {
      if (this.infos.has(entitySet)) continue;
      const files = this.filesByEntity.get(entitySet) ?? [];
      const columns = files.length > 0 ? await this.readFirstRowKeys(files[0] as string) : [];
      this.infos.set(entitySet, {
        entitySet,
        files,
        columns,
        types: {},
        keys: this.typeHints.get(entitySet.toLowerCase())?.keys ?? [],
        rowCount: 0,
      });
    }
    return {
      schemaVersion: 1,
      fetchedAt: Date.now(),
      baseUrl,
      entities: this.getEntityMetadata(),
      advertisedEntitySetCount: this.entitySets.length,
      missingEntityTypes: [],
      warnings: [],
    };
  }

  private buildEntityMetadata(entitySet: string, target: string, descriptionName = target): EntityMetadata {
    const info = this.infos.get(target);
    const hint = this.typeHints.get(entitySet.toLowerCase()) ?? this.typeHints.get(target.toLowerCase());
    const types = info?.types ?? {};
    const keys = info?.keys ?? hint?.keys ?? [];
    const alias = findStagingAlias(entitySet);
    const columns = info?.columns ?? Object.keys(types);
    const properties = columns
      .map((name) => {
        const canonical = aliasStagingField(alias ?? { canonical: entitySet, target }, name);
        if (alias && (!aliasCanonicalField(alias, canonical) || aliasCanonicalField(alias, canonical) !== name)) {
          return undefined;
        }
        const type = types[name]
          ?? hint?.properties.find((p) => p.name.toLowerCase() === canonical.toLowerCase())?.type
          ?? hint?.properties.find((p) => p.name.toLowerCase() === name.toLowerCase())?.type
          ?? 'Edm.String';
        return {
          name: canonical,
          type,
          isKey: keys.some((key) => key.toLowerCase() === name.toLowerCase()),
          nullable: true,
          isCollection: false,
        };
      })
      .filter((property): property is NonNullable<typeof property> => Boolean(property));
    return {
      entitySet,
      entityType: `Microsoft.Dynamics.DataEntities.${entitySet}`,
      entityTypeShort: entitySet,
      keys: alias ? keys.map((key) => aliasStagingField(alias, key)) : keys,
      properties,
      navigationProperties: [],
      description: `Local staging snapshot of ${descriptionName} (${info?.rowCount ?? 'pending'} rows).`,
      metadataAvailable: properties.length > 0,
    };
  }

  getInfo(entitySet: string): StagingEntityInfo | undefined {
    return this.infos.get(entitySet);
  }

  async ensureReady(entitySet: string, signal?: AbortSignal): Promise<StagingEntityInfo> {
    const files = this.filesByEntity.get(entitySet);
    if (!files) {
      throw new ValidationError(`Entity set "${entitySet}" is not present in the staging snapshot.`);
    }
    this.assertNotAborted(signal);
    const currentSignature = signatureOf(files);
    const existing = this.infos.get(entitySet);
    if (existing?.signature === currentSignature) return existing;
    const inflight = this.inflight.get(entitySet);
    if (inflight) return inflight;

    const task = this.ingest(entitySet, files, currentSignature, signal)
      .finally(() => this.inflight.delete(entitySet));
    this.inflight.set(entitySet, task);
    return task;
  }

  async query(entitySet: string, params: Record<string, string>, signal?: AbortSignal): Promise<StagingQueryResult> {
    const alias = findStagingAlias(entitySet);
    const target = alias?.target ?? entitySet;
    const info = await this.ensureReady(target, signal);
    const columns = this.canonicalColumns(info, alias);
    const byName = new Map(columns.map((c) => [c.name.toLowerCase(), c]));
    const select = params.$select
      ? params.$select.split(',').map((field) => byName.get(field.trim().toLowerCase())?.name).filter((x): x is string => Boolean(x))
      : columns.map((column) => column.name);
    if (select.length === 0) {
      throw new ValidationError(`None of the requested fields exist in staging entity "${entitySet}".`);
    }
    const filter = params.$filter ? translateODataFilter(params.$filter, columns) : { sql: '', params: [] };
    const where = filter.sql ? `WHERE ${filter.sql}` : '';
    const orderBy = this.parseOrderBy(params.$orderby, byName);
    const top = this.parseLimit(params.$top, 100_000);
    const skip = this.parseLimit(params.$skip, 1_000_000);

    const selectClause = select.map((name) => quoteIdent(byName.get(name.toLowerCase())!.sqlName ?? name)).join(', ');
    const orderClause = orderBy.length > 0 ? `ORDER BY ${orderBy.join(', ')}` : 'ORDER BY rowid';
    let sql = `SELECT ${selectClause} FROM ${this.tableName(target)} ${where} ${orderClause}`;
    const bindings = [...filter.params];
    if (top !== undefined) {
      sql += ' LIMIT ? OFFSET ?';
      bindings.push(top, skip);
    } else if ((skip ?? 0) > 0) {
      sql += ' LIMIT -1 OFFSET ?';
      bindings.push(skip ?? 0);
    }

    this.assertNotAborted(signal);
    const statement = this.db.prepare(sql);
    const raw = statement.all(...(bindings as never[])) as Array<Record<string, unknown>>;
    const rows = raw.map((row) => {
      const out: Record<string, unknown> = {};
      for (const name of select) {
        const column = byName.get(name.toLowerCase())!;
        out[name] = fromSqlValue(row[column.sqlName ?? name], column.type);
      }
      return out;
    });
    let totalMatches: number | undefined;
    if (params.$count === 'true') {
      const countStatement = this.db.prepare(
        `SELECT COUNT(*) AS total FROM ${this.tableName(target)} ${where}`,
      );
      const countRow = countStatement.get(...(filter.params as never[])) as { total?: number } | undefined;
      totalMatches = typeof countRow?.total === 'number' ? countRow.total : rows.length;
    }
    return { rows, totalMatches, columns: select };
  }

  async count(entitySet: string, filter?: string, signal?: AbortSignal): Promise<number> {
    const alias = findStagingAlias(entitySet);
    const target = alias?.target ?? entitySet;
    const info = await this.ensureReady(target, signal);
    const columns = this.canonicalColumns(info, alias);
    const parsed = filter ? translateODataFilter(filter, columns) : { sql: '', params: [] };
    const where = parsed.sql ? `WHERE ${parsed.sql}` : '';
    this.assertNotAborted(signal);
    const row = this.db.prepare(
      `SELECT COUNT(*) AS total FROM ${this.tableName(target)} ${where}`,
    ).get(...(parsed.params as never[])) as { total?: number } | undefined;
    return typeof row?.total === 'number' ? row.total : 0;
  }

  private canonicalColumns(info: StagingEntityInfo, alias: ReturnType<typeof findStagingAlias>): ColumnSpec[] {
    const hint = this.typeHints.get(info.entitySet.toLowerCase());
    return info.columns
      .map((name) => {
        const canonical = aliasStagingField(alias ?? { canonical: info.entitySet, target: info.entitySet }, name);
        if (alias && aliasCanonicalField(alias, canonical) !== name) return undefined;
        return {
          name: canonical,
          sqlName: name,
          type: info.types[name]
            ?? hint?.properties.find((p) => p.name.toLowerCase() === name.toLowerCase())?.type
            ?? 'Edm.String',
        };
      })
      .filter(Boolean) as ColumnSpec[];
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    try { this.db.close(); } catch { /* ignore */ }
  }

  private async ingest(entitySet: string, files: string[], signature: string, signal?: AbortSignal): Promise<StagingEntityInfo> {
    this.loadTypeHints();
    const started = Date.now();
    const hint = this.typeHints.get(entitySet.toLowerCase());
    const columns = new Map<string, string>();
    const hintByLower = new Map((hint?.properties ?? []).map((p) => [p.name.toLowerCase(), p]));
    for (const file of files) {
      const sampleKeys = await this.readFirstRowKeys(file, signal);
      for (const key of sampleKeys) {
        const hinted = hintByLower.get(key.toLowerCase());
        columns.set(key, hinted?.type ?? 'Edm.String');
      }
      if (columns.size >= MAX_COLUMNS) break;
    }
    if (hint) {
      for (const prop of hint.properties) {
        if (columns.size >= MAX_COLUMNS) break;
        if (!columns.has(prop.name)) columns.set(prop.name, prop.type);
      }
    }
    if (columns.size === 0) {
      throw new ValidationError(`Staging entity "${entitySet}" has no queryable fields.`);
    }

    const table = this.tableName(entitySet);
    this.db.exec(`DROP TABLE IF EXISTS "${table}"`);
    const columnSql = [...columns.entries()]
      .map(([name, type]) => `${quoteIdent(name)} ${sqlTypeFor(type)}`)
      .join(', ');
    this.db.exec(`CREATE TABLE "${table}" (${columnSql})`);

    const names = [...columns.keys()];
    const placeholders = names.map(() => '?').join(', ');
    const insert = this.db.prepare(`INSERT INTO "${table}" VALUES (${placeholders})`);
    let rowCount = 0;
    let batch: Array<Record<string, unknown>> = [];
    const inferred = new Map<string, string>(columns);

    const flush = () => {
      if (batch.length === 0) return;
      this.db.exec('BEGIN');
      try {
        for (const row of batch) {
          insert.run(...(names.map((name) => toSqlValue(row[name], columns.get(name))) as never[]));
        }
        this.db.exec('COMMIT');
      } catch (error) {
        try { this.db.exec('ROLLBACK'); } catch { /* ignore */ }
        throw error;
      }
      batch = [];
    };

    for (const file of files) {
      await this.streamRows(file, (row) => {
        for (const [key, value] of Object.entries(row)) {
          if (inferred.has(key) || value === null || value === undefined) continue;
          if (inferred.size < MAX_COLUMNS && IDENTIFIER.test(key)) {
            inferred.set(key, inferEdmType(value));
          }
        }
        batch.push(row);
        rowCount += 1;
        if (batch.length >= BATCH_SIZE) flush();
      }, signal);
    }
    flush();

    const types = Object.fromEntries(inferred);
    const keys = hint?.keys ?? [];
    const ingestedAt = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO staging_entities (entity_set, signature, columns_json, types_json, keys_json, row_count, ingested_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(entity_set) DO UPDATE SET
        signature = excluded.signature,
        columns_json = excluded.columns_json,
        types_json = excluded.types_json,
        keys_json = excluded.keys_json,
        row_count = excluded.row_count,
        ingested_at = excluded.ingested_at
    `).run(entitySet, signature, JSON.stringify(names), JSON.stringify(types), JSON.stringify(keys), rowCount, ingestedAt);

    const info: StagingEntityInfo = {
      entitySet,
      files,
      columns: names,
      types,
      keys,
      rowCount,
      ingestedAt,
      signature,
    };
    this.infos.set(entitySet, info);
    this.options.logger?.info('Staging entity indexed', {
      entitySet,
      rows: rowCount,
      columns: names.length,
      durationMs: Date.now() - started,
    });
    return info;
  }

  /** Reads just enough bytes to extract the first record's keys. */
  private async readFirstRowKeys(file: string, signal?: AbortSignal): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const stream = createReadStream(file, { encoding: 'utf8', highWaterMark: 64 * 1024 });
      let text = '';
      let done = false;
      const finish = (keys: string[] | Error) => {
        if (done) return;
        done = true;
        stream.destroy();
        if (keys instanceof Error) reject(keys);
        else resolve(keys);
      };
      stream.on('data', (chunk: string | Buffer) => {
        text += chunk.toString();
        const start = text.indexOf(ARRAY_MARKER);
        if (start === -1) return;
        let depth = 0;
        let inStr = false;
        let esc = false;
        for (let i = start + ARRAY_MARKER.length; i < text.length; i += 1) {
          const char = text[i] as string;
          if (inStr) {
            if (esc) esc = false;
            else if (char === '\\') esc = true;
            else if (char === '"') inStr = false;
            continue;
          }
          if (char === '"') { inStr = true; continue; }
          if (char === '{') depth += 1;
          else if (char === '}') {
            depth -= 1;
            if (depth === 0) {
              try {
                const row = JSON.parse(text.slice(text.indexOf('{', start), i + 1)) as Record<string, unknown>;
                finish(Object.keys(row).filter((key) => IDENTIFIER.test(key) && !key.startsWith('@')));
              } catch (error) {
                finish(error instanceof Error ? error : new Error('Unable to read staging row.'));
              }
              return;
            }
          }
        }
      });
      stream.on('end', () => finish([]));
      stream.on('error', (error) => finish(error));
      signal?.addEventListener('abort', () => finish(new Error('Staging ingestion aborted.')), { once: true });
    });
  }

  /** Incrementally parses `{"value":[{...},{...}]}` without loading the file. */
  private async streamRows(
    file: string,
    onRow: (row: Record<string, unknown>) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const stream = createReadStream(file, { encoding: 'utf8', highWaterMark: 1024 * 1024 });
      let prefix: string | null = '';
      let buffer = '';
      let depth = 0;
      let inStr = false;
      let esc = false;
      let bytesSinceYield = 0;
      let done = false;

      const finish = (error?: Error) => {
        if (done) return;
        done = true;
        stream.destroy();
        if (error) reject(error);
        else resolve();
      };
      const abort = () => finish(new Error('Staging ingestion aborted.'));
      signal?.addEventListener('abort', abort, { once: true });

      stream.on('data', (input: string | Buffer) => {
        if (signal?.aborted) return;
        const chunk = input.toString();
        bytesSinceYield += chunk.length;
        let start = 0;
        if (prefix !== null) {
          const combined = prefix + chunk;
          const idx = combined.indexOf(ARRAY_MARKER);
          if (idx === -1) {
            prefix = combined.slice(-ARRAY_MARKER.length);
            return;
          }
          prefix = null;
          start = Math.max(0, idx - (combined.length - chunk.length) + ARRAY_MARKER.length);
        }
        for (let i = start; i < chunk.length; i += 1) {
          const char = chunk[i] as string;
          if (depth === 0 && !inStr) {
            if (char === '{') { buffer = '{'; depth = 1; }
            continue;
          }
          if (inStr) {
            buffer += char;
            if (esc) esc = false;
            else if (char === '\\') esc = true;
            else if (char === '"') inStr = false;
            continue;
          }
          if (char === '"') { inStr = true; buffer += char; continue; }
          if (char === '{') { depth += 1; buffer += char; continue; }
          if (char === '}') {
            depth -= 1;
            buffer += char;
            if (depth === 0) {
              try {
                onRow(JSON.parse(buffer) as Record<string, unknown>);
              } catch (error) {
                finish(error instanceof Error ? error : new Error('Invalid staging JSON row.'));
                return;
              }
              buffer = '';
            }
            continue;
          }
          if (depth > 0) buffer += char;
        }
        if (bytesSinceYield >= 4 * 1024 * 1024) {
          bytesSinceYield = 0;
          stream.pause();
          setImmediate(() => {
            if (!done && !signal?.aborted) stream.resume();
          });
        }
      });
      stream.on('end', () => {
        signal?.removeEventListener('abort', abort);
        finish();
      });
      stream.on('error', (error) => {
        signal?.removeEventListener('abort', abort);
        finish(error);
      });
    });
  }

  private discover(): void {
    if (!existsSync(this.options.dir)) return;
    for (const filename of readdirSync(this.options.dir)) {
      if (!filename.endsWith('.json')) continue;
      const fullPath = path.join(this.options.dir, filename);
      if (!statSync(fullPath).isFile()) continue;
      const entitySet = entitySetFromFilename(filename);
      if (!IDENTIFIER.test(entitySet)) continue;
      const list = this.filesByEntity.get(entitySet) ?? [];
      list.push(fullPath);
      this.filesByEntity.set(entitySet, list);
    }
    for (const [entitySet, files] of this.filesByEntity) {
      this.signatures.set(entitySet, signatureOf(files));
    }
    const rows = this.db.prepare(
      'SELECT entity_set, signature, columns_json, types_json, keys_json, row_count, ingested_at FROM staging_entities',
    ).all() as Array<Record<string, unknown>>;
    for (const row of rows) {
      const entitySet = String(row.entity_set);
      if (this.signatures.get(entitySet) !== String(row.signature)) continue;
      try {
        this.infos.set(entitySet, {
          entitySet,
          files: this.filesByEntity.get(entitySet) ?? [],
          columns: JSON.parse(String(row.columns_json)) as string[],
          types: JSON.parse(String(row.types_json)) as Record<string, string>,
          keys: JSON.parse(String(row.keys_json)) as string[],
          rowCount: Number(row.row_count),
          ingestedAt: String(row.ingested_at),
          signature: String(row.signature),
        });
      } catch {
        this.infos.delete(entitySet);
      }
    }
  }

  private loadTypeHints(): void {
    if (this.hintsLoaded) return;
    this.hintsLoaded = true;
    const cacheFile = path.join(path.dirname(this.options.cacheFile), 'metadata-cache.json');
    if (!existsSync(cacheFile)) return;
    try {
      const parsed = JSON.parse(readFileSync(cacheFile, 'utf8')) as Partial<MetadataCatalogData>;
      if (parsed.schemaVersion === 1 && Array.isArray(parsed.entities)) {
        for (const entity of parsed.entities) {
          this.typeHints.set(entity.entitySet.toLowerCase(), entity);
        }
      }
    } catch (error) {
      this.options.logger?.warn('Unable to load staging metadata type hints', {
        error: error instanceof Error ? error.name : 'UnknownError',
      });
    }
  }

  private parseOrderBy(raw: string | undefined, byName: Map<string, ColumnSpec>): string[] {
    if (!raw?.trim()) return [];
    return raw.split(',').map((clause) => {
      const match = /^([A-Za-z_][A-Za-z0-9_]*)(?:\s+(asc|desc))?$/i.exec(clause.trim());
      if (!match) throw new ValidationError(`Invalid staging orderBy clause "${clause}".`);
      const column = byName.get(match[1]!.toLowerCase());
      if (!column) throw new ValidationError(`Field "${match[1]}" does not exist in the staging snapshot.`);
      return `${quoteIdent(column.sqlName ?? column.name)} ${match[2]?.toLowerCase() === 'desc' ? 'DESC' : 'ASC'}`;
    });
  }

  private parseLimit(raw: string | undefined, max: number): number | undefined {
    if (raw === undefined || raw.trim() === '') return undefined;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) return undefined;
    return Math.min(max, Math.trunc(value));
  }

  private tableName(entitySet: string): string {
    return `s_${entitySet}`;
  }

  private assertNotAborted(signal?: AbortSignal): void {
    if (signal?.aborted) throw new Error('Staging request aborted.');
  }
}
