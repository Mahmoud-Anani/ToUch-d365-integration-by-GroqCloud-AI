# Architecture and Data Flows

## Verified current architecture

```mermaid
flowchart LR
  U[Browser user] -->|HTTPS or HTTP, same origin| E[Express 5 app\nrequest ID, headers, origin guard, limits, session]
  E --> A[Auth and route handlers]
  A --> D[Dashboard / analytics / leakage]
  A --> C[Chat service and agent]
  C --> T[Validated read-only tool registry]
  T --> M[Metadata catalog and query builder]
  M -->|OAuth bearer + OData GET| F[Dynamics 365 F&O]
  T --> N[Deterministic analytics]
  C -->|loopback /api/chat, stream:false| L[Ollama runtime\nconfigured local model profile]
  A --> J[JSON conversation and metadata files\nor in-memory options]
  A --> W[WebSocket device pairing\nLAN phone scanner]
  A --> X[Spreadsheet parse/export]
  T --> P[Local stdio MCP server\nshared tool registry, fixed identity]
```

The VM placement described by business context is not represented by code: the process needs routable configured D365 and loopback Ollama endpoints. A local Ollama URL resolves from the Node host's perspective. If Ollama is on a separate VM, this current loopback-only validation prevents direct remote access; any topology change is an architecture/security decision, not a code assumption.

`src/runtime.ts:76–176` composes the service graph in one Node process: config/logger → token provider → D365 client → metadata service → query builder → analytics → dashboard, financial leakage, tools, agent, chat and conversation store. There is no external database, queue or distributed cache in the inspected runtime.

## Startup and request lifecycle

`src/server.ts` → `createConfig()` → `createRuntime()` → `createApp()` → optional TLS HTTP server → attach WebSocket → listen. D365 metadata warm-up runs asynchronously after listening. Graceful shutdown closes sockets/server and has a 10-second forced exit.

Normal protected API path (`src/app.ts:120–198`): request ID → security headers → JSON parser/body limit → same-origin guard → auth identity middleware → auth router → global rate limit → public pairing callback → `requireSession` for remaining `/api` routes → route-specific chat/device/upload limit → route validation → service → safe error mapping. Login routes are mounted before the general protected API boundary.

### Route boundary evidence

| Boundary | Evidence | Consequence |
|---|---|---|
| Public health | `src/app.ts:124–158`, before `app.use(authMiddleware...)` at `:170` and `requireSession` at `:198` | Unauthenticated callers can read generic readiness, version, uptime and selected startup warnings. |
| Public auth and pairing callback | auth router mounted at `src/app.ts:171–179`; pairing callback at `:187–197` | Login/logout/me and the token-bearing pair callback are intentionally public. |
| Session-only `/api` | `src/app.ts:198` | Any valid session can reach dashboard, metadata, chat, leakage, spreadsheets and legacy `/api/users`; no route-level role guard was found. |
| Protected model catalog | `src/app.ts:200–206` | Actual configured model identifiers stay behind auth, unlike the generic health AI status. |
| Static/login pages | `src/app.ts:614–673` | Explicit public static allowlist; other HTML requests redirect to login or are served when authenticated. |

Chat path: user message/attachments/model → ownership and size checks in `ChatService` → prompt and conservative intent routing → registered tool schemas → model tool call → allow-listed server executor → metadata/query validation → D365 GET → bounded result → deterministic calculations as appropriate → model explanation → conversation persistence → public response. SSE sends `ready`, redacted `status`, then `final` or `error` (`src/app.ts:419–492`); it is status streaming, not partial-token streaming (`src/ai/ollama.ts:471`). Sources and data completeness should remain explicit in UX.

## Data ownership and trust boundaries

