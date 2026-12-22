# Existing System and Functionality

## Product position

**Implemented, source verified:** the project is a Node.js 20+ / TypeScript / Express 5 application with a vanilla HTML/CSS/JavaScript browser client. The application is a read-only D365 F&O workspace: it exposes a live module browser and dashboard, deterministic summaries, a tool-using local AI assistant, spreadsheet upload/export, and optional phone QR scanning/pairing. It is more than a chat prototype, but it is not yet a verified production manufacturing execution or predictive platform.

The actual server does not use the VHD or connect to it by any intrinsically established means. Its configured URLs and network reachability determine deployment topology. The D365 environment and Ollama daemon must be reachable from the Node process. The project contains no evidence of Hyper-V management, VM discovery, GPU inventory, or D365 installation setup.

## Runtime and dependencies

`src/server.ts` loads configuration and runtime services, creates Express, selects HTTP or HTTPS when both certificate paths are configured, attaches WebSockets, listens, warms metadata asynchronously, and handles SIGINT/SIGTERM shutdown. `src/runtime.ts:76–176` composes the services in-process. `src/app.ts:114–713` owns middleware, routes, static serving, SSE chat, and final error conversion. This is a modular monolith, not microservices or MVC in a strict framework sense.

Production dependencies in `package.json`: Express, dotenv, MCP server SDK, ExcelJS, JSZip, QRCode, WebSocket, @zxing/browser and Zod. TypeScript is compiled by `tsc`; `tsx` supports development/scripts; Vitest and Supertest are test tooling. The MCP command builds and starts a separate stdio server process. No external DB, queue, distributed cache, or frontend framework appears in package metadata.

## Request boundary inventory

| Boundary | Evidence | State |
|---|---|---|
| Request ID, security headers, JSON body limit | `src/app.ts:120–122` | Implemented for all requests. |
| Same-origin guard, auth identity, auth router, global rate limit | `src/app.ts:169–181` | Implemented; requests without Origin/Sec-Fetch-Site are allowed by design (`src/http/security.ts:42–76`). |
| Public health | `src/app.ts:124–158` | Public; generic readiness plus uptime/version/warnings. |
| Public phone pairing callback | `src/app.ts:187–197` | Pairing token is the capability; separate limiter. |
| Session-only `/api` boundary | `src/app.ts:198` | All remaining API routes require a session; no route-level role guard was found. |
| Protected model catalog | `src/app.ts:200–206` | Model identifiers are behind auth, unlike generic health. |
| Legacy raw user endpoint | `src/app.ts:496–502` | `UserODatasCollection` top 100 returned raw; no frontend consumer found. |
| Static/login/mobile scan pages | `src/app.ts:614–673` | Explicit public asset allowlist; otherwise authenticated app shell. |

## Feature coverage matrix

