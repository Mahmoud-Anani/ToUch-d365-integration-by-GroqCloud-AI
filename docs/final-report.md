# Final Discovery and Assessment Report

**Project:** Touch El Zenouki D365/LLM Business Intelligence MVP  
**Assessment date:** 21 December 2026  
**Method:** read-only repository inspection, source-level deep-dives, public-web research and documentation synthesis. No application code, configuration, ERP, VHD, infrastructure, package or credentials were changed or accessed. No live D365, Ollama, Hyper-V/VHD or endpoint test was run.

## Evidence labels

- **Implemented, source verified** — code path inspected in this repository.
- **Tested in repository** — a test file exists; it was not executed here, so pass status is Unknown.
- **Live verified** — none in this assignment.
- **Proposed** — roadmap/feature recommendation.
- **Unknown** — requires live system, metadata or stakeholder confirmation.

## 1. Executive summary

The repository contains a functioning **read-only D365 F&O decision-support MVP**, not merely a chatbot: it combines a 15-entity dashboard, 35 deterministic breakdowns, five financial-leakage detectors, a metadata-first query layer, a tool-grounded local Ollama assistant, spreadsheet interaction and QR phone scanning. The strongest engineering controls are GET-only ERP access, entity/field/filter validation, bounded scans, response-size caps, metadata caching with stale fallback, deterministic metric helpers, user-owned conversations and evidence gates in the agent.

The main blockers to broader production use are governance and operational maturity: no end-to-end employee-to-ERP policy, a raw legacy user endpoint, hardcoded AI readiness, public health exposure, local process-bound state, an MCP trust boundary without per-client identity/audit, a confirmed localization defect in the leakage panel, and no measured model or ERP performance. D365 production, quality, maintenance and forecasting domains are **Unknown**, not proven absent.

Recommended sequence: establish F01 policy and F02 provenance first, fix the small source-verified defects, run a baseline test/build/accessibility pass, validate D365 metadata and KPI definitions with owners, then pilot a governed executive exception board (F03) before expanding to production/quality analytics or migration.

## 2. Project understanding

The product is a modular Node.js/TypeScript/Express 5 monolith with a native HTML/CSS/JavaScript browser client. `src/runtime.ts:76–176` composes all services in one process; `src/app.ts:114–713` owns middleware, routes, static files and SSE; `src/server.ts` handles startup/TLS/WebSocket/shutdown. `package.json` shows no external database, queue, distributed cache or frontend framework.

Implemented workflows:

1. Local sign-in with scrypt credentials and stateless HMAC cookie sessions; roles are `admin`, `analyst`, `viewer` but only session presence is enforced at `src/app.ts:198`.
2. Dashboard over 15 fixed entity sets (`src/dashboard/modules.ts:32–264`) with overview, 35 breakdowns, drilldown, record search/scan and bounded XLSX export.
3. Five deterministic financial-leakage detectors with explicit unavailable/partial states when required fields are missing (`src/financial-leakage/service.ts:279–833`).
4. Chat over a read-only tool registry: metadata resolution, validated OData GETs, bounded evidence, local model explanation, user-owned conversations and SSE status events.
5. Spreadsheet upload/export and HTTPS LAN phone scanning/WebSocket pairing.
6. Optional stdio MCP server exposing the same tools under fixed identity `local-mcp-client` (`src/mcp/local-server.ts:10–39`).

The user-provided VHD/Hyper-V context is not represented by application code. The server needs routable D365 URLs and a loopback Ollama endpoint from the Node host's perspective (`src/config.ts:536–538`).

## 3. Architecture assessment

```mermaid
flowchart LR
  Browser[Browser / phone scanner] --> Express[Express 5\nrequest ID, headers, limits, session]
  Express --> PolicyGap[Session-only boundary\nno route-level role guard]
  Express --> Dashboard[Dashboard / analytics / leakage]
  Express --> Chat[Chat + SSE]
  Chat --> Agent[Intent / bounded agent]
  Agent --> Tools[Validated read-only tools]
  Tools --> Query[Metadata + QueryBuilder]
  Query --> D365[(D365 F&O OData)]
  Agent --> Ollama[Local Ollama\nnon-streaming /api/chat]
  Express --> Files[JSON conversations / metadata cache / audit]
  Express --> WS[WebSocket pairing]
  Tools --> MCP[Local stdio MCP\nfixed identity]
```

