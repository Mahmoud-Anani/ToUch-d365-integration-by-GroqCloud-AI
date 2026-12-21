# Existing System and Functionality

## Product position

**Implemented, source verified:** the project is a Node.js 20+ / TypeScript 5.9 / Express 5 application with a vanilla HTML/CSS/JavaScript browser client. The application is a read-only D365 F&O workspace: it exposes a live module browser and dashboard, deterministic summaries, a tool-using local AI assistant, spreadsheet upload/export, and optional phone QR scanning/pairing. It is more than a chat prototype, but it is not yet a verified production manufacturing execution or predictive platform.

The actual server does not use the VHD or connect to it by any intrinsically established means. Its configured URLs and network reachability determine deployment topology. The D365 environment and Ollama daemon must be reachable from the Node process. The project contains no evidence of Hyper-V management, VM discovery, GPU inventory, or D365 installation setup.

## Runtime and dependencies

`src/server.ts` loads configuration and runtime services, creates Express, selects HTTP or HTTPS when both certificate paths are configured, attaches WebSockets, listens, warms metadata asynchronously, and handles SIGINT/SIGTERM shutdown. `src/runtime.ts` composes the services in-process. `src/app.ts` owns middleware, routes, static serving, SSE chat, and final error conversion. This is a modular monolith, not microservices or MVC in a strict framework sense.

Production dependencies include Express, dotenv, MCP server SDK, ExcelJS, JSZip, QRCode, WebSocket, and Zod. TypeScript is compiled by `tsc`; `tsx` supports development/scripts; Vitest and Supertest are test tooling. The MCP command builds and starts a separate stdio server process. No external DB, queue, distributed cache, or frontend framework appears in package metadata.

## Feature coverage matrix

| Capability | State in source | Main implementation | Important boundary / gap |
|---|---|---|---|
| Local sign-in and sessions | Implemented | `src/auth/*`, `src/http/auth*` | Local JSON users and stateless signed cookies; roles are admin/analyst/viewer, but broad role-specific ERP entitlements are not evident. |
| D365 metadata discovery | Implemented | `src/metadata/*`, `src/d365/client.ts` | Service document + CSDL, parser/catalog/cache; live schema content depends on the configured tenant. |
| D365 browser | Implemented | `src/dashboard/modules.ts`, `src/dashboard/service.ts`, `/api/dashboard/*` | Fixed 15 entity-set module catalogue, paging/search/drilldown and spreadsheet export. Not an exhaustive module map. |
| Deterministic analytics | Implemented | `src/analytics/*`, `src/financial-leakage/*` | Bounded count/sum/avg/group/compare and threshold signals; assumptions, entity coverage and accounting definitions need business validation. |
| Conversational assistant | Implemented | `src/chat/*`, `src/ai/*` | Tool-mediated ERP reads, conversation ownership, optional local model selection, SSE progress then final answer. Not token streaming. |
| Business-domain tools | Implemented | `src/ai/tools.ts` | Sales, inventory, returns, period comparison, metric and record tools; exact supported semantics depend on the implementation and D365 metadata. |
| Attachments | Implemented | `src/ai/attachments.ts`, `src/spreadsheet/*` | Image and workbook limits are configured; workbook text can enter model context. Uploaded data is not independently verified ERP evidence. |
| QR / mobile scanning | Implemented | `src/device-connections/*`, `public/mobile-*` | Local network, HTTPS, pairing and WebSocket dependencies; scan-enabled targets are fixed dashboard entities or uploaded sheets. |
| MCP | Implemented | `src/mcp/local-server.ts` | Stdio server exposes the same read-only tools; client access and deployment policy are external concerns. |
| Audit trail | Partial/optional | `src/logger.ts`, `AUDIT_LOG_FILE` | Optional JSON-lines events; documented design says no ERP values. Not a centralized, tamper-evident enterprise audit service. |
| D365 write-back | Not implemented by inspected client | `src/d365/client.ts` | Client issues GET; no write workflow should be inferred. |
| Production order/BOM/route analytics | Not demonstrated in fixed dashboard catalogue | `src/dashboard/modules.ts` | Could be discoverable via live metadata or tool discovery, but actual tenant availability and correct semantics are unknown. |
| Quality and maintenance | Not demonstrated | — | Need ERP configuration/module/entity and/or MES/CMMS confirmation. |
| Forecasting / ML | Not implemented as verified | — | No training pipeline, feature store, forecast service, or model evaluation workflow found. |
| Department RBAC | Partial | `src/auth/users.ts`, `src/http/auth.ts` | Three account roles exist; no evidence of fine-grained per-entity, legal entity, financial field, or department policy end-to-end. |

