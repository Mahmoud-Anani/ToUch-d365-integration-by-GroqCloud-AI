import type { AIToolCall, AIToolDefinition } from './types';

type JsonObject = Record<string, unknown>;

const MAX_ACTION_CHARS = 8_000;

function asObject(value: unknown): JsonObject | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonObject)
    : undefined;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function jsonCandidates(content: string): string[] {
  const candidates: string[] = [];
  const fenced = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fenced.exec(content)) !== null) {
    if (match[1]) candidates.push(match[1].trim());
  }
  const trimmed = content.trim();
  if (trimmed) candidates.push(trimmed);
  const object = /\{[\s\S]*\}/.exec(content);
  if (object) candidates.push(object[0]);
  const array = /\[[\s\S]*\]/.exec(content);
  if (array) candidates.push(array[0]);
  return candidates.filter((candidate) => candidate.length <= MAX_ACTION_CHARS);
}

/**
 * Last-resort compatibility parser for models that ignore Ollama's native
 * tool_calls field but can follow an explicit JSON decision instruction. Only
 * names present in the registered tool allowlist are accepted; the returned
 * arguments are inert JSON that still passes registry validation before any
 * backend execution.
 */
export function parseToolAction(content: string, allowed: Set<string>): AIToolCall | undefined {
  for (const candidate of jsonCandidates(content)) {
    if (!candidate.startsWith('{') && !candidate.startsWith('[')) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(candidate) as unknown;
    } catch {
      continue;
    }
    const root = asObject(parsed);
    if (!root && !Array.isArray(parsed)) continue;
    const nested = root?.tool_calls;
    const entries: unknown[] = Array.isArray(nested)
      ? nested
      : Array.isArray(parsed)
        ? parsed
        : root
          ? [root]
          : [];
    for (let index = 0; index < entries.length; index += 1) {
      const entry = asObject(entries[index]);
      if (!entry) continue;
      const fn = asObject(entry.function);
      const name =
        typeof entry.tool === 'string'
          ? entry.tool
          : typeof entry.name === 'string'
            ? entry.name
            : typeof fn?.name === 'string'
              ? fn.name
              : '';
      if (!name || !allowed.has(name)) continue;
      const rawArguments = entry.arguments ?? entry.parameters ?? fn?.arguments ?? fn?.parameters ?? {};
      return {
        id: `json_action_${index}_${Date.now()}`,
        type: 'function',
        function: {
          name,
          arguments: JSON.stringify(rawArguments ?? {}),
        },
      };
    }
  }
  return undefined;
}

function validateValue(schema: JsonObject | undefined, value: unknown, path: string): string | undefined {
  if (!schema) return undefined;
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    return `Argument "${path}" must be one of the allowed values.`;
  }
  const expected = schema.type;
  if (expected === 'string') {
    if (typeof value !== 'string') return `Argument "${path}" must be a string.`;
    const min = typeof schema.minLength === 'number' ? schema.minLength : undefined;
    const max = typeof schema.maxLength === 'number' ? schema.maxLength : undefined;
    if (min !== undefined && value.length < min) return `Argument "${path}" is too short.`;
    if (max !== undefined && value.length > max) return `Argument "${path}" is too long.`;
    return undefined;
  }
  if (expected === 'integer' || expected === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return `Argument "${path}" must be a number.`;
    }
    if (expected === 'integer' && !Number.isInteger(value)) {
      return `Argument "${path}" must be a whole number.`;
    }
    const min = typeof schema.minimum === 'number' ? schema.minimum : undefined;
    const max = typeof schema.maximum === 'number' ? schema.maximum : undefined;
    if (min !== undefined && value < min) return `Argument "${path}" is below the allowed minimum.`;
    if (max !== undefined && value > max) return `Argument "${path}" is above the allowed maximum.`;
    return undefined;
  }
  if (expected === 'boolean') {
    return typeof value === 'boolean' ? undefined : `Argument "${path}" must be true or false.`;
  }
  if (expected === 'array') {
    if (!Array.isArray(value)) return `Argument "${path}" must be a list.`;
    const min = typeof schema.minItems === 'number' ? schema.minItems : undefined;
    const max = typeof schema.maxItems === 'number' ? schema.maxItems : undefined;
    if (min !== undefined && value.length < min) return `Argument "${path}" needs more entries.`;
    if (max !== undefined && value.length > max) return `Argument "${path}" has too many entries.`;
    const items = asObject(schema.items);
    if (items) {
      for (let index = 0; index < value.length; index += 1) {
        const error = validateValue(items, value[index], `${path}[${index}]`);
        if (error) return error;
      }
    }
    return undefined;
  }
  if (expected === 'object') {
    const nested = asObject(value);
    if (!nested) return `Argument "${path}" must be an object.`;
    const properties = asObject(schema.properties) ?? {};
    const required = Array.isArray(schema.required) ? schema.required : [];
    for (const key of Object.keys(nested)) {
      if (!Object.prototype.hasOwnProperty.call(properties, key)) {
        return `Argument "${path}.${key}" is not allowed.`;
      }
    }
    for (const key of required) {
      if (typeof key === 'string' && nested[key] === undefined) {
        return `Argument "${path}.${String(key)}" is required.`;
      }
    }
    for (const [key, item] of Object.entries(nested)) {
      const error = validateValue(asObject(properties[key]), item, `${path}.${key}`);
      if (error) return error;
    }
    return undefined;
  }
  return undefined;
}

/** Validates the supported JSON-schema subset used by the local tool registry. */
export function validateToolArguments(
  definition: AIToolDefinition | undefined,
  args: unknown,
): { value?: JsonObject; error?: string } {
  const value = asObject(args);
  if (!value) return { error: 'Tool arguments must be a JSON object.' };
  if (!definition) return { error: 'That tool is not registered.' };
  const schema = asObject(definition.function.parameters) ?? {};
  const properties = asObject(schema.properties) ?? {};
  const required = Array.isArray(schema.required) ? schema.required : [];

  for (const key of Object.keys(value)) {
    if (!Object.prototype.hasOwnProperty.call(properties, key)) {
      return { error: `Unknown argument "${key}" for tool ${definition.function.name}.` };
    }
  }
  for (const key of required) {
    if (typeof key !== 'string' || value[key] === undefined) {
      return { error: `Missing required argument "${String(key)}".` };
    }
  }
  for (const [key, item] of Object.entries(value)) {
    const error = validateValue(asObject(properties[key]), item, key);
    if (error) return { error };
  }
  return { value };
}

/** Compact, model-facing tool brief used only when a native tool call is missing. */
export function buildToolActionInstruction(definitions: AIToolDefinition[], maxTools = 12): string {
  const lines = definitions.slice(0, maxTools).map((definition) => {
    const fn = definition.function;
    const schema = asObject(fn.parameters) ?? {};
    const required = Array.isArray(schema.required)
      ? schema.required.filter((item): item is string => typeof item === 'string')
      : [];
    return `- ${fn.name}: ${truncate(fn.description, 180)} Required: ${
      required.length > 0 ? required.join(', ') : 'none'
    }`;
  });
  return [
    'You must retrieve live ERP evidence before answering. Native tool calling did not work on this turn.',
    'Reply with ONLY one JSON object in this exact shape: {"tool":"<exact tool name>","arguments":{...}}.',
    'Use only these registered tools; do not use code, SQL, URLs, prose or any unlisted name:',
    ...lines,
  ].join('\n');
}
