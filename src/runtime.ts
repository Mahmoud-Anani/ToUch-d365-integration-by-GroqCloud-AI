import { readdirSync } from 'node:fs';
import type { AppConfig } from './config';
import { ConfigurationError } from './errors';
import { createLogger, type Logger } from './logger';
import { TokenProvider, type FetchLike, type TokenSource } from './d365/auth';
import { D365ODataProvider, type ErpDataProvider } from './d365/client';
import { StagingStore } from './data-source/staging-store';
import { StagingJsonProvider } from './data-source/staging-client';
import { DataSourceRouter } from './data-source/router';
import { MetadataService } from './metadata/service';
import { QueryBuilder } from './query/builder';
import { AnalyticsEngine } from './analytics/analytics';
import { ToolRegistry } from './ai/tools';
import { OllamaProvider } from './ai/ollama';
import { Agent } from './ai/agent';
import type { AIProvider, AIStatus, PublicAIModel } from './ai/types';
import type { MetadataCatalogData } from './metadata/types';
import { createConversationStore, type ConversationStore } from './chat/store';
import { ChatService } from './chat/service';
import { UserStore } from './auth/users';
import { SessionService } from './auth/session';
import { DashboardService } from './dashboard/service';
import { DeviceConnectionService } from './device-connections/service';
import { FinancialLeakageService } from './financial-leakage/service';
import { IntelligenceService } from './intelligence/service';

export interface RuntimeOptions {
  fetchImpl?: FetchLike;
  aiProvider?: AIProvider;
  conversationStore?: ConversationStore;
  initialCatalog?: MetadataCatalogData;
  logger?: Logger;
  intelligenceHistoryFilePath?: string;
}

export interface AppServices {
  config: AppConfig;
  logger: Logger;
  metadata: MetadataService;
  client: ErpDataProvider;
  dataSource: DataSourceRouter;
  queryBuilder: QueryBuilder;
  analytics: AnalyticsEngine;
  tools: ToolRegistry;
  agent: Agent;
  aiStatus: () => AIStatus | Promise<AIStatus>;
  /** Browser-safe model list for the selector, including Ollama availability. */
  aiModelCatalog: () => Promise<PublicAIModel[]>;
  chat: ChatService;
  conversationStore: ConversationStore;
  users: UserStore;
  sessions: SessionService;
  dashboard: DashboardService;
  deviceConnections: DeviceConnectionService;
  financialLeakage: FinancialLeakageService;
  intelligence: IntelligenceService;
  aiConfigured: boolean;
  d365Configured: boolean;
  d365AuthMode: 'clientCredentials' | 'static' | 'none';
  startedAt: number;
}

function createTokenSource(config: AppConfig, logger: Logger, fetchImpl?: FetchLike): {
  source: TokenSource;
  mode: 'clientCredentials' | 'static' | 'none';
} {
  if (!config.d365.baseUrl) {
    return {
      mode: 'none',
      source: {
        getToken: async () => {
          throw new ConfigurationError(
            'Dynamics 365 is not configured. Set D365_BASE_URL to the real environment URL.',
          );
        },
        invalidate: () => undefined,
      },
    };
  }

  const { clientId, clientSecret, staticToken } = config.d365;
  if (clientId && clientSecret) {
    return {
      source: new TokenProvider({
        tokenUrl: config.d365.tokenUrl,
        clientId,
        clientSecret,
        scope: config.d365.scope,
        staticToken,
        timeoutMs: config.d365.requestTimeoutMs,
        ...(fetchImpl ? { fetchImpl } : {}),
        logger,
      }),
      mode: 'clientCredentials',
    };
  }
  if (staticToken) {
    return {
      source: new TokenProvider({
        staticToken,
        timeoutMs: config.d365.requestTimeoutMs,
        ...(fetchImpl ? { fetchImpl } : {}),
        logger,
      }),
      mode: 'static',
    };
  }
  return {
    mode: 'none',
    source: {
      getToken: async () => {
        throw new ConfigurationError(
          'Dynamics 365 is not configured. Set D365_CLIENT_ID and D365_CLIENT_SECRET (recommended) or D365_TOKEN.',
        );
      },
      invalidate: () => undefined,
    },
  };
}

function createStagingStore(config: AppConfig, logger: Logger): StagingStore | undefined {
  try {
    const files = readdirSync(config.dataSource.stagingDir);
    if (!files.some((name) => name.toLowerCase().endsWith('.json'))) return undefined;
    return new StagingStore({
      dir: config.dataSource.stagingDir,
      cacheFile: config.dataSource.stagingCacheFile,
      logger,
    });
  } catch {
    return undefined;
  }
}

