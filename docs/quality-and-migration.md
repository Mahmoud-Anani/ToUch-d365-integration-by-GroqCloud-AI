# Quality Assessment and Migration Strategy

Assessment is source-based only. No penetration tests, live ERP calls, load runs, automated test runs or dependency installation were performed.

## Security findings

| ID | Severity | Evidence and impact | Recommendation / dependency |
|---|---|---|---|
| S01 | High | Local `admin/analyst/viewer` roles in `src/auth/users.ts`; route auth checks session, while fine-grained D365 tool/module grants are not evident. Shared service identity may expose broad ERP scope to any signed-in user. | Enforce role/department/legal-entity/entity/field policy server-side before every dashboard and tool query. Stakeholder permissions matrix and D365 least privilege required. |
| S02 | High | `D365_ENTITY_ALLOWLIST` and field policies are configurable, but `.env.example` comments indicate empty allowlist allows discovered entities. Admin configuration mistakes can widen access. | Production-safe allowlist by default, startup refusal for unset policy in production; review all data exposure, including `/api/users`, metadata and model selector. |
| S03 | High | `config/users.json` static local user directory; no external identity, MFA or user lifecycle workflow evidenced. | Decide identity source, provisioning, lockout/revocation and break-glass controls before wider deployment. Protect user file and session secret at OS level. |
| S04 | Medium | Same-origin guard, CSP, security headers, HttpOnly/SameSite cookie and body/rate limits exist in `src/http/*`; app can be configured on non-loopback and WebSockets/LAN access. | Validate reverse proxy, host validation, TLS/HSTS and WebSocket origin/auth in deployed topology. In-process rate limits do not coordinate multiple instances. |
| S05 | Medium | Workbook and image contents may be sent to local model (`src/chat`, `src/spreadsheet`, `src/ai/attachments.ts`). Local execution does not eliminate prompt injection or confidential data leakage. | Treat all uploaded/ERP text as untrusted; redact/minimize context, add injection evaluations, honor same authorization for rows and define retention. |
| S06 | Medium | Optional JSONL audit is local and not shown to be tamper-resistant/centralized; conversation JSON can include business text. | Define audit fields/retention, protect access, export to managed append-only store if required; keep ERP values out of audit. |

## Reliability and performance findings

| ID | Severity | Evidence / impact | Recommendation |
|---|---|---|---|
| R01 | High | File-backed conversations/cache and process-local sessions/rate-limits/pairing in `src/chat/store.ts`, `src/metadata/service.ts`, `src/http/rate-limit.ts`, device service. Restart/replica behavior can lose state or diverge. | Establish single-instance MVP SLO first; for multi-instance move durable state to shared storage and add migrations/backups/restore tests. |
| R02 | High | D365 reads are bounded by page size, max scan rows, timeout and response bytes, but valid heavy queries can still consume ERP capacity and synchronous request time. | Measure query latency/row caps; add per-domain budgets, concurrency control, explicit partial-result UX, cache policy and admin-visible upstream health. |
| R03 | Medium | Metadata cache improves startup/latency but can become stale after D365 customization. | Record catalog fingerprint/refresh time and detect schema drift before user-facing errors. |
| R04 | Medium | Ollama requests are non-streaming, may retry network/5xx and have per-request timeout/prompt limits; multiple concurrent turns may compete for constrained CPU/GPU/model memory. | Benchmark actual VHD/model concurrency; add admission control, queue/time budgets and cancellation metrics. Do not infer hardware capability from GGUF filenames. |
| R05 | Medium | Dashboard overview caches data and analysis runs many breakdown queries; source comment batches breakdown scans but latency/rate impact remains deployment-dependent. | Add per-endpoint timing, cache freshness labels and load measurements; bound concurrent ERP calls. |
| R06 | Medium | No durable background job/scheduler is evident. Reports or daily alerts would tie work to request lifecycle. | Introduce job processing only for agreed scheduled/long-running requirements, with idempotency and retry policy. |

## Quality and testing strategy

Repository has Vitest config and many suites under `tests/` for auth, app/routes, D365 client, config, metadata, query/filter, analytics, dashboard, chat/agent/Ollama, spreadsheet and device connections. Test names indicate financial leakage and ERP lifecycle acceptance coverage. This assignment did not run them; no pass status is claimed. Root README states a particular count that may be stale; derive current count only by running the suite in a designated validation task.

Recommended gates for future work:

- **Backend unit:** Jest or Vitest for NestJS providers, domain calculations, query policy, mapping and error cases. Use deterministic fixtures; property tests for percentage/rounding/variance boundaries.
- **API contract/integration:** Supertest against Nest app; DTO validation, ownership, RBAC, pagination/completeness, error envelopes, SSE, uploads/downloads. Generate OpenAPI and test compatibility.
- **D365:** mocked HTTP contract tests for OAuth expiry/401 refresh, metadata parsing, entity/filter rejection, nextLink origin pinning, caps, timeout and incomplete scans. Use sanitized tenant fixtures. Separate opt-in smoke tests with explicitly approved non-production tenant and read-only identity.
- **AI evaluation:** fixed Arabic/English questions and synthetic ERP fixtures; grounded answer/source citation, numeric reconciliation, abstention, prompt injection in records/files, access-policy bypass, model failure and latency. Human-rated manufacturing terminology. Keep model versions and prompts in eval records.
- **Frontend:** Playwright component/E2E coverage for login, dashboard drilldown/export, Arabic RTL, mobile scanner, network/API errors and keyboard/screen-reader behavior. Avoid production records.
- **Security:** automated dependency and static analysis, auth/session/CSRF/CSP tests, role matrix tests and safe upload fuzzing in isolated CI. Never probe live ERP destructively.
- **Operational:** smoke readiness, restore from backup, log/audit integrity, concurrency and latency budgets, graceful shutdown, and degraded dependency behavior.

## Target NestJS module map

| Proposed module | Current equivalent / responsibility | Candidate providers and contracts |
|---|---|---|
| Auth / Users / Authorization | `auth/*`, `http/auth*`; account/session plus explicit policy | UserRepository, SessionService/identity adapter, PolicyService, guards, auth DTOs; choose enterprise identity strategy. |
| ERP Integration / Metadata | `d365/*`, `metadata/*`; auth, OData, schema catalog | D365Client interface, TokenProvider, MetadataCatalog, refresh job, typed business adapters. |
| Query Governance | `query/*`; validate names/filters/limits | QueryPolicy, entity allowlist, DTOs, tenant/legal entity scope. |
| Analytics / Domain Intelligence | `analytics/*`, dashboard, financial leakage | Metric definitions, deterministic calculators, production/inventory/finance domain services and versioned DTOs. |
| AI / Model Providers / Orchestration | `ai/*`; local provider and constrained tool agent | LLMProvider, model registry, ToolExecutor, prompt registry, provenance and evaluation contract. |
| Conversations / Attachments | `chat/*`, `spreadsheet/*` | ConversationRepository, file processor, retention service, storage adapter. |
| Reports / Exports | dashboard/spreadsheet Excel services | Report DTOs, async job adapter only when needed, export limits. |
| Device Connections | `device-connections/*` | PairingService, gateway, token lifecycle and socket message DTO. |
| Audit / Configuration / Health | logger/config/status | Secret provider, structured audit sink, health indicators, configuration validation. |

These are candidate boundaries, not a commitment to create a module for every domain immediately. Avoid circular imports by making domain services depend on ERP interfaces and explicit DTOs, not Express or Ollama implementation classes.

## Next.js migration guidance

Map existing pages to authenticated dashboard, login, assistant, mobile scanner and exports. Use layouts for shared nav and RTL locale; server components for safe initial read-only views where useful and client components for charts, SSE, interactions, camera/WebSocket and upload. Keep KPI math, permissions, D365 access, prompt assembly and tool execution on the backend. Use typed API client generated from OpenAPI after contracts stabilize. Introduce route-level loading/error states; test Arabic direction, font/number/currency formatting and keyboard behavior. Do not mechanically convert every `app.js` function into a component; group by user workflow and preserve stable APIs.

## Incremental migration roadmap

| Phase | Prerequisite / deliverable | Main risk | Completion criteria |
|---|---|---|---|
| 1. Architecture stabilization | Data access/role matrix, metric dictionary, contract inventory, baseline evidence | Stakeholders disagree on permissions/metrics | Approved definitions, source map and migration test plan |
| 2. API/business separation | Stable DTOs and service interfaces around Express routes | accidental semantics change | Contract tests capture current routes and examples |
| 3. NestJS foundation | Config, logging, health, validation, auth seam, DI | dual-stack deployment complexity | New service boots in non-prod; security defaults documented |
| 4. ERP integration | Migrate token, OData, metadata and query policies | tenant-specific OData deviations | Fixture parity plus approved non-prod read-only smoke parity |
| 5. LLM integration | Provider interface, allowlisted tools, evidence DTOs | model/tool behavior drift | Eval suite parity, bounded timeout and failure handling |
| 6. Auth and authorization | Identity strategy and row/entity policy | broad shared-account exposure | role matrix tests pass; logout/revocation and audit verified |
| 7. Next.js foundation | typed API, locale/layout, auth path | cookies/CSRF and RTL regressions | secure login, navigation, accessibility baseline |
| 8. Feature-by-feature UI | dashboard, chat, export, scan workflows | UX regressions and endpoint drift | each feature parity sign-off and rollback path |
| 9. Integration testing | synthetic e2e + non-prod D365/model | environment variability | all critical journeys and failure modes pass |
| 10. Production readiness | capacity, backup, monitoring, runbooks, cutover | operational/data loss risk | SLO/load/security/restore criteria approved; staged cutover and rollback rehearsed |

Retain old endpoints during migration, use an adapter/strangler route, compare outputs for a defined period, then deprecate only with consumer evidence. Preserve read-only ERP contract and financial formulas exactly unless separately approved.