| Capability | State in source | Main implementation | Important boundary / gap |
|---|---|---|---|
| Local sign-in and sessions | Implemented | `src/auth/*`, `src/http/auth*` | Local JSON users and stateless signed cookies; roles are admin/analyst/viewer, but broad role-specific ERP entitlements are not evident. |
| D365 metadata discovery | Implemented | `src/metadata/*`, `src/d365/client.ts` | Service document + CSDL, parser/catalog/cache; live schema content depends on the configured tenant. |
| D365 browser | Implemented | `src/dashboard/modules.ts`, `src/dashboard/service.ts`, `/api/dashboard/*` | Fixed 15 entity-set module catalogue, 35 breakdown definitions, paging/search/drilldown and spreadsheet export. Not an exhaustive module map. |
| Deterministic analytics | Implemented | `src/analytics/*`, `src/financial-leakage/*` | Bounded count/sum/avg/group/compare and five threshold detectors; assumptions, entity coverage and accounting definitions need business validation. |
| Conversational assistant | Implemented | `src/chat/*`, `src/ai/*` | Tool-mediated ERP reads, conversation ownership, optional local model selection, SSE progress then final answer. Not token streaming. |
| Business-domain tools | Implemented | `src/ai/tools.ts` | Sales, inventory, returns, period comparison, metric and record tools; exact supported semantics depend on implementation and D365 metadata. |
| Attachments | Implemented | `src/ai/attachments.ts`, `src/spreadsheet/*` | Image and workbook limits are configured; workbook text can enter model context. Uploaded data is not independently verified ERP evidence. |
| QR / mobile scanning | Implemented | `src/device-connections/*`, `public/mobile-*` | Local network, HTTPS, pairing and WebSocket dependencies; scan-enabled targets are fixed dashboard entities or uploaded sheets. |
| MCP | Implemented | `src/mcp/local-server.ts` | Stdio server exposes the same read-only tools with fixed identity `local-mcp-client` and suppressed audit. |
| Audit trail | Partial/optional | `src/logger.ts`, `AUDIT_LOG_FILE` | Optional JSON-lines events; documented design says no ERP values. Not a centralized, tamper-evident enterprise audit service. |
| D365 write-back | Not implemented by inspected client | `src/d365/client.ts` | Client issues GET; no write workflow should be inferred. Postman write examples are references only. |
| Production order/BOM/route analytics | Not demonstrated in fixed dashboard catalogue | `src/dashboard/modules.ts` | Could be discoverable via live metadata or tool discovery, but actual tenant availability and correct semantics are unknown. |
| Quality and maintenance | Not demonstrated | — | Need ERP configuration/module/entity and/or MES/CMMS confirmation. |
| Forecasting / ML | Not implemented as verified | — | No training pipeline, feature store, forecast service, or scoring backtest found. `scripts/eval-six-chats.ts` records artifacts but has no rubric. |
| Department RBAC | Partial | `src/auth/users.ts`, `src/http/auth.ts` | Three account roles exist; no evidence of fine-grained per-entity, legal entity, financial field, or department policy end-to-end. |

## Backend module map

| Module | Purpose / links | Inputs and outputs / dependencies | Business relevance and limits |
|---|---|---|---|
| HTTP / application | [src/app.ts](../src/app.ts), [src/http](../src/http) | Browser HTTP requests → JSON, files, SSE; runtime service graph | Central route composition currently couples transport to service orchestration. |
| Runtime / config | [src/runtime.ts](../src/runtime.ts), [src/config.ts](../src/config.ts) | Env + optional injected test providers → wired services | Single-process composition; config stores limits and endpoints, but does not prove live availability. `aiConfigured` is hardcoded true at `src/runtime.ts:251`. |
| D365 auth/client | [src/d365](../src/d365) | OAuth/static token + validated OData parameters → bounded GET data | Read-only ERP source; token configuration/perms remain deployment concerns. |
| Metadata/query | [src/metadata](../src/metadata), [src/query](../src/query) | Live CSDL/catalog + user/tool query intent → validated query/schema | Protects against invalid entity/property/filter paths; catalog freshness matters. |
| Analytics/dashboard | [src/analytics](../src/analytics), [src/dashboard](../src/dashboard) | Validated entity/filter/fields → bounded deterministic results | Makes current data browsable and aggregated; not a warehouse or historical snapshot system. |
| AI orchestration | [src/ai](../src/ai) | Prompt, bounded history/data, registered tool schema → answer and tool actions | Local non-streaming model is an interpretation layer; validation and deterministic tools should own facts/math. |
| Conversation | [src/chat](../src/chat) | User-owned turns/files → persisted JSON or memory conversation | File persistence is single-node; retention and per-user ownership are implemented, enterprise archival is not. |
| Auth | [src/auth](../src/auth), [src/http/auth-routes.ts](../src/http/auth-routes.ts) | User file credentials → scrypt check, HMAC cookie | No external identity provider or admin lifecycle UI evidenced. |
| Financial leakage | [src/financial-leakage](../src/financial-leakage) | D365-derived values + configurable thresholds → severity findings | Deterministic rules, not audited finance statements; thresholds and formula/data mapping need sign-off. |
| Device connections | [src/device-connections](../src/device-connections) | Pair token, user, scan event → authenticated socket relay | LAN-only workflow; requires HTTPS for pairing route, session expiry and resource monitoring. |
| Spreadsheet | [src/spreadsheet](../src/spreadsheet) | Encoded workbook → bounded extracted tables / XLSX export | User-provided data can be incomplete or untrusted; not automatically reconciled to ERP. |
| MCP | [src/mcp/local-server.ts](../src/mcp/local-server.ts) | stdio tool calls → shared read-only tool registry | Local client trust boundary; audit suppressed to protect protocol stdout. |

