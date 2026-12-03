import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { Agent } from '../src/ai/agent';
import { AttachmentCollector } from '../src/ai/attachments';
import { toModelEvidence } from '../src/ai/business';
import { MetadataService } from '../src/metadata/service';
import { ToolRegistry, classifyToolError, type ToolContext, type ToolResult } from '../src/ai/tools';
import type {
  AICompletion,
  AIProvider,
  AIToolCall,
  AIToolDefinition,
  ToolResultMessage,
} from '../src/ai/types';
import { AIProviderError, D365Error, EvidenceError, ValidationError } from '../src/errors';
import { createApp } from '../src/app';
import { createRuntime } from '../src/runtime';
import { catalogData, TEST_PASSWORD, testConfig, testLogger } from './helpers';

type Row = Record<string, unknown>;

function completion(content: string, toolCalls: AIToolCall[] = []): AICompletion {
  return { content, toolCalls };
}

function toolCall(name: string, args: unknown, id: string): AIToolCall {
  return {
    id,
    type: 'function',
    function: { name, arguments: typeof args === 'string' ? args : JSON.stringify(args) },
  };
}

function fakeProvider(responses: AICompletion[], final = completion('Verified answer.')) {
  const queue = [...responses];
  const generateWithTools = vi.fn<AIProvider['generateWithTools']>(async () => {
    const next = queue.shift();
    if (!next) throw new Error('Unexpected extra provider call');
    return next;
  });
  const generateResponse = vi.fn<AIProvider['generateResponse']>(async () => final);
  const processToolResults = vi.fn<AIProvider['processToolResults']>(
    (_calls: AIToolCall[], results: ToolResultMessage[]) =>
      results.map((result) => ({
        role: 'tool' as const,
        content: result.content,
        tool_call_id: result.toolCallId,
        name: result.name,
      })),
  );
  return {
    provider: {
      name: 'acceptance',
      model: 'acceptance-model',
      generateWithTools,
      generateResponse,
      processToolResults,
    } satisfies AIProvider,
    generateWithTools,
    generateResponse,
    processToolResults,
  };
}

function fakeRegistry(
  definitions: AIToolDefinition[],
  execute: ReturnType<typeof vi.fn>,
  has = true,
): ToolRegistry {
  return {
    definitions,
    execute,
    has: vi.fn(() => has),
  } as unknown as ToolRegistry;
}

function runAgent(
  provider: AIProvider,
  tools: ToolRegistry,
  input: Partial<Parameters<Agent['run']>[0]> = {},
  env: Record<string, string | undefined> = {},
) {
  const { logger, mock } = testLogger();
  const agent = new Agent(provider, tools, testConfig({ AI_MAX_TOOL_ITERATIONS: '5', ...env }), logger);
  return {
    agent,
    logger: mock,
    promise: agent.run({ question: 'How many customers?', userId: 'acceptance', ...input }),
  };
}

function makeContext(collector = new AttachmentCollector()): ToolContext {
  return {
    requestId: 'acceptance-request',
    userId: 'acceptance',
    toolCallId: 'acceptance-tool-call',
    collector,
    emitStatus: vi.fn(),
  };
}

function acceptanceRegistry(rows: Map<string, Row[]> = new Map()): ToolRegistry {
  const config = testConfig({ D365_ANALYTICS_MAX_ROWS: '100' });
  const { logger } = testLogger();
  const metadata = new MetadataService({} as never, {
    initialCatalog: catalogData(),
    cacheTtlMs: config.metadata.cacheTtlMs,
    cacheDir: config.metadata.cacheDir,
    maxBytes: config.metadata.maxBytes,
    baseUrl: config.d365.baseUrl,
    logger,
  });
  const queryBuilder = {
    validate: async (args: {
      entityName: string;
      select?: string[];
      filter?: string;
      orderBy?: string;
    }) => {
      if (args.filter && /BrokenField|@@/.test(args.filter)) {
        throw new D365Error({
          upstreamStatus: 400,
          publicMessage: 'The OData filter was rejected.',
          message: 'D365 returned 400 for the filter',
          details: { upstreamStatus: 400 },
        });
      }
      const entity = await metadata.getEntity(args.entityName);
      if (!entity) throw new ValidationError(`Entity "${args.entityName}" was not found.`);
      const select = args.select?.length
        ? args.select
        : entity.properties.slice(0, 5).map((property) => property.name);
      return {
        entity,
        params: { $select: select.join(',') },
        select,
        orderBy: [],
        skip: 0,
        notes: ['select was omitted; auto-selected safe key fields.'],
      };
    },
  };
  const client = {
    getEntity: async (set: string) => ({
      data: { value: rows.get(set) ?? [] },
      count: (rows.get(set) ?? []).length,
      nextLink: undefined,
    }),
    fetchAllPages: async (set: string) => ({
      rows: rows.get(set) ?? [],
      scanned: (rows.get(set) ?? []).length,
      complete: true,
    }),
  };
  const analytics = {
    run: async (request: { operation: string; entityName: string }) => ({
      operation: request.operation,
      entitySet: request.entityName,
      entityType: request.entityName,
      recordsScanned: 0,
      recordsUsed: 0,
      nullOrMissing: 0,
      complete: true,
      method: 'scan' as const,
      notes: [],
    }),
  };
  return new ToolRegistry(
    metadata as never,
    queryBuilder as never,
    client as never,
    analytics as never,
    config,
    logger,
  );
}