**Strengths, source verified:** clear service composition; D365 base pinned to `/data` with entity-name validation, byte cap, timeout, count/bounded paging and nextLink origin/path pinning (`src/d365/client.ts:58–107,165–184,272–358,398–432`); restricted filter AST (`src/query/filter.ts:38–341`); token caching/refresh with network retry and no secret logging (`src/d365/auth.ts:31–221`); metadata cache fallback (`src/metadata/service.ts:64–146`); deterministic completeness and metric guards; guarded final answers (`src/ai/agent.ts:81–120,848`).

**Weaknesses, source verified:** session-only `/api` access; public health with hardcoded `aiConfigured: true` (`src/app.ts:124–158`, `src/runtime.ts:251`); raw legacy `/api/users` (`src/app.ts:496–502`); same-origin guard allows requests without Origin/Sec-Fetch-Site (`src/http/security.ts:42–76`); instance-local file writes and in-process rate limits/pairings; MCP suppresses audit and uses a fixed user (`src/mcp/local-server.ts:10–15,29–34`); exports label client-supplied rows as D365 records without re-query (`src/dashboard/excel.ts:177–186`); `public/app.js` is a 5,463-line IIFE with confirmed localization and navigation inconsistencies.

Full evidence is in [architecture.md](architecture.md), [api-reference.md](api-reference.md), [findings-register.md](findings-register.md) and [existing-system.md](existing-system.md).

## 4. Dynamics 365 assessment

| Area | Assessment | Evidence / status |
|---|---|---|
| Access model | Entra client credentials preferred; static bearer legacy fallback. No user-delegated OAuth. Shared configured integration identity. | `src/d365/auth.ts:56–75,136–221`; `src/config.ts:467–523` |
| Read-only contract | GET only; controlled `/data` base; no write path in runtime client. | `src/d365/client.ts:149–184,398–419` |
| Query safety | Metadata-resolved entities/fields; restricted filter/order/expand/top validation; allow/deny policy. | `src/query/builder.ts:99–433`; `src/query/filter.ts:38–341` |
| Resilience | Bounded rows/bytes/timeouts; one 401 refresh; token network retries; no general circuit breaker. | `src/d365/client.ts:425–432`; `src/d365/auth.ts:144–176` |
| Metadata | Service document + CSDL parsed, cached locally, stale fallback on refresh failure. | `src/metadata/service.ts:11–146` |
| Mapped modules | 15 fixed entity sets, mostly master/reference, sales/returns/invoice headers, journals and finance reference data. | `src/dashboard/modules.ts:32–264` |
| Financial signals | Five detectors; explicit unavailable states when cost/date/movement fields are missing; source records attached. | `src/financial-leakage/service.ts:279–833` |
| Not evidenced | Production orders/BOM/routes, on-hand/aging history, PO lines/receipts, quality orders, maintenance assets/work orders, actual costing lines. | Unknown, not absent |

Live tenant configuration, legal entities, permissions, entity existence, field semantics, data quality and retention were not accessed. Postman collections include write/DMF examples, but they are reference artifacts and not called by the inspected runtime.

See [integrations.md](integrations.md) and [configuration-reference.md](configuration-reference.md).

## 5. AI assessment

The assistant is a **single-provider, local-only, non-streaming tool agent**. `src/config.ts:536–541,626–641` fixes one Ollama provider with no fallback; `src/ai/ollama.ts:471,486` posts `/api/chat` with `stream: false`; `src/ai/agent.ts:69–75` bounds calls/iterations. The SSE endpoint streams only coarse status (`src/app.ts:446–466`), not generated tokens.

Important controls: tool allowlist, no arbitrary SQL/JS/shell, metadata/query validation, bounded prompt/context/results, partial-result notices and answer guards (`src/ai/agent.ts:81–120,660–720,848`), prompt instructions that treat images/workbooks as non-ERP evidence (`src/ai/prompt.ts:20–80`), and user-owned conversations. These reduce but do not eliminate hallucination, prompt injection, unsupported causality or data exposure.

Gaps: no employee-specific policy before tools; no visible provenance envelope; no numeric reconciliation contract; no scoring rubric in `scripts/eval-six-chats.ts:19–81`; model labels are configuration hints, not benchmarks; hardware, installed versions, tool-call reliability, Arabic manufacturing quality and concurrency are Live Unknown.

Responsibility rule for the future platform: **deterministic tools and code own authoritative numbers; the LLM owns language, explanation and carefully bounded hypotheses.**

