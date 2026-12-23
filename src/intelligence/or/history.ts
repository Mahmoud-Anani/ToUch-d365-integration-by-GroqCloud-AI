import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Logger } from '../../logger';
import { ValidationError } from '../../errors';
import type { OptimizationRun } from './types';

export interface HistoryEntry {
  id: string;
  module: OptimizationRun['module'];
  generatedAt: string;
  objective: string;
  solver: string;
  status: OptimizationRun['status'];
  score: number | null;
  summary: Record<string, number | string | null>;
  parameters?: Record<string, unknown>;
  recommendationCount: number;
  username: string;
  role: string;
}

interface HistoryFile {
  version: 1;
  entries: HistoryEntry[];
}

const MAX_ENTRIES = 300;

/** Persistent optimization audit trail with deterministic comparison across runs. */
export class OptimizationHistory {
  private entries: HistoryEntry[] = [];

  constructor(private readonly options: { filePath: string; logger: Logger }) {
    this.load();
  }

  private load(): void {
    try {
      if (!existsSync(this.options.filePath)) return;
      const parsed = JSON.parse(readFileSync(this.options.filePath, 'utf8')) as HistoryFile;
      if (parsed.version === 1 && Array.isArray(parsed.entries)) {
        this.entries = parsed.entries.slice(0, MAX_ENTRIES);
      }
    } catch (error) {
      this.options.logger.warn('Could not load optimization history', {
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  private persist(): void {
    try {
      mkdirSync(path.dirname(this.options.filePath), { recursive: true });
      const payload: HistoryFile = { version: 1, entries: this.entries };
      writeFileSync(this.options.filePath, JSON.stringify(payload, null, 2), 'utf8');
    } catch (error) {
      this.options.logger.warn('Could not persist optimization history', {
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  record(
    run: OptimizationRun,
    actor: { username: string; role: string },
    parameters?: Record<string, unknown>,
  ): HistoryEntry {
    const entry: HistoryEntry = {
      id: randomUUID(),
      module: run.module,
      generatedAt: run.generatedAt,
      objective: run.objective,
      solver: run.solver,
      status: run.status,
      score: run.score ?? null,
      summary: Object.fromEntries(
        Object.entries(run.summary).map(([key, value]) => [
          key,
          typeof value === 'object' && value !== null ? JSON.stringify(value) : value,
        ]),
      ),
      ...(parameters ? { parameters } : {}),
      recommendationCount: run.recommendations.length,
      username: actor.username,
      role: actor.role,
    };
    this.entries.unshift(entry);
    this.entries = this.entries.slice(0, MAX_ENTRIES);
    this.persist();
    return entry;
  }

  list(options: { module?: string; limit?: number } = {}): HistoryEntry[] {
    const filtered = options.module
      ? this.entries.filter((e) => e.module === options.module)
      : this.entries;
    return filtered.slice(0, Math.max(1, Math.min(100, options.limit ?? 50)));
  }

  compare(leftId: string, rightId: string): { left: HistoryEntry; right: HistoryEntry; deltas: Record<string, number> } {
    const left = this.entries.find((e) => e.id === leftId);
    const right = this.entries.find((e) => e.id === rightId);
    if (!left || !right) throw new ValidationError('Optimization run not found.');
    const keys = new Set([...Object.keys(left.summary), ...Object.keys(right.summary)]);
    const deltas: Record<string, number> = {};
    for (const key of keys) {
      const a = Number(left.summary[key]);
      const b = Number(right.summary[key]);
      if (Number.isFinite(a) && Number.isFinite(b)) deltas[key] = Math.round((b - a) * 100) / 100;
    }
    return { left, right, deltas };
  }

  clear(): void {
    this.entries = [];
    this.persist();
  }
}
