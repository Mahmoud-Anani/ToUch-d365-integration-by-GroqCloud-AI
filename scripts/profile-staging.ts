/**
 * Streams every JSON file in STAGING_DATA_DIR (default: staging) and prints a
 * compact profile: structure, record count, field names/types and 2 samples.
 * Never loads a whole entity file into memory.
 */
import { createReadStream, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.env.STAGING_DATA_DIR ?? 'staging');
const SAMPLE_LIMIT = 240;
const HEAD_ONLY = process.argv.slice(2).includes('--head');

interface Profile {
  file: string;
  bytes: number;
  structure: string;
  records: number;
  fields: Map<string, Set<string>>;
  samples: Array<Record<string, unknown>>;
  firstBytes: string;
  error?: string;
}

interface ParserState {
  structure: string;
  started: boolean;
  depth: number;
  inStr: boolean;
  esc: boolean;
  buffer: string;
  records: number;
  fields: Map<string, Set<string>>;
  samples: Array<Record<string, unknown>>;
  header: string;
}

function detectStart(header: string): { structure: string; startIndex: number; targetDepth: number } {
  const trimmed = header.trimStart();
  const offset = header.length - trimmed.length;
  if (trimmed.startsWith('[')) return { structure: 'direct-array', startIndex: offset + 1, targetDepth: 1 };
  const valueMatch = /"value"\s*:\s*\[/.exec(header);
  if (valueMatch) return { structure: 'odata:value', startIndex: valueMatch.index + valueMatch[0].length, targetDepth: 1 };
  const dataMatch = /"data"\s*:\s*\[/.exec(header);
  if (dataMatch) return { structure: 'wrapped:data', startIndex: dataMatch.index + dataMatch[0].length, targetDepth: 1 };
  if (trimmed.startsWith('{')) return { structure: 'single-record', startIndex: offset, targetDepth: 1 };
  return { structure: 'unsupported', startIndex: header.length, targetDepth: 0 };
}

async function scanFile(file: string): Promise<{
  structure: string;
  records: number;
  fields: Map<string, Set<string>>;
  samples: Array<Record<string, unknown>>;
  firstBytes: string;
}> {
  return new Promise((resolve, reject) => {
    const stream = createReadStream(file, { encoding: 'utf8', highWaterMark: 512 * 1024 });
    const state: ParserState = {
      structure: 'unknown', started: false, depth: 0, inStr: false, esc: false,
      buffer: '', records: 0, fields: new Map(), samples: [], header: '',
    };
    let settled = false;
    let targetDepth = 0;

    let maxBuffer = 0;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      stream.destroy();
      process.stderr.write(`${path.basename(file)}: ${state.structure} ${state.records} recs maxBuf=${maxBuffer} heapMB=${Math.round(process.memoryUsage().heapUsed / 1048576)}\n`);
      if (err) reject(err);
      else resolve({
        structure: state.structure, records: state.records, fields: state.fields,
        samples: state.samples, firstBytes: state.header.slice(0, 120),
      });
    };

    const handleObject = (text: string): void => {
      let obj: unknown;
      try { obj = JSON.parse(text); }
      catch (error) {
        process.stderr.write(`PARSE FAIL ${path.basename(file)}: ${error instanceof Error ? error.message : String(error)} at rec=${state.records} head=${text.slice(0, 80)}\n`);
        state.buffer = '';
        state.depth = 0;
        state.inStr = false;
        state.esc = false;
        return;
      }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
      const row = obj as Record<string, unknown>;
      state.records += 1;
      for (const [key, value] of Object.entries(row)) {
        const kind = value === null ? 'null'
          : Array.isArray(value) ? 'array'
          : typeof value === 'object' ? 'object'
          : typeof value;
        let set = state.fields.get(key);
        if (!set) { set = new Set(); state.fields.set(key, set); }
        set.add(kind);
      }
      if (state.samples.length < 2) state.samples.push(row);
      if (HEAD_ONLY && state.samples.length >= 2) finish();
    };

    const processChar = (char: string): void => {
      if (!state.started) return;
      if (state.depth === targetDepth - 1 && char === '{') {
        state.buffer = '{';
        state.depth += 1;
        state.inStr = false;
        state.esc = false;
        return;
      }
      if (state.depth < targetDepth) return;
      if (state.inStr) {
        state.buffer += char;
        if (state.esc) state.esc = false;
        else if (char === '\\') state.esc = true;
        else if (char === '"') state.inStr = false;
        return;
      }
      if (char === '"') { state.inStr = true; state.buffer += char; return; }
      if (char === '{') { state.depth += 1; state.buffer += char; return; }
      if (char === '}') {
        state.depth -= 1;
        state.buffer += char;
        if (state.depth === targetDepth - 1) {
          handleObject(state.buffer);
          state.buffer = '';
          if (state.structure === 'single-record') state.started = false;
        }
        return;
      }
      state.buffer += char;
      if (state.buffer.length > maxBuffer) maxBuffer = state.buffer.length;
      if (state.buffer.length > 2_000_000) { finish(new Error('Record buffer exceeded 2MB')); }
    };

    stream.on('data', (chunk: string | Buffer) => {
      const text = chunk.toString();
      if (!state.started) {
        state.header += text;
        if (state.header.length >= 128 || state.header.length === text.length) {
          const detected = detectStart(state.header);
          state.structure = detected.structure;
          targetDepth = detected.targetDepth;
          if (detected.structure === 'unsupported') { finish(); return; }
          state.started = true;
          const scan = state.header.slice(detected.startIndex);
          state.header = state.header.slice(0, 120);
          for (const char of scan) processChar(char);
        }
        return;
      }
      for (const char of text) processChar(char);
    });
    stream.on('end', () => finish());
    stream.on('error', (error) => finish(error));
  });
}

function compact(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.length > SAMPLE_LIMIT ? `${value.slice(0, SAMPLE_LIMIT)}…` : value;
  if (typeof value !== 'object') return value;
  if (depth > 1) return Array.isArray(value) ? `[${value.length} items]` : '{object}';
  if (Array.isArray(value)) return value.slice(0, 3).map((item) => compact(item, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>).slice(0, 12)) {
    out[key] = compact(item, depth + 1);
  }
  return out;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const only = new Set(args.filter((a) => !a.startsWith('--')));
  const files = readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith('.json'))
    .filter((name) => only.size === 0 || only.has(name) || only.has(name.replace(/\.json$/i, '')))
    .sort();
  const profiles: Profile[] = [];
  for (const name of files) {
    const full = path.join(dir, name);
    const bytes = statSync(full).size;
    try {
      const result = await scanFile(full);
      profiles.push({ file: name, bytes, ...result });
    } catch (error) {
      profiles.push({
        file: name, bytes, structure: 'ERROR', records: -1,
        fields: new Map(), samples: [], firstBytes: '',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  for (const p of profiles) {
    const fieldList = [...p.fields.entries()]
      .map(([k, types]) => `${k}:${[...types].join('|')}`)
      .join(', ');
    console.log(JSON.stringify({
      file: p.file,
      mb: Number((p.bytes / 1024 / 1024).toFixed(2)),
      structure: p.structure,
      records: p.records,
      fieldCount: p.fields.size,
      fields: fieldList,
      samples: p.samples.map((s) => compact(s)),
      firstBytes: p.firstBytes,
      error: p.error,
    }));
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