## 6. Company research

Public primary sources confirm that El Zenouki Group self-describes as an Egyptian manufacturer founded in 1964 with cookware and electrical appliances, multiple manufacturing units and vertically integrated production/distribution; its homepage states “Made in Egypt since 1964. Cooking in 18 countries today.” and lists Trueval, Zinox, Master, Top Chef and Touch ([El Zenouki About Us](https://elzenouki.com/about-us/), [homepage](https://elzenouki.com/), [Touch page](https://elzenouki.com/ez-touch), all reviewed 2026-12-21). Public Touch product pages show small electrical appliances such as kettles, mixers, choppers, ovens/grills, irons, fans and heaters ([Touch storefront](https://touchelzenouki.com/)).

The Touch contact page publishes a 10th-of-Ramadan headquarters address and hotline ([Touch Contact Us](https://touchelzenouki.com/contact-us/), reviewed 2026-12-21). This partly corroborates the business-provided location but does **not** prove which factory, ERP instance or VHD environment is analyzed. Employee counts, plant processes, capacity, pain points, D365 modules and data quality remain Unverified. A group Master-brand market announcement must not be transferred to Touch volumes.

Industry sources support staged digital maturity, governed cost/inventory visibility and low-cost incremental sensing; they are not evidence of Touch-specific problems. See [research.md](research.md) for the full source register, dates and fetch limitations.

## 7. Top feature recommendations

| Priority | Feature | Why now | Evidence / first validation |
|---|---|---|---|
| **P0** | F01 Governed data access and metric definitions | Session-only access plus shared ERP identity cannot support department-specific data rights or trusted KPIs. | Approve role × entity × field × legal-entity matrix and KPI owners; policy tests before tool execution. |
| **P0** | F02 Source freshness and reconciliation panel | Live/cached/partial results need scope, time and completeness visible before decisions. | Propagate existing completeness flags; agree freshness SLA and authoritative totals. |
| **P0 foundation / P1 rollout** | F14 Role-aware grounded assistant | Existing assistant has good tool/evidence boundaries but no employee policy or visible provenance. | F01/F02 first, then Arabic/English grounding and bypass evaluations. |
| **P1** | F03 Executive daily briefing / exception board | Dashboard and leakage signals exist but are not an accountable decision routine. | Confirm cadence, owners and exception precision; snapshot/job service likely required. |
| **P1** | F07 Inventory health | Product master and inventory intent exist; on-hand/aging mappings are unverified. | Validate dimensions, reservations, valuation and movement history. |
| **P1 conditional** | F05/F06 Production plan-vs-actual and consumption/scrap | High potential value for appliance manufacturing but no fixed production mapping. | Discover D365 production/costing modules and receipt/consumption semantics before UI work. |
| **P1 conditional** | F10 Cost variance bridge | Cost/margin alerts exist without an explained bridge. | Finance sign-off on standard/actual costing and ledger reconciliation. |
| Defer to P2/P3 | F08–F13, F15–F18 | Supplier, quality, maintenance, forecasting and simulation require histories, labels or sources not evidenced. | Run metadata/process discovery first; statistical baselines before LLM or ML. |

Full templates are in [feature-specifications.md](feature-specifications.md) and the ten-question practicality matrix in [feature-decision-checks.md](feature-decision-checks.md). No item is prioritized simply because it uses AI.

## 8. Technical improvements

Immediate source-level fixes:

1. **Policy before queries:** apply F01 at dashboard routes, metadata exposure and tool execution; remove or govern `/api/users` (SEC-09).
2. **Truthful readiness:** split public liveness from authenticated dependency readiness; derive AI status instead of `aiConfigured: true` (SEC-10/REL-07).
3. **Localization correctness:** add complete EN/AR `leakage_*` keys and a key-coverage test (UX-01).
4. **Navigation decision:** resolve hidden `#chat-nav` versus visible `#dashboard-go-chat` (UX-02).
5. **Export provenance:** re-query selected keys or relabel client-selected exports with scope/filter/time and completeness (SEC-12).
6. **MCP trust boundary:** explicit client identity, policy guard and audit to a non-stdout sink (SEC-11).
7. **State topology:** declare single-instance ownership or move conversations/pairings/rate limits to durable shared storage with lock/transaction tests (REL-01/08).
8. **ERP budgets:** per-domain row/concurrency budgets, selective idempotent GET retries, circuit breaker and partial-result UX (REL-02/PERF-01).
9. **Evaluation gate:** scoring rubric for grounded answers, numeric reconciliation, abstention, prompt injection and Arabic quality; record model/prompt/hardware versions (AI-02).
10. **Baseline verification:** run typecheck, lint, tests, build, smoke scripts (only with approved non-prod configuration), load test and accessibility audit. None were run in this assignment.

## 9. Future architecture (proposal)

```mermaid
flowchart LR
  Web[Next.js / TypeScript\nRTL, role-aware UX] --> API[NestJS API / BFF]
  API --> Auth[Identity + PolicyService]
  API --> Domain[Application / domain services]
  Domain --> ERP[D365 adapter\nmetadata + governed queries]
  Domain --> Calc[Deterministic analytics\n+ backtested forecasts]
  Domain --> AI[AI orchestration\nmodel gateway + grounded tools]
  AI --> Local[Local model runtime]
  Domain --> Store[(Relational store\nusers, audit, snapshots, jobs)]
  Domain --> Queue[Optional job queue]
  ERP --> F[D365 F&O]
```

Keep transport, domain and ERP boundaries explicit. Migrate feature-by-feature with adapters and output parity; preserve read-only ERP behavior and financial formulas unless separately approved. Add storage/queue only after history, audit, concurrency and recovery requirements are agreed. See [quality-and-migration.md](quality-and-migration.md) for the module map and ten-phase roadmap.

## 10. Documentation inventory

| Document | Purpose | Status |
|---|---|---|
| [README.md](README.md) | Documentation index, evidence labels and scope | Updated with final report link |
| [existing-system.md](existing-system.md) | Feature inventory, runtime, route boundaries, frontend observations | Updated with deep-dive evidence |
| [architecture.md](architecture.md) | Current/target architecture, middleware order, trust boundaries, evidence index | Updated |
| [api-reference.md](api-reference.md) | Route inventory, auth boundaries, curl/SSE examples, route evidence index | Updated |
| [integrations.md](integrations.md) | D365 auth/OData/query/metadata and local AI assessment, test register | Updated |
| [research.md](research.md) | Company facts, industry context, source register and limitations | Updated after citation validation |
| [feature-recommendations.md](feature-recommendations.md) | P0–P3 feature register | Existing; retained |
| [feature-specifications.md](feature-specifications.md) | Full-template F01–F18 specifications | Added |
| [feature-decision-checks.md](feature-decision-checks.md) | Ten-question practicality matrix for F01–F18 | Added |
| [findings-register.md](findings-register.md) | SEC/REL/PERF/UX/AI findings with file:line evidence | Added and consolidated |
| [configuration-reference.md](configuration-reference.md) | Env var names/purposes only; no secret values | Added and source-checked |
| [product-vision.md](product-vision.md) | Strategic vision with 18 practical business scenarios | Existing; verified scenario count |
| [quality-and-migration.md](quality-and-migration.md) | Quality/testing strategy, module map, Next.js/NestJS migration | Updated |
| [quality-report.md](quality-report.md) | Completed/incomplete deliverables, weak evidence, final QA checks | Updated |
| [final-report.md](final-report.md) | This consolidated assessment | Added |

## 11. Immediate next steps

1. Hold a stakeholder workshop (operations, production, inventory, procurement, quality, maintenance, finance, IT/security) and choose three measurable decisions to improve.
2. Obtain sanitized D365 metadata, legal-entity list and least-privilege role matrix; validate fixed entity/field mappings and relationships.
3. Reconcile dashboard and leakage figures against signed-off finance/operations reports; approve KPI definitions, denominators, units and currencies.
4. Fix SEC-09, SEC-10, UX-01 and UX-02 in a controlled change with contract/UI tests; confirm legacy endpoint consumers first.
5. Run typecheck, lint, tests, build, non-prod smoke and accessibility baseline; record versions and results.
6. Benchmark installed local model profiles on synthetic Arabic/English grounded questions at expected concurrency; create the evaluation rubric.
7. Implement F01/F02, then pilot F03 with an owner, baseline, review cadence, precision target and rollback criteria.
8. Only after data discovery, evaluate F05/F06/F07/F10; keep forecasting, predictive maintenance and simulation in later phases.

Final QA status, open questions and evidence weaknesses are recorded in [quality-report.md](quality-report.md).