| Data | Owner/source | Current handling | Trust rule |
|---|---|---|---|
| ERP records and metadata | D365 tenant | Retrieved live; metadata cached locally; response size/paging bounded | D365 is source of truth; current service principal permissions may be broad. |
| Model answer | Local Ollama | Generated from prompt and supplied tool/file context | Untrusted explanation; it must not authorize queries or become the numerical source. |
| User accounts | Local JSON file | Scrypt hashes, in-memory loaded directory | Secure file ACL and provisioning/rotation are operational requirements. |
| Sessions and rate limits | Node process memory plus signed cookie | Stateless HMAC session token; in-process limiter | No centralized revocation store or cross-instance state. |
| Conversations/cache/audit | Local files when enabled | JSON cache/store and optional JSONL events; `writeChain` is instance-local (`src/chat/store.ts:71–75,193–224`) | Protect filesystem, retention, backup and deletion policies; one process must own the file. |
| Uploaded files | Authenticated browser user | Parsed within configured limits; selected workbook data can enter model context | Treat as unverified and potentially malicious/inaccurate. |
| Exported workbook rows | Browser request body | Bounded, escaped and formatted server-side (`src/dashboard/excel.ts:5–13,113–127`) | Rows are not re-queried; provenance label must not overstate verification. |
| Mobile scan messages | Paired local device | Pairing token, owner-bound session, WebSocket | LAN reachability and device identity are security boundaries. |
| MCP tool calls | Local stdio client | Shared tool registry with fixed `userId: 'local-mcp-client'` and suppressed audit (`src/mcp/local-server.ts:10–15,29–34`) | Local process is a privileged trust boundary; per-client identity/audit is absent. |

## ERP retrieval flow

```mermaid
sequenceDiagram
  participant B as Browser / dashboard / AI tool
  participant S as Express service
  participant Q as Metadata + QueryBuilder
  participant O as D365Client
  participant I as Entra token endpoint
  participant F as D365 OData
  B->>S: authenticated business request
  S->>Q: entity, fields and filters
  Q->>Q: resolve metadata and validate policy
  Q->>O: validated query
  O->>I: client-credentials token (cached; network retry)
  I-->>O: bearer token
  O->>F: GET /data/{EntitySet} with timeout and size limit
  F-->>O: OData JSON / nextLink / count
  O->>O: validate same-origin /data pagination; bounded page scan
  O-->>S: rows and completeness metadata
  S-->>B: transformed response / deterministic metrics
```

`src/d365/client.ts` has GET-only request construction (`origin/data` base), entity-name validation (`:165–184`), response byte limits (`:58–93`), timeout/cancellation (`:392–397,441–455`), nextLink origin/path pinning (`:95–107,350–356`) and one token refresh retry after D365 401 (`:425–432`). `fetchAllPages()` uses `$count`, `$top/$skip` or validated next links and reports `complete`, `scanned` and `totalMatches` (`:272–358`).

Token acquisition (`src/d365/auth.ts`): cached value with 60-second expiry skew (`:31,80–90`), concurrent refresh deduplication (`:97–107`), invalidation only for the failed token (`:110–116`), form-encoded client-credentials POST (`:136–160`), up to three attempts for network-level errors with short backoff (`:144–176`), structured failures for OAuth rejections (`:185–208`) and no token/secret logging. Static bearer mode has no expiry. A legacy `/api/users` endpoint calls the raw `UserODatasCollection` directly (`src/app.ts:496–502`) and is not part of the governed dashboard flow.

## AI analytical flow

```mermaid
sequenceDiagram
  participant U as User
  participant H as Express / ChatService
  participant A as Intent + Agent
  participant R as ToolRegistry
  participant D as Metadata / D365 / analytics
  participant L as Ollama
  U->>H: question, optional image/workbook, model
  H->>A: bounded conversation context
  A->>L: prompt and registered tools (non-streaming)
  L-->>A: answer or candidate tool call
  A->>R: registered name and arguments only
  R->>D: validated read-only request
  D-->>R: bounded evidence and completeness
  R-->>A: tool result
  A->>L: evidence and next tool turn (bounded iterations)
  L-->>A: explanation
  A-->>H: answer, evidence metadata, status
  H-->>U: safe progress then final answer
```

