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
  C -->|loopback HTTP /api/chat| L[Ollama runtime\nconfigured local model profile]
  A --> J[JSON conversation and metadata files\nor in-memory options]
  A --> W[WebSocket device pairing\nLAN phone scanner]
  A --> X[Spreadsheet parse/export]
  T --> P[Local stdio MCP server\nshared tool registry]
```

The VM placement described by business context is not represented by code: the process needs routable configured D365 and loopback Ollama endpoints. A local Ollama URL resolves from the Node host's perspective. If Ollama is on a separate VM, this current loopback-only validation prevents direct remote access; any topology change is an architecture/security decision, not a code assumption.

## Startup and request lifecycle

`server.ts` → `createConfig()` → `createRuntime()` → `createApp()` → optional TLS HTTP server → attach WebSocket → listen. D365 metadata warm-up runs asynchronously after listening. Graceful shutdown closes sockets/server and has a 10-second forced exit.

Normal protected API path: request ID → security headers → JSON parser/body limit → same-origin guard → session identity middleware → global rate limit → `requireSession` for `/api` → route-specific chat/device/upload limit → route validation → service → safe error mapping. Login routes are mounted before the general protected API boundary. `/api/health` and the pairing callback are registered before `requireSession` and are public; the pairing token is its capability check. Review health response and LAN exposure in deployment.

Chat path: user message/attachments/model → ownership and size checks in ChatService → prompt and conservative intent routing → registered tool schemas → model tool call → allow-listed server executor → metadata/query validation → D365 GET → bounded result → deterministic calculations as appropriate → model explanation → conversation persistence → public response. SSE sends status updates with internal tool and entity details stripped. Sources and data completeness should remain explicit in UX.

## Data ownership and trust boundaries

| Data | Owner/source | Current handling | Trust rule |
|---|---|---|---|
| ERP records and metadata | D365 tenant | Retrieved live; metadata cached locally; response size/paging bounded | D365 is source of truth; current service principal permissions may be broad. |
| Model answer | Local Ollama | Generated from prompt and supplied tool/file context | Untrusted explanation; it must not authorize queries or become the numerical source. |
| User accounts | Local JSON file | Scrypt hashes, in-memory loaded directory | Secure file ACL and provisioning/rotation are operational requirements. |
| Sessions and rate limits | Node process memory plus signed cookie | Stateless HMAC session token; in-process limiter | No centralized revocation store or cross-instance state. |
| Conversations/cache/audit | Local files when enabled | JSON cache/store and optional JSONL events | Protect filesystem, retention, backup and deletion policies. |
| Uploaded files | Authenticated browser user | Parsed within configured limits; selected workbook data can enter model context | Treat as unverified and potentially malicious/inaccurate. |
| Mobile scan messages | Paired local device | Pairing token, owner-bound session, WebSocket | LAN reachability and device identity are security boundaries. |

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
  O->>I: client-credentials token (cached; retry network errors)
  I-->>O: bearer token
  O->>F: GET /data/{EntitySet} with timeout and size limit
  F-->>O: OData JSON / nextLink / count
  O->>O: validate same-origin /data pagination; bounded page scan
  O-->>S: rows and completeness metadata
  S-->>B: transformed response / deterministic metrics
```

`src/d365/client.ts` has GET-only request construction, URL/entity-name validation, response byte limits, timeout/cancellation, and one token refresh retry for D365 401. `fetchAllPages` uses `$count`, `$top/$skip` or validated next links and reports completeness. Token acquisition in `src/d365/auth.ts` retries network failures up to three times with short backoff; this is not a general D365 5xx retry policy.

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
  A->>L: prompt and registered tools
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

This is a single active local model profile per request, not a multi-model orchestrator. `AI_MODEL_REGISTRY` can expose profiles in a selector; task labels/capability flags are not proof of performance. Source model files name Qwen3.5-4B Q4_K_M with a vision projector and Phi-4-mini-instruct Q8_0 as text-only, but the absolute GGUF paths and runtime inventory are machine-specific and not independently verified here.

## Authentication / error flow

Login validates a file-backed user using scrypt and issues a stateless HMAC-SHA256 token in an HttpOnly, SameSite=Lax cookie (Secure when configured). Auth middleware re-resolves the user on each request. Same-origin checks protect state-changing browser requests. Errors become typed public error bodies; request IDs are returned for support. The current `admin`/`analyst`/`viewer` role labels are not evidence of a complete business-domain authorization matrix.

## Report/export flow

Dashboard selection → authenticated export route → server-side `DashboardService.exportRecords` → ExcelJS workbook → no-store XLSX response. Spreadsheet upload is parsed into bounded tables/text. Do not treat workbook content as canonical ERP data; source dates, units, currencies and reconciliation must be visible in any future report.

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
