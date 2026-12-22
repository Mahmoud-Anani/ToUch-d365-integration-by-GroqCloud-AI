# Quality Assessment and Migration Strategy

Assessment is source-based only. No penetration tests, live ERP calls, load runs, automated test runs, build or dependency installation were performed. Detailed evidence is in [findings-register.md](findings-register.md); this document summarizes quality posture and the migration approach.

## 1. Source-verified quality controls

| Control | Evidence | What it proves | What remains unknown |
|---|---|---|---|
| Read-only D365 client | `src/d365/client.ts` issues GET only; base is pinned to `/data`; entity-set names are validated; `@odata.nextLink` must remain same-origin under `/data` (`src/d365/client.ts:95–107,165–184,398–419`). | No ERP write path was found in the runtime client. | Postman collections contain PATCH/POST/DMF examples; they are reference artifacts, not executed app behavior. |
| Query governance | `src/query/builder.ts:99–113,228–433` validates entity, fields, order, top/skip and expand; `src/query/filter.ts:38–341` parses a restricted AST and rejects raw OData passthrough. | Filters cannot be arbitrary OData strings; unknown fields/functions are rejected. | Business correctness of entity/field mappings depends on live metadata and owner sign-off. |
| Bounded scans and completeness | `src/d365/client.ts:272–358` caps pages/rows and returns `complete`, `totalMatches`, `scanned`; `src/analytics/analytics.ts:164–220,300–430` labels partial scans. | Partial results are represented in data, not silently presented as totals. | UI must consistently surface those flags; F02 is still required for a full provenance envelope. |
| Token handling | `src/d365/auth.ts:80–134,144–221` caches token, deduplicates concurrent refresh, uses 60 s expiry skew, retries network-level token failures up to three attempts and does not log secrets. `src/d365/client.ts:425–432` refreshes once on 401. | Common token lifecycle cases have explicit code and tests. | Live Entra configuration, token audience and service-principal permissions are unverified. |
| Metadata cache | `src/metadata/service.ts:64–95,120–146` refreshes CSDL, persists locally and falls back to stale cache on refresh failure. | Startup and refresh behavior is defined. | Schema drift detection and freshness UX are not complete. |
| Deterministic analytics | `src/analytics/metrics.ts:14–189` and `src/financial-leakage/calculations.ts:1–124` encode formulas with zero/negative/mixed-currency guards. | Calculations are inspectable and deterministic where inputs are valid. | Accounting definitions, thresholds and source field semantics require owner approval. |
| Financial leakage degradation | `src/financial-leakage/service.ts:279–833` returns explicit unavailable/partial sections when required cost, date or movement fields are missing; no margin is fabricated. | Missing evidence is handled conservatively. | Actual detectability depends on the tenant's live metadata and posted data. |
| Conversation ownership | `src/chat/store.ts:81–135` filters by `userId` and checks ownership before mutation. | Per-user ownership is enforced in the store. | Cross-process locking, retention operations and enterprise archival are not implemented. |
| Repository tests | Vitest suites exist for D365 client, query builder/filter, metadata parser/service/catalog, analytics, dashboard, chat/agent/Ollama, spreadsheet, auth and financial leakage. | Test coverage targets many identified risk areas. | **Not run in this assignment**; pass status is Unknown. Root README counts may be stale. |

## 2. Security findings summary

| ID | Severity | Evidence and impact | Recommendation / dependency |
|---|---|---|---|
| S01 / SEC-01 | High | Local `admin/analyst/viewer` roles (`src/auth/users.ts`), session-only `/api` guard (`src/app.ts:198`), shared D365 identity (`src/runtime.ts`). | Enforce role/department/legal-entity/entity/field policy server-side before dashboard and tool queries. Requires stakeholder permissions matrix. |
| S02 / SEC-02 | High | D365 allow/deny lists are env-driven (`src/config.ts:621–624`); empty allowlist permits discovered entities per root README. | Production-safe explicit defaults and startup refusal for unset policy; review metadata, `/api/users` and model selector exposure. |
| S03 / SEC-03 | High | `config/users.json` static local user directory; no external identity, MFA or lifecycle workflow. | Decide identity source, provisioning, lockout/revocation and break-glass controls before wider deployment. |
| S04 / SEC-04,11 | Medium–High | Security headers and in-process rate limits exist; requests without Origin/Sec-Fetch-Site are allowed by design (`src/http/security.ts:42–46`); MCP stdio suppresses audit and uses fixed identity (`src/mcp/local-server.ts:10–15,29–34`). | Validate proxy/TLS/host/WebSocket controls; define non-browser auth; document MCP trust boundary and add non-stdout audit. |
| S05 / SEC-05,08,AI-01 | Medium | Workbook/image/ERP text may enter model context; evidence guards reduce but do not eliminate hallucination or prompt injection. | Treat external text as untrusted; add grounding, injection and abstention evaluations; enforce policy before retrieval. |
| S06 / SEC-06,09 | Medium–High | Optional JSONL audit is local; legacy `/api/users` returns raw D365 data to any session (`src/app.ts:496–502`). | Centralize audit, classify data, retire or govern legacy endpoint. |
| S07 / SEC-10,REL-07 | Medium | `/api/health` is public and `aiConfigured` is hardcoded true (`src/runtime.ts:251`). | Split liveness from dependency readiness; derive AI status from provider state. |
| S08 / SEC-12,UX-01 | Medium | Exports trust bounded client rows and label them as D365 records; leakage UI calls missing translation keys and shows raw IDs. | Re-query or relabel exports; complete EN/AR dictionaries with key-coverage tests. |

