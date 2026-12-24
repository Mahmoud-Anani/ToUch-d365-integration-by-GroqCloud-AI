import path from 'node:path';
import express, {
  type Express,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { randomUUID } from 'node:crypto';
import QRCode from 'qrcode';
import { toPublicError, isAbortError, ValidationError, NotFoundError } from './errors';
import type { AppServices } from './runtime';
import { runWithDataSource } from './data-source/router';
import type { DataSourceMode } from './config';
import { authMiddleware, requireSession } from './http/auth';
import { createAuthRouter } from './http/auth-routes';
import { RateLimiter, chatRateLimitMiddleware, rateLimitMiddleware } from './http/rate-limit';
import { requestIdMiddleware, sameOriginGuard, securityHeaders } from './http/security';
import { publicStatus, type AgentStatus } from './ai/status';
import { publicMessage } from './chat/service';
import type { PublicConversation } from './chat/types';
import { findDashboardModule } from './dashboard/modules';
import { discoverLanIpv4, isPrivateLanIpv4 } from './device-connections/network';
import { UPLOAD_SCAN_MODEL_ID, parseUploadedWorkbook } from './spreadsheet/service';
import { buildUploadWorkbook } from './spreadsheet/excel';
import { registerIntelligenceRoutes } from './http/intelligence-routes';

const VERSION = '2.0.0';
const MAX_METADATA_QUERY = 200;

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

function asyncHandler(handler: AsyncHandler): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

function parsePositiveInt(raw: unknown, fallback: number, max: number): number {
  if (typeof raw !== 'string' || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.max(1, Math.min(max, Math.trunc(value)));
}

function safeDownloadName(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'records';
}

function parseDataSourceMode(raw: unknown): DataSourceMode | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (raw === 'live' || raw === 'staging') return raw;
  throw new ValidationError('Invalid data source mode. Use "live" or "staging".');
}

function requireUserId(req: Request): string {
  if (!req.auth) throw new ValidationError('Authentication context is missing.');
  return req.auth.userId;
}

function pathParam(req: Request, name: string): string {
  const value = req.params[name];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function metadataSchemaResponse(
  services: AppServices,
  entityName: string,
  options: { fieldContains?: string; maxFields: number },
): Record<string, unknown> {
  const schema = services.metadata.getCatalogSync()?.getSchema(entityName, options);
  if (!schema) throw new NotFoundError('Entity not found in the D365 metadata catalog.');
  const catalog = services.metadata.getCatalogSync();
  return {
    entitySet: schema.entity.entitySet,
    entityType: schema.entity.entityType,
    description: schema.entity.description ?? null,
    metadataAvailable: schema.entity.metadataAvailable,
    keys: schema.entity.keys,
    propertiesTotal: schema.propertiesTotal,
    propertiesReturned: schema.properties.length,
    propertiesTruncated: schema.truncated,
    properties: schema.properties.map((property) => ({
      name: property.name,
      type: property.type,
      key: property.isKey,
      nullable: property.nullable,
    })),
    navigationTotal: schema.navigationTotal,
    navigation: schema.navigation.map((item) => ({
      name: item.name,
      targetType: item.targetType,
      isCollection: item.isCollection,
      targetEntitySets: catalog?.getEntitySetsForType(item.targetType) ?? [],
    })),
  };
}

function sendEvent(res: Response, event: string, data: unknown): boolean {
  if (res.writableEnded) return false;
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    return true;
  } catch {
    return false;
  }
}

function setupSse(res: Response): void {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
}

function lastMessage(conversation: PublicConversation) {
  return conversation.messages[conversation.messages.length - 1];
}

export function createApp(services: AppServices): Express {
  const { config, logger } = services;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ? 1 : false);

  app.use(requestIdMiddleware());
  app.use(securityHeaders(config));
  app.use(express.json({ limit: config.requestBodyLimit, strict: true }));

  app.get('/api/health', asyncHandler(async (req, res) => {
    const metadata = services.metadata.status();
    // Generic, browser-safe AI status: no provider names, model IDs or endpoints.
    const aiStatus = await services.aiStatus();
    let dataSource: ReturnType<typeof services.dataSource.status>;
    try {
      dataSource = services.dataSource.status();
    } catch {
      dataSource = {
        mode: services.dataSource.default,
        defaultMode: services.dataSource.default,
        readOnly: true,
        live: { configured: services.d365Configured, status: services.d365Configured ? 'ready' : 'unavailable' },
        staging: { available: false, entityCount: 0, indexedEntityCount: 0, totalRows: 0 },
        switchable: false,
      };
    }
    const ready =
      metadata.loaded &&
      services.aiConfigured &&
      aiStatus.available &&
      (services.d365Configured || dataSource.staging.available);
    res.json({
      application: 'Touch El-Zanouki Business Intelligence',
      status: ready ? 'ok' : 'degraded',
      version: VERSION,
      time: new Date().toISOString(),
      uptimeSeconds: Math.round((Date.now() - services.startedAt) / 1_000),
      readOnly: true,
      ai: {
        ...aiStatus,
        configured: services.aiConfigured,
      },
      d365: {
        configured: services.d365Configured,
        authMode: services.d365AuthMode,
      },
      dataSource: {
        mode: dataSource.mode,
        defaultMode: dataSource.defaultMode,
        stagingAvailable: dataSource.staging.available,
      },
      metadata: {
        ...metadata,
        ...(metadata.lastError ? { lastError: 'Last metadata refresh failed.' } : {}),
      },
      authRequired: true,
      // Startup warnings are operational; AI/provider details stay server-side.
      warnings: config.warnings.filter(
        (warning) =>
          !/ollama|AI_PROVIDER|AI_FALLBACK|GROQ|GEMINI|CEREBRAS|SAMBANOVA|OPENROUTER|HUGGINGFACE|cloud AI/i.test(
            warning,
          ),
      ),
    });
  }));

  const globalLimiter = new RateLimiter({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
  });
  const chatLimiter = new RateLimiter({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.chatMax,
  });

  app.use(sameOriginGuard());
  app.use(authMiddleware(services.sessions, services.users));
  app.use(
    '/api/auth',
    createAuthRouter({
      config,
      users: services.users,
      sessions: services.sessions,
      logger,
    }),
  );

  app.use('/api', rateLimitMiddleware(globalLimiter));

  const devicePublicLimiter = new RateLimiter({ windowMs: 60_000, max: 90 });
  const deviceCreateLimiter = new RateLimiter({ windowMs: 60_000, max: 10 });
  const spreadsheetUploadLimiter = new RateLimiter({ windowMs: 60_000, max: 15 });

  app.post('/api/device-connections/sessions/:id/pair', rateLimitMiddleware(devicePublicLimiter), asyncHandler(async (req, res) => {
    const body = (req.body ?? {}) as { pairingToken?: unknown; deviceLabel?: unknown };
    if (typeof body.pairingToken !== 'string') throw new ValidationError('Pairing token is required.');
    const paired = services.deviceConnections.pair(
      pathParam(req, 'id'),
      body.pairingToken,
      typeof body.deviceLabel === 'string' ? body.deviceLabel : 'Mobile device',
    );
    res.json(paired);
  }));

  app.use('/api', requireSession);

  // Every authenticated API request executes inside an isolated data-source
  // context so live and staging reads never mix, even under concurrency.
  app.use('/api', (req, res, next) => {
    try {
      // The selector must remain reachable even when the configured default
      // source is unavailable, so a user can choose an available source.
      if (req.path === '/data-source') return next();
      const requested = parseDataSourceMode(req.header('x-data-source')) ?? parseDataSourceMode(req.query.dataSource);
      const userId = req.auth?.userId;
      const mode = services.dataSource.resolveMode(requested, userId);
      runWithDataSource({ mode, userId }, () => next());
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/data-source', (req, res) => {
    const userId = requireUserId(req);
    res.json(services.dataSource.status(userId));
  });

  app.post('/api/data-source', (req, res) => {
    const mode = parseDataSourceMode((req.body as { mode?: unknown } | undefined)?.mode);
    if (!mode) throw new ValidationError('Field "mode" is required ("live" or "staging").');
    const userId = requireUserId(req);
    const status = services.dataSource.status(userId, mode);
    services.dataSource.setUserMode(userId, mode);
    logger.audit({
      action: 'data_source.switch',
      outcome: 'success',
      userRef: userId,
      metadata: { mode },
    });
    res.json(status);
  });

  app.delete('/api/data-source', (req, res) => {
    const userId = requireUserId(req);
    services.dataSource.resetUserMode(userId);
    logger.audit({
      action: 'data_source.reset',
      outcome: 'success',
      userRef: userId,
    });
    res.json(services.dataSource.status(userId));
  });

  // Separate from /api/health: model identifiers stay behind the auth boundary.
  app.get(
    '/api/ai/models',
    asyncHandler(async (req, res) => {
      res.json({ models: await services.aiModelCatalog() });
    }),
  );

  app.post('/api/device-connections/sessions', rateLimitMiddleware(deviceCreateLimiter), asyncHandler(async (req, res) => {
    const body = (req.body ?? {}) as { modelId?: unknown; connectionType?: unknown; theme?: unknown };
    if (typeof body.modelId !== 'string' || (body.connectionType !== undefined && body.connectionType !== 'qr-session')) {
      throw new ValidationError('Select a model for QR pairing.');
    }
    if (!req.secure) throw new ValidationError('Phone camera and WebSocket access require local HTTPS. Configure HTTPS_KEY_FILE and HTTPS_CERT_FILE, then reopen the app over HTTPS.');
    const isUploadedSheet = body.modelId === UPLOAD_SCAN_MODEL_ID;
    if (!isUploadedSheet) {
      const module = findDashboardModule(body.modelId);
      if (!module?.scanFields?.length) throw new ValidationError('The selected D365 model cannot receive scanned codes.');
    }
    const ownerId = requireUserId(req);
    const requestHost = (req.hostname ?? '').replace(/^\[|\]$/g, '');
    const lanIp = config.deviceConnections.lanIp ?? (isPrivateLanIpv4(requestHost) ? requestHost : discoverLanIpv4());
    if (!lanIp) throw new ValidationError('No private LAN IPv4 address was found. Set DEVICE_CONNECTION_LAN_IP to the laptop address on Phone A hotspot.');
    const created = services.deviceConnections.create(ownerId, body.modelId, 'qr-session');
    const port = config.port === 443 ? '' : `:${config.port}`;
    const pairingUrl = new URL(`https://${lanIp}${port}/device-scan/${created.sessionId}`);
    const theme = body.theme === 'dark' ? 'dark' : 'light';
    pairingUrl.hash = `pair=${created.pairingToken}&theme=${theme}`;
    try {
      const qrCode = await QRCode.toDataURL(pairingUrl.toString(), { width: 320, margin: 2, errorCorrectionLevel: 'Q' });
      logger.audit({ action: 'device_connection.create', outcome: 'success', userRef: ownerId, metadata: { connectionType: 'qr-session', modelId: body.modelId, lanIp } });
      res.status(201).json({ session: services.deviceConnections.get(ownerId, created.sessionId), pairingUrl: pairingUrl.toString(), qrCode });
    } catch (error) {
      services.deviceConnections.cancel(ownerId, created.sessionId);
      throw error;
    }
  }));

  app.get('/api/device-connections/sessions/:id', (req, res, next) => {
    try { res.json({ session: services.deviceConnections.get(requireUserId(req), pathParam(req, 'id')) }); }
    catch (error) { next(error); }
  });

  app.delete('/api/device-connections/sessions/:id', (req, res, next) => {
    try {
      const ownerId = requireUserId(req);
      services.deviceConnections.cancel(ownerId, pathParam(req, 'id'));
      logger.audit({ action: 'device_connection.cancel', outcome: 'success', userRef: ownerId });
      res.status(204).end();
    } catch (error) { next(error); }
  });

  app.get(
    '/api/metadata/status',
    (req, res) => {
      res.json({
        ...services.metadata.status(),
        aiConfigured: services.aiConfigured,
        d365Configured: services.d365Configured,
      });
    },
  );

  app.get(
    '/api/metadata/search',
    asyncHandler(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!q) throw new ValidationError('Query parameter "q" is required.');
      if (q.length > MAX_METADATA_QUERY) {
        throw new ValidationError(`Query must be at most ${MAX_METADATA_QUERY} characters.`);
      }
      const limit = parsePositiveInt(req.query.limit, 10, 25);
      const results = await services.metadata.search(q, limit);
      res.json({ query: q, count: results.length, results });
    }),
  );

  app.get(
    '/api/metadata/entities/:name',
    asyncHandler(async (req, res) => {
      const name = pathParam(req, 'name');
      if (!name || name.length > 200) throw new ValidationError('Invalid entity name.');
      const fieldContains =
        typeof req.query.fieldContains === 'string' ? req.query.fieldContains.trim() : undefined;
      if (fieldContains && fieldContains.length > 100) {
        throw new ValidationError('"fieldContains" must be at most 100 characters.');
      }
      const maxFields = parsePositiveInt(req.query.maxFields, config.ai.maxSchemaFields, 500);
      await services.metadata.getCatalog();
      res.json(
        metadataSchemaResponse(services, name, {
          ...(fieldContains ? { fieldContains } : {}),
          maxFields,
        }),
      );
    }),
  );

  app.get(
    '/api/metadata/entities/:name/related',
    asyncHandler(async (req, res) => {
      const name = pathParam(req, 'name');
      const limit = parsePositiveInt(req.query.limit, 40, 100);
      const result = await services.metadata.getRelated(name, limit);
      if (!result) throw new NotFoundError('Entity not found in the D365 metadata catalog.');
      res.json({
        entitySet: result.entity.entitySet,
        entityType: result.entity.entityType,
        related: result.related,
      });
    }),
  );

  app.post(
    '/api/metadata/refresh',
    asyncHandler(async (req, res) => {
      const started = Date.now();
      logger.audit({
        action: 'metadata.refresh',
        outcome: 'success',
        userRef: requireUserId(req),
        metadata: { ip: req.ip },
      });
      const status = await services.metadata.refresh();
      res.json({ ...status, durationMs: Date.now() - started });
    }),
  );

  app.get(
    '/api/conversations',
    asyncHandler(async (req, res) => {
      const conversations = await services.chat.listSummaries(requireUserId(req));
      res.json({ conversations });
    }),
  );

  app.post(
    '/api/conversations',
    asyncHandler(async (req, res) => {
      const title = (req.body as { title?: unknown } | undefined)?.title;
      const conversation = await services.chat.create(requireUserId(req), typeof title === 'string' ? title : undefined);
      res.status(201).json({ conversation });
    }),
  );

  app.get(
    '/api/conversations/:id',
    asyncHandler(async (req, res) => {
      const conversation = await services.chat.get(requireUserId(req), pathParam(req, 'id'));
      res.json({ conversation });
    }),
  );

  app.patch(
    '/api/conversations/:id',
    asyncHandler(async (req, res) => {
      const title = (req.body as { title?: unknown } | undefined)?.title;
      const conversation = await services.chat.rename(requireUserId(req), pathParam(req, 'id'), title);
      res.json({ conversation });
    }),
  );

  app.delete(
    '/api/conversations/:id',
    asyncHandler(async (req, res) => {
      await services.chat.delete(requireUserId(req), pathParam(req, 'id'));
      res.status(204).end();
    }),
  );

  app.post(
    '/api/chat',
    chatRateLimitMiddleware(chatLimiter),
    asyncHandler(async (req, res) => {
      const body = (req.body ?? {}) as {
        message?: unknown;
        conversationId?: unknown;
        locale?: unknown;
        images?: unknown;
        files?: unknown;
        model?: unknown;
      };
      const prepared = await services.chat.startTurn({
        userId: requireUserId(req),
        message: body.message as string,
        ...(body.images !== undefined ? { images: body.images } : {}),
        ...(body.files !== undefined ? { files: body.files } : {}),
        ...(body.model !== undefined ? { model: body.model } : {}),
        ...(typeof body.conversationId === 'string' ? { conversationId: body.conversationId } : {}),
        ...(body.locale === 'ar' || body.locale === 'en' ? { locale: body.locale } : {}),
      });

      try {
        const result = await services.chat.generate(prepared, {});
        const conversation = await services.chat.completeTurn(prepared, result);
        res.json({ conversation, message: lastMessage(conversation) });
      } catch (error) {
        await services.chat.touchAfterFailure(prepared);
        throw error;
      }
    }),
  );

  app.post(
    '/api/chat/stream',
    chatRateLimitMiddleware(chatLimiter),
    asyncHandler(async (req, res) => {
      const body = (req.body ?? {}) as {
        message?: unknown;
        conversationId?: unknown;
        locale?: unknown;
        images?: unknown;
        files?: unknown;
        model?: unknown;
      };
      const controller = new AbortController();
      let finished = false;
      let prepared: Awaited<ReturnType<typeof services.chat.startTurn>> | undefined;

      setupSse(res);
      const heartbeat = setInterval(() => {
        if (!res.writableEnded) {
          try {
            res.write(': ping\n\n');
          } catch {
            controller.abort();
          }
        }
      }, 15_000);
      heartbeat.unref?.();

      res.on('close', () => {
        if (!finished) controller.abort();
      });

      try {
        prepared = await services.chat.startTurn({
          userId: requireUserId(req),
          message: body.message as string,
          ...(body.images !== undefined ? { images: body.images } : {}),
          ...(body.files !== undefined ? { files: body.files } : {}),
          ...(body.model !== undefined ? { model: body.model } : {}),
          ...(typeof body.conversationId === 'string' ? { conversationId: body.conversationId } : {}),
          ...(body.locale === 'ar' || body.locale === 'en' ? { locale: body.locale } : {}),
        });

        sendEvent(res, 'ready', {
          conversationId: prepared.conversation.id,
          userMessage: publicMessage(prepared.userMessage),
          title: prepared.conversation.title,
          created: prepared.created,
        });

        const emitStatus = (update: AgentStatus): void => {
          // Progress is informational only. Never stream internal tool names,
          // entity sets, fields or query details to the browser.
          sendEvent(res, 'status', publicStatus(update));
        };

        const result = await services.chat.generate(prepared, {
          signal: controller.signal,
          emitStatus,
          ...(body.locale === 'ar' || body.locale === 'en' ? { locale: body.locale } : {}),
        });
        const conversation = await services.chat.completeTurn(prepared, result);
        finished = true;
        sendEvent(res, 'final', { conversation, message: lastMessage(conversation) });
        res.end();
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) {
          finished = true;
          if (!res.writableEnded) res.end();
          return;
        }
        if (prepared) await services.chat.touchAfterFailure(prepared);
        const publicError = toPublicError(error);
        logger.warn('Chat stream failed', {
          requestId: res.locals.requestId,
          code: publicError.body.error.code,
          status: publicError.status,
          errorName: error instanceof Error ? error.name : 'UnknownError',
          conversationId: prepared?.conversation.id,
        });
        finished = true;
        sendEvent(res, 'error', {
          ...publicError.body,
          ...(prepared ? { conversationId: prepared.conversation.id } : {}),
          requestId: res.locals.requestId,
        });
        if (!res.writableEnded) res.end();
      } finally {
        clearInterval(heartbeat);
      }
    }),
  );

  // Legacy endpoint kept for compatibility; now uses refreshed OAuth tokens.
  app.get(
    '/api/users',
    asyncHandler(async (req, res) => {
      const response = await services.client.getEntity('UserODatasCollection', { $top: '100' });
      res.json(response.data);
    }),
  );

  app.get(
    '/api/dashboard/overview',
    asyncHandler(async (req, res) => {
      const force = req.query.refresh === 'true' || req.query.refresh === '1';
      res.json(await services.dashboard.overview({ force }));
    }),
  );

  app.get(
    '/api/dashboard/analysis',
    asyncHandler(async (_req, res) => {
      res.json(await services.dashboard.analysis());
    }),
  );

  app.get(
    '/api/dashboard/analysis/:id/drilldown',
    asyncHandler(async (req, res) => {
      const key = typeof req.query.key === 'string' ? req.query.key : '';
      res.json(await services.dashboard.drilldown(pathParam(req, 'id'), key));
    }),
  );

  app.get('/api/dashboard/modules', (_req, res) => {
    res.json({ modules: services.dashboard.listModules() });
  });

  app.get(
    '/api/dashboard/modules/:id/records',
    asyncHandler(async (req, res) => {
      const search = typeof req.query.search === 'string' ? req.query.search : '';
      const top = parsePositiveInt(req.query.top, 25, 100);
      const scan = req.query.scan === 'true' || req.query.scan === '1';
      const skipRaw = typeof req.query.skip === 'string' ? Number(req.query.skip) : 0;
      const skip = Number.isFinite(skipRaw) ? Math.max(0, Math.trunc(skipRaw)) : 0;
      const result = await services.dashboard.records(pathParam(req, 'id'), {
        search,
        scan,
        top,
        skip,
      });
      res.json(result);
    }),
  );

  app.post(
    '/api/dashboard/modules/:id/records/export',
    asyncHandler(async (req, res) => {
      const moduleId = pathParam(req, 'id');
      const workbook = await services.dashboard.exportRecords(moduleId, req.body);
      const filename = `${safeDownloadName(moduleId)}-records-${new Date().toISOString().slice(0, 10)}.xlsx`;
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(workbook);
    }),
  );

  app.get(
    '/api/financial-leakage/dashboard',
    asyncHandler(async (req, res) => {
      const filters = {
        ...(typeof req.query.dateFrom === 'string' ? { dateFrom: req.query.dateFrom } : {}),
        ...(typeof req.query.dateTo === 'string' ? { dateTo: req.query.dateTo } : {}),
        ...(typeof req.query.compareDateFrom === 'string' ? { compareDateFrom: req.query.compareDateFrom } : {}),
        ...(typeof req.query.compareDateTo === 'string' ? { compareDateTo: req.query.compareDateTo } : {}),
        ...(typeof req.query.company === 'string' ? { company: req.query.company } : {}),
      };
      const dashboard = await services.financialLeakage.dashboard(filters);
      res.json(dashboard);
    }),
  );

  registerIntelligenceRoutes(app, services);

  app.post(
    '/api/spreadsheets/upload',
    rateLimitMiddleware(spreadsheetUploadLimiter),
    asyncHandler(async (req, res) => {
      res.json(await parseUploadedWorkbook(req.body));
    }),
  );

  app.post(
    '/api/spreadsheets/export',
    asyncHandler(async (req, res) => {
      const workbook = await buildUploadWorkbook(req.body);
      const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
      const source = typeof body.name === 'string' ? body.name.replace(/\.xls[mx]$/i, '') : 'uploaded-sheet';
      const filename = `${safeDownloadName(source)}-selected-${new Date().toISOString().slice(0, 10)}.xlsx`;
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(workbook);
    }),
  );

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'API route not found.' },
    });
  });

  const publicDir = path.join(__dirname, '..', 'public');
  const loginPage = path.join(publicDir, 'login.html');
  const publicStatic = new Set([
    '/login',
    '/login.html',
    '/login.js',
    '/login.css',
    // Shared design tokens and base components used by the login page.
    '/styles.css',
    '/touch-logo.png',
    '/mobile-scan.css',
    '/mobile-scanner.js',
    '/connection-provider.js',
    '/qr-scanner.js',
    '/zxing-browser.min.js',
    '/favicon.ico',
  ]);

  app.get(['/login', '/login.html'], (req, res) => {
    if (req.auth) {
      res.redirect('/');
      return;
    }
    res.sendFile(loginPage);
  });

  app.get('/device-scan/:id', (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(pathParam(req, 'id'))) { res.status(404).end(); return; }
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(path.join(publicDir, 'mobile-scan.html'));
  });

  app.use((req, res, next) => {
    if (publicStatic.has(req.path) || req.auth) {
      next();
      return;
    }
    if (req.method === 'GET' && req.accepts('html')) {
      const nextUrl = req.originalUrl.startsWith('/') ? req.originalUrl : '/';
      res.redirect(302, `/login?next=${encodeURIComponent(nextUrl)}`);
      return;
    }
    res.status(401).type('text').send('Authentication required');
  });

  app.use(
    express.static(publicDir, {
      index: 'index.html',
      maxAge: config.env === 'production' ? '1h' : 0,
      etag: true,
    }),
  );

  app.use((req, res) => {
    if (req.method === 'GET' && req.accepts('html')) {
      res.sendFile(path.join(publicDir, 'index.html'));
      return;
    }
    res.status(404).type('text').send('Not found');
  });

  app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) {
      if (!res.writableEnded) res.end();
      return;
    }

    const bodyParserError = error as { type?: string; status?: number };
    if (bodyParserError?.type === 'entity.too.large') {
      res.status(413).json({
        error: { code: 'VALIDATION_ERROR', message: 'Request body is too large.' },
      });
      return;
    }
    if (bodyParserError?.type === 'entity.parse.failed') {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Request body must be valid JSON.' },
      });
      return;
    }

    const publicError = toPublicError(error);
    if (publicError.body.error.retryAfterSeconds) {
      res.setHeader('Retry-After', String(publicError.body.error.retryAfterSeconds));
    }
    const meta = {
      requestId: res.locals.requestId ?? randomUUID(),
      method: req.method,
      path: req.path,
      status: publicError.status,
      code: publicError.body.error.code,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    };
    if (publicError.status >= 500) logger.error('Request failed', meta);
    else logger.debug('Request rejected', meta);
    res.status(publicError.status).json(publicError.body);
  });

  return app;
}