export function createRuntime(config: AppConfig, options: RuntimeOptions = {}): AppServices {
  const logger = options.logger ?? createLogger(config.logLevel, config.auditLogFile);
  const users = UserStore.load(config.auth.usersFile);
  const sessions = new SessionService({
    secret: config.auth.sessionSecret,
    ttlMs: config.auth.sessionTtlMs,
    cookieName: config.auth.cookieName,
    secure: config.auth.cookieSecure,
  });
  const token = createTokenSource(config, logger, options.fetchImpl);
  const d365Configured = Boolean(config.d365.baseUrl) && token.mode !== 'none';

  const client = new D365ODataProvider({
    baseUrl: config.d365.baseUrl || 'https://localhost',
    tokenProvider: token.source,
    timeoutMs: config.d365.requestTimeoutMs,
    maxResponseBytes: config.d365.maxResponseBytes,
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
    logger,
  });

  const stagingStore = createStagingStore(config, logger);
  const staging = stagingStore
    ? new StagingJsonProvider(stagingStore, { baseUrl: `staging://${config.dataSource.stagingDir}` })
    : undefined;
  const dataSource = new DataSourceRouter(client, staging, {
    defaultMode: config.dataSource.mode,
    d365Configured,
    logger,
  });

  const metadata = new MetadataService(dataSource, {
    cacheTtlMs: config.metadata.cacheTtlMs,
    cacheDir: config.metadata.cacheDir,
    maxBytes: config.metadata.maxBytes,
    baseUrl: config.d365.baseUrl,
    logger,
    defaultMode: config.dataSource.mode,
    ...(options.initialCatalog ? { initialCatalog: options.initialCatalog } : {}),
  });

  const queryBuilder = new QueryBuilder(metadata, config);
  const analytics = new AnalyticsEngine(dataSource, metadata, queryBuilder, config);
  const tools = new ToolRegistry(metadata, queryBuilder, dataSource, analytics, config, logger);
  const dashboard = new DashboardService({
    analytics,
    queryBuilder,
    client: dataSource,
    metadata,
    logger,
    searchMaxRows: config.d365.analyticsMaxRows,
    searchPageSize: config.d365.pageSize,
  });
  const financialLeakage = new FinancialLeakageService({
    client: dataSource,
    metadata,
    queryBuilder,
    config,
    logger,
    thresholds: config.financialLeakage,
  });
  const intelligence = new IntelligenceService({
    client: dataSource,
    metadata,
    queryBuilder,
    config,
    logger,
    ...(options.intelligenceHistoryFilePath ? { historyFilePath: options.intelligenceHistoryFilePath } : {}),
  });

  dataSource.onModeChange(() => {
    dashboard.invalidate();
    intelligence.invalidate();
  });

  const activeModelEntry =
    config.ai.modelRegistry.find((entry) => entry.model === config.ai.model) ??
    config.ai.modelRegistry[0];
  const localProvider = new OllamaProvider({
    baseUrl: config.ai.baseUrl,
    model: config.ai.model,
    temperature: config.ai.temperature,
    timeoutMs: config.ai.timeoutMs,
    maxCompletionTokens: config.ai.maxCompletionTokens,
    numCtx: config.ai.numCtx,
    thinking: config.ai.thinking,
    maxPromptChars: config.ai.maxPromptChars,
    publicModelLabel: config.ai.modelLabel,
    capabilities: {
      supportsTools: activeModelEntry?.supportsTools ?? true,
      tasks: activeModelEntry?.tasks ?? config.ai.providers[0]!.tasks,
      freeTier: 'verified',
      contextWindow: activeModelEntry?.contextWindow ?? config.ai.numCtx,
    },
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
    logger,
  });
  const provider = options.aiProvider ?? localProvider;
  const genericStatus: AIStatus = {
    configured: true,
    available: true,
    model: config.ai.modelLabel,
    requests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    totalTokens: 0,
    averageResponseMs: 0,
  };

  const agent = new Agent(provider, tools, config, logger);

  const conversationStore =
    options.conversationStore ??
    createConversationStore({
      persistent: config.conversations.store === 'file',
      ...(config.conversations.store === 'file' ? { filePath: config.conversations.filePath } : {}),
      maxPerUser: config.conversations.maxPerUser,
      retentionDays: config.conversations.retentionDays,
      logger,
    });

  const chat = new ChatService(conversationStore, agent, config, logger);

  const aiModelCatalog = async (): Promise<PublicAIModel[]> => {
    const installed = new Set(
      (await localProvider.installedModelNames()).map((name) => name.split(':')[0]?.toLowerCase()),
    );
    return config.ai.modelRegistry.map((entry) => ({
      model: entry.model,
      label: entry.label,
      role: entry.role,
      supportsTools: entry.supportsTools,
      supportsImages: entry.supportsImages,
      contextWindow: entry.contextWindow,
      active: entry.model === config.ai.activeModel,
      available: installed.has(entry.model.split(':')[0]?.toLowerCase() ?? ''),
    }));
  };

  const deviceConnections = new DeviceConnectionService({
    ttlMs: config.deviceConnections.sessionTtlMs,
    maxSessionsPerUser: config.deviceConnections.maxSessionsPerUser,
  });

  return {
    config,
    logger,
    metadata,
    client,
    dataSource,
    queryBuilder,
    analytics,
    tools,
    agent,
    aiStatus: () => provider.status?.() ?? genericStatus,
    aiModelCatalog,
    chat,
    conversationStore,
    users,
    sessions,
    dashboard,
    deviceConnections,
    financialLeakage,
    intelligence,
    aiConfigured: Boolean(options.aiProvider) || Boolean(config.ai.baseUrl),
    d365Configured,
    d365AuthMode: token.mode,
    startedAt: Date.now(),
  };
}