## 3. Reliability and performance summary

| ID | Severity | Evidence / impact | Recommendation |
|---|---|---|---|
| R01 / REL-01,08 | High | File-backed conversations/cache and process-local sessions, rate limits, pairings and write chains. Restart/multi-instance behavior can lose or overwrite state. | Establish single-instance MVP SLO first; for multi-instance move durable state to shared transactional storage and test backup/restore and concurrent writes. |
| R02 / REL-02 | High | D365 reads are bounded, but only 401 and token-network failures have retries; no circuit breaker. | Measure query latency; add per-domain budgets, concurrency control, selective idempotent retries, explicit partial-result UX and upstream health. |
| R03 / REL-03 | Medium | Metadata cache can become stale after D365 customization. | Record fingerprint/refresh time and detect schema drift before user-facing errors. |
| R04 / REL-04,AI-04 | Medium | Ollama is single-provider, non-streaming and local-only; no fallback; bounded agent loop. | Benchmark actual VHD/model concurrency; add admission control, time budgets, cancellation and metrics. Do not infer hardware capability from GGUF filenames. |
| R05 / REL-05,PERF-03 | Medium | Overview cache and multiple breakdown scans; latency and freshness remain deployment-dependent. | Add per-endpoint timing, freshness labels and load measurements; bound concurrent ERP calls. |
| R06 / REL-06 | Medium | No durable job/scheduler for briefings or alerts. | Introduce job processing only for agreed long-running requirements, with idempotency and retry policy. |
| R07 / PERF-01 | High | Valid heavy ERP queries can be truncated or slow; completeness flags exist but depend on UI and policy. | Enforce server-side filters, row budgets and selectivity guidance; surface partial results. |
| R08 / PERF-06,UX-03 | Low–Medium | `public/app.js` monolith and duplicated client-only limits. | Split by workflow, generate typed client from OpenAPI, virtualize large tables and keep enforcement server-side. |

## 4. Testing strategy

Repository has Vitest config and suites for auth, app/routes, D365 client, config, metadata, query/filter, analytics, dashboard, chat/agent/Ollama, spreadsheet, device connections, metrics and financial leakage. The eval harness `scripts/eval-six-chats.ts` writes answers/tools/sources to `data/eval-six-chats.json` but has no scoring rubric. **This assignment did not run any of them; no pass status is claimed.**

Recommended gates for future work:

- **Backend unit:** Vitest/Jest for NestJS providers, domain calculations, query policy, mapping and error cases. Use deterministic fixtures; property tests for percentage/rounding/variance boundaries.
- **API contract/integration:** Supertest against the Nest app; DTO validation, ownership, policy, pagination/completeness, error envelopes, SSE, uploads/downloads. Generate OpenAPI and test compatibility before changing routes.
- **D365:** mocked HTTP contract tests for OAuth expiry/401 refresh, metadata parsing, entity/filter rejection, nextLink origin pinning, caps, timeout and incomplete scans. Separate opt-in smoke tests with an approved non-production tenant and read-only identity (`npm run smoke:d365` exists but was not run).
- **AI evaluation:** fixed Arabic/English questions and synthetic ERP fixtures; grounded answer/source citation, numeric reconciliation, abstention, prompt injection in records/files, policy bypass, model failure and latency. Record model version, prompt version and hardware. Keep human-rated manufacturing terminology.
- **Frontend:** Playwright component/E2E coverage for login, dashboard drilldown/export, Arabic RTL, leakage localization key coverage, mobile scanner, network/API errors and keyboard/screen-reader behavior. Avoid production records.
- **Security:** automated dependency and static analysis, auth/session/CSRF/CSP tests, role matrix tests and safe upload fuzzing in isolated CI. Never probe live ERP destructively.
- **Operational:** smoke readiness, restore from backup, log/audit integrity, concurrent-write behavior, capacity and latency budgets, graceful shutdown, degraded dependency behavior.