This is a single active local model profile per request, not a multi-model orchestrator. `AI_MODEL_REGISTRY` can expose profiles in a selector; task labels/capability flags are not proof of performance. Registry configuration is read in `src/config.ts:97,308,343–350`; Modelfiles refer to machine-specific local paths and are not portable deployment manifests.

The agent uses deterministic evidence gates: partial-notice and answer guards (`src/ai/agent.ts:81–89,99–120`), bounded tool calls/iterations (`:69–75`), forced retrieval when a lookup needs ERP evidence (`:660–720`) and guarded finalization (`:848`). `scripts/eval-six-chats.ts` records answers, tools, sources and timing but has no scoring rubric.

## Authentication / error flow

Login validates a file-backed user using scrypt and issues a stateless HMAC-SHA256 token in an HttpOnly, SameSite=Lax cookie (Secure when configured). Auth middleware re-resolves the user on each request. Same-origin checks protect state-changing browser requests, but requests without Origin/Sec-Fetch-Site are allowed by design (`src/http/security.ts:42–76`). Errors become typed public error bodies with request IDs (`src/app.ts:675–710`). The current `admin`/`analyst`/`viewer` role labels are not evidence of a complete business-domain authorization matrix.

## Report/export flow

Dashboard selection → authenticated export route → `DashboardService.exportRecords` → `buildRecordsWorkbook` → no-store XLSX response. Browser-selected rows and columns are bounded, validated for field-name shape and escaped against spreadsheet formulas (`src/dashboard/excel.ts`), but they are not re-queried from D365. Workbook upload is parsed into bounded tables/text. Neither uploaded nor exported data should be treated as canonical ERP evidence without source time, filters and completeness.

## Source evidence index

| Topic | Primary evidence | Status |
|---|---|---|
| Middleware/route order and public boundaries | `src/app.ts:114–206,608–673` | Implemented, source verified |
| Session-only authorization; no route role guard | `src/app.ts:198`; `src/auth/users.ts:6,89–94` | Implemented gap, source verified |
| Health readiness and constant AI configuration | `src/app.ts:124–158`; `src/runtime.ts:251` | Implemented gap, source verified |
| D365 OAuth/OData safety | `src/d365/auth.ts:31–221`; `src/d365/client.ts:58–107,165–184,272–432` | Implemented, source verified; live unknown |
| Query validation | `src/query/builder.ts:99–433`; `src/query/filter.ts:38–341` | Implemented, source verified |
| Metadata cache and stale fallback | `src/metadata/service.ts:64–146` | Implemented, source verified |
| Fixed dashboard coverage | `src/dashboard/modules.ts:32–264` | 15 entity sets, source verified |
| Deterministic leakage degradation | `src/financial-leakage/service.ts:279–833` | Implemented, source verified |
| Local AI evidence gates and non-streaming call | `src/ai/agent.ts:69–120,660–848`; `src/ai/ollama.ts:471,486` | Implemented, source verified |
| MCP trust boundary | `src/mcp/local-server.ts:10–39` | Implemented gap, source verified |
| Frontend localization/navigation defects | `public/index.html:112–113,394–409,466–467`; `public/app.js:834–843,1336–1459,5166–5168` | Implemented defect, source verified |

## Future target architecture (proposal)

```mermaid
flowchart LR
  Web[Next.js / TypeScript\nRTL and role-aware UX] --> API[NestJS API / BFF]
  API --> Auth[Identity + policy]
  API --> Domain[Application and domain services]
  Domain --> ERP[D365 adapter\nmetadata and governed query contracts]
  Domain --> Calc[Deterministic analytics / forecast services]
  Domain --> AI[AI orchestration\nmodel gateway + grounded tools]
  AI --> Local[Local model runtime]
  Domain --> Store[Durable relational store\nusers, audit, snapshots, jobs]
  Domain --> Queue[Optional job queue / scheduler]
  ERP --> F[D365 F&O]
```

Proposal only. Add storage/queue only after requirements for history, auditing, concurrency, refresh cadence and recovery are agreed. Preserve API contracts with adapters and migrate feature-by-feature.
