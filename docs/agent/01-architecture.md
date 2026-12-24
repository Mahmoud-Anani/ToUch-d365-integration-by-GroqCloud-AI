# 01 — Architecture (Phase 1, no code changes)

## Stack and run commands
- Node 24 / TypeScript CommonJS (`tsconfig.json`), Express 5 backend, plain HTML/CSS/JS frontend (`public/`), SQLite via `node:sqlite` for staging indexing, Zod for MCP input schemas, Vitest for tests, ESLint for lint.
- Commands from `package.json`: `npm run dev`, `npm run build`, `npm start`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run smoke:d365`, `npm run smoke:ollama`, `npm run eval:chats`, `npm run mcp`, `npm run hash-password`.
- Server binds `HOST` / `PORT` (default `0.0.0.0:3000`), HTTPS when `HTTPS_KEY_FILE` / `HTTPS_CERT_FILE` are set (`certs/`). Static user directory `config/users.json` (scrypt hashes, HMAC-signed session cookie).
- Current local environment (verified via real commands, no secrets printed):
  - `npm run typecheck`, `npm run build`, `npm test` (27 files / 419 tests) PASS on baseline.
  - `npm run lint` FAILS with 15 `@typescript-eslint/no-unused-vars` errors (baseline).
  - Ollama reachable at `http://127.0.0.1:11434`, installed models `d365-phi:latest`, `d365-local:latest`, `qwen-d365:latest`; active `OLLAMA_MODEL=d365-local`.
  - `.env` has `D365_BASE_URL`, `D365_TENANT_ID`, `D365_SCOPE`, `D365_CLIENT_ID`, `D365_CLIENT_SECRET`, HTTPS cert/key paths, but **no** `DATA_SOURCE` or `STAGING_DATA_DIR` (defaults are `live` and `staging`).
  - Microsoft Entra ID client-credentials token request succeeds (HTTP 200), but `GET {D365_BASE_URL}/data` times out even after 90 s; `npm run smoke:d365` FAILS with `D365Error: D365 request aborted`. LIVE data access is currently unreachable in this environment.

## Modules and DI (`src/runtime.ts`)
`createRuntime(config, options)` constructs `TokenProvider` → `D365Client`, `StagingStore` + `StagingClient`, `DataSourceRouter implements ErpReadClient`, then passes the **router** to all consumers:
- `MetadataService(dataSource)` — cached catalog (per-mode state map), CSDL XML parser, business-name lookup, related entities.
- `QueryBuilder(metadata, config)` — OData `$filter`, `$select`, `$orderby`, `$top`, `$skip`, `$count` validation/builder.
- `AnalyticsEngine(dataSource, metadata, queryBuilder, config)` — generic entity reads with alias resolution and aggregation.
- `ToolRegistry(metadata, queryBuilder, dataSource, analytics, config, logger)` → `Agent(provider, tools, config, logger)` → `ChatService`.
- `DashboardService`, `FinancialLeakageService`, `IntelligenceService` all receive `client: dataSource`, `metadata`, `queryBuilder`.
- `onModeChange` in `src/runtime.ts:205` invalidates `dashboard` and `intelligence` caches only (not `metadata` states beyond its own mode map, not `financialLeakage`, not `intelligence/erp.ts` dataset cache).