## Frontend

Entry points are `public/login.html` + `login.js` and `public/index.html` + `app.js`; styles are in `public/styles.css`, login and scanner styles, and mobile scanner scripts. UI is native DOM code, not React. `app.js` uses a centralized fetch helper, in-memory browser state, event handlers, bilingual string catalog and RTL direction, chart/table rendering, XLSX downloads, and SSE event parsing. `connection-provider.js` and device scripts support mobile pairing.

**Source-verified issues and opportunities:**

- `public/app.js` is a very large single IIFE; split by feature only during a planned change with regression coverage.
- The leakage panel calls many `t('leakage_*')` keys that are absent from both dictionaries; `t()` returns the raw key (`public/app.js:834–843,1336–1459`). `data-i18n="leakage_title/hint"` in `public/index.html:466–467` has the same problem. This is a confirmed localization defect.
- `public/index.html:112–113` hides `#chat-nav`, while `:394–409` shows `#dashboard-go-chat`; `public/app.js:5166–5168` comments that both are hidden but still attaches a handler to the visible button. Resolve intentionally.
- Attachment, export and search caps are duplicated in browser code (`public/app.js:615,2327–2353,4499–4503`); they are usability aids, not authoritative server enforcement.
- ARIA labels, skip link, live regions, dialogs and RTL hooks exist (`public/index.html:19,25–26,194–198,702–727`), but no keyboard/screen-reader audit was run. Accessibility quality is **Unknown**.
- No frontend call was found for `/api/users`, metadata search/entity/related endpoints, plain `/api/chat`, or `POST /api/conversations`. Confirm with access logs before removal.

## Existing business workflows

1. User signs in; browser obtains current session identity.
2. Dashboard requests module catalogue, overview, analysis and leakage dashboard, then record pages/drilldowns; user may export selected rows.
3. User asks a business question, optionally selects a local model or attaches image/spreadsheet; server stores a user-owned turn, runs intent/tool orchestration, queries bounded D365 data and asks Ollama for a non-streaming explanation.
4. Streaming endpoint sends `ready`, safe progress `status`, then `final`; errors yield a public `error` event. It is status streaming, not partial-token streaming.
5. User creates a QR pairing session; a phone connects over local HTTPS/WebSocket and submits scanned values for a selected target.
6. Financial leakage endpoint runs five predefined threshold analyses with optional period/company filters.
7. Optional local stdio MCP client exposes the same tool registry to a desktop agent/tool host under a fixed identity.

## Identified coupling and open technical risk

- `src/app.ts` is a route and transport hub with direct access to most services; future modules should separate use cases/controllers without changing contracts blindly.
- JSON file state, instance-local write chains and in-process rate limits/sessions/pairings constrain horizontal scaling and availability.
- Tool and domain semantics are coupled to live D365 metadata and entity-specific knowledge; APIs should expose stable business DTOs before migration.
- `DASHBOARD_MODULES`, the 35 breakdown definitions and `FinancialLeakageService` are fixed business definitions. Duplicate formulas or different accounting meanings must be checked before expanding coverage.
- Browser code is monolithic and has at least one confirmed localization defect and one navigation inconsistency; migration should preserve established interactions and bilingual behavior feature-by-feature.
- Read-only D365 access reduces write risk but does not itself provide least-privilege entity/field governance or user-specific ERP filtering.
- `/api/health` is public and `aiConfigured` is constant `true`; operational readiness must not be inferred from that flag alone.