function toolDefinition(name: string): AIToolDefinition {
  const schemas: Record<string, Record<string, unknown>> = {
    queryEntity: {
      type: 'object',
      properties: { entityName: { type: 'string' }, filter: { type: 'string' } },
      required: ['entityName'],
    },
    searchEntities: {
      type: 'object',
      properties: { searchTerm: { type: 'string' } },
      required: ['searchTerm'],
    },
    analyze_business_metrics: {
      type: 'object',
      properties: {
        metric: { type: 'string' },
        numerator: { type: 'number' },
        denominator: { type: 'number' },
      },
      required: ['metric', 'numerator', 'denominator'],
    },
  };
  return {
    type: 'function',
    function: {
      name,
      description: `Read-only ${name}`,
      parameters: schemas[name] ?? { type: 'object', properties: {}, required: [] },
    },
  };
}

function lifecycleEntries(mock: ReturnType<typeof testLogger>['mock']): Array<Record<string, unknown>> {
  return mock.debug.mock.calls
    .filter((call) => call[0] === 'ai.lifecycle')
    .map((call) => call[1] as Record<string, unknown>);
}

describe('T1–T11 ERP evidence lifecycle acceptance', () => {
  it('T1 Basic Entity Discovery: maps business terms to verified metadata entities', async () => {
    const registry = acceptanceRegistry();
    const result = await registry.execute('searchEntities', { searchTerm: 'customers', limit: 5 }, makeContext());
    const content = result.content as { results?: Array<{ entitySet: string }> };
    expect(result.isError).not.toBe(true);
    expect(content.results?.map((item) => item.entitySet)).toEqual(
      expect.arrayContaining([expect.stringMatching(/customer/i)]),
    );
  });

  it('T2 Entity Schema Retrieval: returns validated fields for a discovered entity', async () => {
    const registry = acceptanceRegistry();
    const result = await registry.execute(
      'getEntitySchema',
      { entityName: 'CustomersV3', maxFields: 8 },
      makeContext(),
    );
    const content = result.content as {
      entitySet: string;
      propertiesTotal: number;
      propertiesReturned: number;
      properties: Array<{ name: string }>;
    };
    expect(result.isError).not.toBe(true);
    expect(content.entitySet).toBe('CustomersV3');
    expect(content.propertiesTotal).toBeGreaterThan(content.propertiesReturned);
    expect(content.properties.map((property) => property.name)).toContain('CustomerAccount');
    expect(result.meta?.fields).toContain('CustomerAccount');
  });

  it('T3 Real ERP Data Retrieval: executes the read-only OData tool and emits a source', async () => {
    const rows = new Map<string, Row[]>([
      ['CustomersV3', [{ dataAreaId: 'usmf', CustomerAccount: 'DE-001', OrganizationName: 'Demo Customer' }]],
    ]);
    const registry = acceptanceRegistry(rows);
    const context = makeContext();
    const result = await registry.execute(
      'queryEntity',
      { entityName: 'CustomersV3', select: ['CustomerAccount', 'OrganizationName'], top: 1 },
      context,
    );
    const content = result.content as { rows: Row[]; complete: boolean };
    expect(result.isError).not.toBe(true);
    expect(content.rows).toHaveLength(1);
    expect(result.meta).toMatchObject({ entitySet: 'CustomersV3', rows: 1 });
    expect(context.collector.attachments[0]?.type).toBe('table');
    expect(context.collector.sources[0]).toMatchObject({ entitySet: 'CustomersV3', operation: 'query' });
  });

  it('T4 Data Analysis: calculates metrics deterministically from verified figures', async () => {
    const registry = acceptanceRegistry();
    const result = await registry.execute(
      'analyze_business_metrics',
      { metric: 'sales_contribution', numerator: 25, denominator: 100, label: 'HDMI' },
      makeContext(),
    );
    const content = result.content as { percent: number; valid: boolean; formula: string };
    expect(result.isError).not.toBe(true);
    expect(content.percent).toBe(25);
    expect(content.valid).toBe(true);
    expect(content.formula).toMatch(/25/);
  });

  it('T5 Related Entity Discovery: resolves metadata relationships without inventing links', async () => {
    const registry = acceptanceRegistry();
    const result = await registry.execute(
      'getRelatedEntities',
      { entityName: 'CustomersV3', limit: 20 },
      makeContext(),
    );
    const content = result.content as {
      related: Array<{ entitySet?: string; direction: string }>;
      outgoingCount: number;
    };
    expect(result.isError).not.toBe(true);
    expect(content.related.length).toBeGreaterThan(0);
    expect(content.outgoingCount).toBeGreaterThan(0);
    expect(content.related.every((item) => typeof item.direction === 'string')).toBe(true);
  });

  it('T6 Multiple Tool Calls: executes every allowlisted call before synthesizing', async () => {
    const { provider, generateWithTools } = fakeProvider([
      completion('', [
        toolCall('searchEntities', { searchTerm: 'customers' }, 'd1'),
        toolCall('queryEntity', { entityName: 'CustomersV3' }, 'd2'),
      ]),
      completion('Verified customer data is available.'),
    ]);
    const execute = vi.fn(async (name: string) => ({
      content: name === 'searchEntities' ? { resultCount: 1 } : { rows: [{ CustomerAccount: 'DE-001' }] },
    }));
    const tools = fakeRegistry([toolDefinition('searchEntities'), toolDefinition('queryEntity')], execute);
    const { promise } = runAgent(provider, tools, {}, { AI_DIAGNOSTICS: 'true' });
    const result = await promise;

    expect(result.toolsUsed).toEqual(['searchEntities', 'queryEntity']);
    expect(execute).toHaveBeenCalledTimes(2);
    expect(generateWithTools).toHaveBeenCalledTimes(2);
    expect(result.content).toBe('Verified customer data is available.');
  });

  it('T7 Empty ERP Results: treats a genuine zero-row read as successful evidence', async () => {
    const registry = acceptanceRegistry();
    const { provider } = fakeProvider([
      completion('', [toolCall('queryEntity', { entityName: 'CustomersV3' }, 'empty-1')]),
      completion('There are no matching customer records.'),
    ]);
    const { promise } = runAgent(provider, registry);
    const result = await promise;

    expect(result.toolsUsed).toContain('queryEntity');
    expect(result.content).toBe('There are no matching customer records.');
    expect(result.complete).toBe(true);
  });

  it('T8 Invalid OData Query: classifies HTTP 400 and blocks an ungrounded answer', async () => {
    const direct = await acceptanceRegistry().execute(
      'queryEntity',
      { entityName: 'CustomersV3', filter: 'BrokenField eq 1' },
      makeContext(),
    );
    expect(direct.isError).toBe(true);
    expect(direct.meta?.errorCategory).toBe('odata_query');
    expect(
      classifyToolError(
        new D365Error({
          upstreamStatus: 400,
          publicMessage: 'The OData filter was rejected.',
          details: { upstreamStatus: 400 },
        }),
      ).category,
    ).toBe('odata_query');

    const failingExecute = vi.fn(async () => ({
      isError: true,
      content: { error: { code: 'D365_UPSTREAM_ERROR', category: 'odata_query' } },
      meta: { errorCategory: 'odata_query' },
    }));
    const tools = fakeRegistry([toolDefinition('queryEntity')], failingExecute, false);
    const { provider } = fakeProvider([
      completion('', [toolCall('queryEntity', { entityName: 'CustomersV3' }, 'bad-1')]),
      completion('I assume there are no customers.'),
      completion('I assume there are no customers.'),
      completion('I assume there are no customers.'),
    ]);
    const { promise } = runAgent(provider, tools, {
      question: 'Show customers filtered by BrokenField eq 1',
    });

    await expect(promise).rejects.toMatchObject({
      code: 'ERP_EVIDENCE_UNAVAILABLE',
      details: expect.objectContaining({ errorCategory: 'odata_query' }),
    } satisfies Partial<EvidenceError>);
    expect(failingExecute).toHaveBeenCalledTimes(1);
  });

  it('T9 Ollama Failure: surfaces a categorized safe error through the HTTP route', async () => {
    const provider: AIProvider = {
      name: 'offline-ollama',
      model: 'd365-local',
      generateResponse: async () => {
        throw new AIProviderError({
          code: 'AI_UNAVAILABLE',
          publicMessage: 'The local model is unavailable.',
          message: 'ECONNREFUSED 127.0.0.1:11434',
        });
      },
      generateWithTools: async () => {
        throw new AIProviderError({
          code: 'AI_UNAVAILABLE',
          publicMessage: 'The local model is unavailable.',
          message: 'ECONNREFUSED 127.0.0.1:11434',
        });
      },
      processToolResults: () => [],
    };
    const { logger } = testLogger();
    const services = createRuntime(
      testConfig({ APP_TRUST_USER_HEADER: 'true' }),
      { aiProvider: provider, initialCatalog: catalogData(), logger },
    );
    const app = createApp(services);
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ username: 'test', password: TEST_PASSWORD })
      .expect(200);

    const response = await agent
      .post('/api/chat')
      .send({ message: 'How many customers are there?' })
      .expect(502);

    expect(response.body.error.code).toBe('AI_UNAVAILABLE');
    expect(response.body.error.message).toBe('The local model is unavailable.');
    expect(JSON.stringify(response.body)).not.toContain('ECONNREFUSED');
  });

  it('T10 Evidence Integrity: failed tools never count as evidence and records stay redacted', async () => {
    const results: ToolResult[] = [
      { isError: true, content: { error: { message: 'OData failed' } }, meta: { errorCategory: 'network' } },
      { content: { rows: [{ CustomerAccount: 'DE-001', OrganizationName: 'Demo Customer' }] } },
    ];
    const execute = vi.fn(async () => results.shift() ?? { content: {} });
    const tools = fakeRegistry([toolDefinition('queryEntity')], execute);
    const { provider } = fakeProvider([
      completion('', [toolCall('queryEntity', { entityName: 'CustomersV3' }, 'failed')]),
      completion('', [toolCall('queryEntity', { entityName: 'CustomersV3' }, 'success')]),
      completion('Verified customer data.'),
    ]);
    const { promise, logger } = runAgent(provider, tools, {}, { AI_DIAGNOSTICS: 'true' });
    await promise;

    const turn = lifecycleEntries(logger).find((entry) => entry.event === 'turn_complete');
    expect(turn).toMatchObject({ status: 'success', toolAttempts: 2, evidenceCount: 1 });

    const modelEvidence = JSON.stringify(
      toModelEvidence('queryEntity', {
        entitySet: 'CustomersV3',
        rows: [{ CustomerAccount: 'DE-001', OrganizationName: 'Demo Customer' }],
      }),
    );
    expect(modelEvidence).toContain('"Customer":"DE-001"');
    expect(modelEvidence).toContain('"Organization name":"Demo Customer"');
    expect(modelEvidence).not.toContain('CustomersV3');
    expect(modelEvidence).not.toContain('CustomerAccount');

    const agentSource = readFileSync(path.resolve(process.cwd(), 'src', 'ai', 'agent.ts'), 'utf8');
    expect(agentSource).not.toContain(
      'I could not retrieve the required ERP evidence. Please try again.',
    );
  });

  it('T11 General D365 Knowledge: answers general questions without touching ERP tools', async () => {
    const { provider, generateWithTools, generateResponse } = fakeProvider(
      [],
      completion('Enterprise software evolved from on-premise systems into cloud ERP suites.'),
    );
    const execute = vi.fn(async () => ({ content: {} }));
    const tools = fakeRegistry([toolDefinition('searchEntities')], execute);
    const { promise } = runAgent(provider, tools, {
      question: 'Explain the history of enterprise software.',
    });
    const result = await promise;

    expect(generateWithTools).not.toHaveBeenCalled();
    expect(generateResponse).toHaveBeenCalledTimes(1);
    expect(execute).not.toHaveBeenCalled();
    expect(result.toolsUsed).toEqual([]);
    expect(result.content).toContain('cloud ERP suites');
  });
});