## Data source layer (`src/data-source/`)
- `router.ts`: `AsyncLocalStorage<DataSourceContext>` request-scoped mode; `DataSourceRouter` holds `userModes: Map<userId, mode>` and `defaultMode` from `DATA_SOURCE`; `resolveMode(requested, userId)` prefers header `x-data-source`, then `?dataSource=`, then user preference, then default; `validateMode` throws `ValidationError` when staging files missing or D365 unconfigured; `status()` catches invalid mode and reports a fallback display mode; no silent fallback in `active` getter.
- `staging-store.ts`: lazy per-entity SQLite index in `data/staging-index.sqlite`, streaming parser that looks for exact `'"value":['`, file signature (size + mtimeMs) invalidation, OData `$filter` translation, `$select`/`$orderby`/`$top`/`$skip`/`$count`, `dataAreaId` handling. Does not support direct arrays, `{"data":[...]}`, single-object files, or malformed-file diagnostics.
- `staging-client.ts`: `StagingClient implements ErpReadClient`, translates `getEntity`/`getAbsolute`/`fetchAllPages`/`count`/`getServiceDocument`/`getMetadataXml` onto `StagingStore`; `getMetadataXml` throws `ValidationError('Staging metadata is served as a catalog directly; CSDL XML is not used.')`.
- `aliases.ts`: hardcoded canonical D365 entity → staging file aliases (e.g. `PurchaseOrderLinesV2` → `PurchaseOrderLines`, `ReleasedProductsV2` → `ReleasedDistinctProducts`, `SalesOrderLines` → `CDSSalesOrderLines`).

## LIVE D365 layer (`src/d365/`)
- `auth.ts`: `TokenProvider` Entra ID `client_credentials` (or static `D365_TOKEN`), token caching with refresh margin, invalidation on 401, timeout.
- `client.ts`: `D365Client implements ErpReadClient`, `getServiceDocument`, `getMetadataXml`, `getEntity`, `getAbsolute`, `fetchAllPages` (`@odata.nextLink` paging), `count`, `validateUrl` / `validateEntitySet` allowlists, response size cap, retries on 429/timeouts, `cross-company=true` where needed, `dataAreaId` scoping via `D365_DATA_AREA`.

## API routes (`src/app.ts`, `src/http/`)
- Public: `GET /api/health`, `GET /login`, `GET /device-scan/:id`, `POST /api/auth/login`, `POST /api/device-connections/sessions/:id/pair`.
- Authenticated, inside `runWithDataSource` middleware (`src/app.ts:232`):
  - `GET|POST|DELETE /api/data-source` (status / switch / reset per user)
  - `GET /api/ai/models`, `GET /api/metadata/status|search|entities/:name|entities/:name/related`, `POST /api/metadata/refresh`
  - `GET|POST|PATCH|DELETE /api/conversations`, `POST /api/chat`, `POST /api/chat/stream`
  - `GET /api/users` (legacy `UserODatasCollection`)
  - `GET /api/dashboard/overview|analysis|analysis/:id/drilldown|modules|modules/:id/records`, `POST /api/dashboard/modules/:id/records/export`
  - `GET /api/financial-leakage/dashboard`
  - `src/http/intelligence-routes.ts`: `/api/intelligence/sources|executive|manufacturing|or/overview|or/history|or/:section|predictive|leakage|assistants|cross-department|reports|reports/export`
  - `POST /api/spreadsheets/upload|export`
  - Device connection session CRUD.

## UI pages (`public/`)
- `login.html` / `login.js` / `login.css`: username/password sign-in.
- `index.html` / `app.js` / `styles.css` / `connection-provider.js`: main dashboard, `#data-source-toggle` and `#data-source-status` in the meta strip, `apiHeaders()` sending `X-Data-Source`, `loadDataSource()` and `changeDataSource()` calling `/api/data-source`; module explorer, search, scan/QR pairing, Excel export.
- `intelligence.js` / `intelligence.css`: intelligence tabs; line 299 reads `localStorage.getItem('d365.dataSource')` for `X-Data-Source` instead of backend-authoritative status.
- `mobile-scan.html` / `mobile-scanner.js` / `qr-scanner.js` / `zxing-browser.min.js`: phone barcode/QR scanner.

## Every D365 / LLM call
- D365 OData calls originate in `src/d365/client.ts` (`TokenProvider` in `src/d365/auth.ts`), reached via `DataSourceRouter` from `MetadataService`, `QueryBuilder`, `AnalyticsEngine`, `ToolRegistry`, `DashboardService`, `FinancialLeakageService`, `IntelligenceService`, and `GET /api/users`. Entity sets used are declared in `src/dashboard/modules.ts`, `src/data-source/aliases.ts`, `src/intelligence/*`, and `src/financial-leakage/*`.
- Local LLM calls originate in `src/ai/ollama.ts`: `GET {OLLAMA_BASE_URL}/api/tags` (cached model probe) and `POST {OLLAMA_BASE_URL}/api/chat` (tool-enabled chat). `OllamaProvider` is wrapped by `Agent` (`src/ai/agent.ts`), which calls `ToolRegistry`, feeding only selected record subsets (bounded by `AI_MAX_RESULT_ROWS` / `AI_MAX_TOOL_RESULT_ROWS`).