## 5. Target NestJS module map

| Proposed module | Current equivalent / responsibility | Candidate providers and contracts |
|---|---|---|
| Auth / Users / Authorization | `auth/*`, `http/auth*`; account/session plus explicit policy | UserRepository, SessionService/identity adapter, PolicyService, guards, auth DTOs; choose enterprise identity strategy. |
| ERP Integration / Metadata | `d365/*`, `metadata/*`; auth, OData, schema catalog | D365Client interface, TokenProvider, MetadataCatalog, refresh job, typed business adapters. |
| Query Governance | `query/*`; validate names/filters/limits | QueryPolicy, entity allowlist, DTOs, tenant/legal-entity scope. |
| Analytics / Domain Intelligence | `analytics/*`, dashboard, financial leakage | Metric definitions, deterministic calculators, production/inventory/finance domain services and versioned DTOs. |
| AI / Model Providers / Orchestration | `ai/*`; local provider and constrained tool agent | LLMProvider, model registry, ToolExecutor, prompt registry, provenance and evaluation contract. |
| Conversations / Attachments | `chat/*`, `spreadsheet/*` | ConversationRepository, file processor, retention service, storage adapter. |
| Reports / Exports | dashboard/spreadsheet Excel services | Report DTOs, async job adapter only when needed, export re-query/provenance contract. |
| Device Connections | `device-connections/*` | PairingService, gateway, token lifecycle and socket message DTO. |
| MCP Gateway | `mcp/local-server.ts` | Explicit client identity, policy guard, non-stdout audit sink, tool contract parity. |
| Audit / Configuration / Health | logger/config/status | Secret provider, structured audit sink, per-dependency health indicators, config validation. |

These are candidate boundaries, not a commitment to create a module for every domain immediately. Avoid circular imports by making domain services depend on ERP interfaces and explicit DTOs, not Express or Ollama implementation classes.

## 6. Next.js migration guidance

Map existing pages to authenticated dashboard, login, assistant, mobile scanner and exports. Use layouts for shared nav and RTL locale; server components for safe initial read-only views where useful and client components for charts, SSE, interactions, camera/WebSocket and upload. Keep KPI math, permissions, D365 access, prompt assembly and tool execution on the backend. Use a typed API client generated from OpenAPI after contracts stabilize. Introduce route-level loading/error states; test Arabic direction, font/number/currency formatting and keyboard behavior. Resolve the `#chat-nav` / `#dashboard-go-chat` inconsistency intentionally rather than mechanically converting both. Do not translate every `app.js` function into a component; group by user workflow and preserve stable APIs.

## 7. Incremental migration roadmap

| Phase | Prerequisite / deliverable | Main risk | Completion criteria |
|---|---|---|---|
| 1. Architecture stabilization | Data access/role matrix, metric dictionary, contract inventory, baseline evidence, legacy endpoint consumer review | Stakeholders disagree on permissions/metrics | Approved definitions, source map and migration test plan |
| 2. API/business separation | Stable DTOs and service interfaces around Express routes | accidental semantics change | Contract tests capture current routes and examples |
| 3. NestJS foundation | Config, logging, health, validation, auth seam, DI | dual-stack deployment complexity | New service boots in non-prod; security defaults documented |
| 4. ERP integration | Migrate token, OData, metadata and query policies | tenant-specific OData deviations | Fixture parity plus approved non-prod read-only smoke parity |
| 5. LLM integration | Provider interface, allowlisted tools, evidence DTOs, eval rubric | model/tool behavior drift | Eval suite parity, bounded timeout and failure handling |
| 6. Auth and authorization | Identity strategy and row/entity policy | broad shared-account exposure | role matrix tests pass; logout/revocation and audit verified |
| 7. Next.js foundation | typed API, locale/layout, auth path | cookies/CSRF and RTL regressions | secure login, navigation, accessibility baseline, no raw translation keys |
| 8. Feature-by-feature UI | dashboard, chat, export, scan workflows | UX regressions and endpoint drift | each feature parity sign-off and rollback path |
| 9. Integration testing | synthetic e2e + non-prod D365/model | environment variability | all critical journeys and failure modes pass |
| 10. Production readiness | capacity, backup, monitoring, runbooks, cutover | operational/data loss risk | SLO/load/security/restore criteria approved; staged cutover and rollback rehearsed |

Retain old endpoints during migration, use an adapter/strangler route, compare outputs for a defined period, then deprecate only with consumer evidence. Preserve the read-only ERP contract and financial formulas exactly unless separately approved.