## Backend module map

| Module | Purpose / links | Inputs and outputs / dependencies | Business relevance and limits |
|---|---|---|---|
| HTTP / application | [src/app.ts](../src/app.ts), [src/http](../src/http) | Browser HTTP requests → JSON, files, SSE; runtime service graph | Central route composition currently couples transport to service orchestration. |
| Runtime / config | [src/runtime.ts](../src/runtime.ts), [src/config.ts](../src/config.ts) | Env + optional injected test providers → wired services | Single-process composition; config stores limits and endpoints, but does not prove live availability. |
| D365 auth/client | [src/d365](../src/d365) | OAuth/static token + validated OData parameters → bounded GET data | Read-only ERP source; token configuration/perms remain deployment concerns. |
| Metadata/query | [src/metadata](../src/metadata), [src/query](../src/query) | Live CSDL/catalog + user/tool query intent → validated query/schema | Protects against invalid entity/property/filter paths; catalog freshness matters. |
| Analytics/dashboard | [src/analytics](../src/analytics), [src/dashboard](../src/dashboard) | Validated entity/filter/fields → bounded deterministic results | Makes current data browsable and aggregated; not a warehouse or historical snapshot system. |
| AI orchestration | [src/ai](../src/ai) | Prompt, bounded history/data, registered tool schema → answer and tool actions | Local model is an interpretation layer; validation and deterministic tools should own facts/math. |
| Conversation | [src/chat](../src/chat) | User-owned turns/files → persisted JSON or memory conversation | File persistence is single-node; retention and per-user ownership are implemented, enterprise archival is not. |
| Auth | [src/auth](../src/auth), [src/http/auth-routes.ts](../src/http/auth-routes.ts) | User file credentials → scrypt check, HMAC cookie | No external identity provider or admin lifecycle UI evidenced. |
| Financial leakage | [src/financial-leakage](../src/financial-leakage) | D365-derived values + configurable thresholds → severity findings | Deterministic rules, not audited finance statements; thresholds and formula/data mapping need sign-off. |
| Device connections | [src/device-connections](../src/device-connections) | Pair token, user, scan event → authenticated socket relay | LAN-only workflow; requires HTTPS for pairing route, session expiry and resource monitoring. |
| Spreadsheet | [src/spreadsheet](../src/spreadsheet) | Encoded workbook → bounded extracted tables / XLSX export | User-provided data can be incomplete or untrusted; not automatically reconciled to ERP. |

## Frontend

Entry points are `public/login.html` + `login.js` and `public/index.html` + `app.js`; styles are in `public/styles.css`, login and scanner styles, and mobile scanner scripts. UI is native DOM code, not React. `app.js` uses a centralized fetch helper, in-memory browser state, event handlers, bilingual string catalog and RTL direction, chart/table rendering, XLSX downloads, and SSE event parsing. `connection-provider.js` and device scripts support mobile pairing.

**Observed opportunity:** `app.js` is a very large single file and owns substantial rendering/state/event work; split by feature only during a planned change with regression coverage. Accessibility, keyboard behavior, screen-reader semantics and responsive behavior should receive a browser audit; presence of RTL strings does not establish full Arabic UX quality. Keep calculation and authorization on the backend.

## Existing business workflows

1. User signs in; browser obtains current session identity.
2. Dashboard requests module catalogue, overview and analysis, then record pages/drilldowns; user may export selected rows.
3. User asks a business question, optionally selects a local model or attaches image/spreadsheet; server stores a user-owned turn, runs intent/tool orchestration, queries bounded D365 data and asks Ollama for explanation.
4. Streaming endpoint sends `ready`, safe progress `status`, then `final`; errors yield a public `error` event. It is status streaming, not partial-token streaming.
5. User creates a QR pairing session; a phone connects over local HTTPS/WebSocket and submits scanned values for a selected target.
6. Financial leakage endpoint runs predefined threshold analyses with optional period/company filters.

## Identified coupling and open technical risk

- `src/app.ts` is a route and transport hub with direct access to most services; future modules should separate use cases/controllers without changing contracts blindly.
- JSON file state and in-process rate limits/sessions/pairings constrain horizontal scaling and availability.
- Tool and domain semantics are coupled to live D365 metadata and entity-specific knowledge; APIs should expose stable business DTOs before migration.
- `DASHBOARD_MODULES` and `FinancialLeakageService` are fixed business definitions. Duplicate formulas or different accounting meanings must be checked before expanding coverage.
- Browser code is monolithic; migration should preserve established interactions and bilingual behavior feature-by-feature.
- Read-only D365 access reduces write risk but does not itself provide least-privilege entity/field governance or user-specific ERP filtering.