## Environment variables (`src/config.ts`, `.env.example`)
- Data source: `DATA_SOURCE` (`live`|`staging`), `STAGING_DATA_DIR`, `STAGING_CACHE_FILE`.
- D365: `D365_BASE_URL` / `D365_URL`, `D365_TOKEN_URL`, `D365_TENANT_ID`, `D365_CLIENT_ID`, `D365_CLIENT_SECRET`, `D365_SCOPE`, `D365_TOKEN`, `D365_DATA_AREA`, `D365_PAGE_SIZE`, `D365_REQUEST_TIMEOUT_MS`, `D365_ANALYTICS_MAX_ROWS`, `D365_MAX_RESPONSE_BYTES`, `D365_INCLUDE_COUNT`, `D365_ENTITY_ALLOWLIST`, `D365_ENTITY_DENYLIST`, `D365_FIELD_ALLOWLIST`, `D365_FIELD_DENYLIST`.
- AI / Ollama: `AI_PROVIDER`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `AI_ACTIVE_MODEL`, `AI_MODEL_REGISTRY`, `AI_MODEL_LABEL`, `AI_TEMPERATURE`, `AI_TIMEOUT_MS`, `AI_MAX_COMPLETION_TOKENS`, `AI_NUM_CTX`, `AI_THINKING`, `AI_MAX_PROMPT_CHARS`, `AI_ENABLE_READ_ONLY`, `AI_MAX_TOOL_ITERATIONS`, `AI_MAX_RESULT_ROWS`, `AI_MAX_TOOL_RESULT_ROWS`, `AI_MAX_SCHEMA_FIELDS`, `AI_MAX_GROUPS`, `AI_MAX_HISTORY_MESSAGES`, `AI_MAX_CONTEXT_CHARS`, `AI_METADATA_CACHE_TTL`, plus chat attachment limits.
- Server/auth/session: `HOST`, `PORT`, `NODE_ENV`, `HTTPS_KEY_FILE`, `HTTPS_CERT_FILE`, `LOG_LEVEL`, `AUDIT_LOG_FILE`, `USERS_FILE`, `SESSION_SECRET`, `SESSION_TTL_MS`, `COOKIE_NAME`, `COOKIE_SECURE`, `APP_TRUST_USER_HEADER`, `LOGIN_RATE_LIMIT_MAX`, `LOGIN_RATE_LIMIT_WINDOW_MS`, `DEVICE_CONNECTION_*`, `CONVERSATION_*`, `METADATA_CACHE_DIR`, `METADATA_CACHE_TTL_MS`, `METADATA_MAX_BYTES`, `CHAT_EXCEL_*`, `CHAT_IMAGE_*`, `REQUEST_BODY_LIMIT`, `FINANCIAL_LEAKAGE_*`. Legacy `GROQ_API_KEY` etc. are explicitly ignored.

## Staging profile (`scripts/profile-staging.ts`, details in `docs/agent/staging-profile.txt`)
- 23 JSON files, ~2.5 GB total; **all** are OData `{"value":[{...}]}` exports (one has `@odata.context` before `"value"`). `dataAreaId` is `tch` in 22 files; `BatchJobs.json` has `CompanyAccounts` instead.
- Full streaming record counts summed across all 23 files: ~2.87 million records; largest `BatchJobs.json` 1,093,269 records / 517.72 MB. No parse failures with the corrected streaming profiler (`maxBuf` ≤ 6,390 chars, heap stayed 12–95 MB).
- No direct-array, `data`-wrapped, or single-record files exist in the current snapshot, but the requirement calls for handling those structures and bad files gracefully in `StagingStore`.
