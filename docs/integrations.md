# Dynamics 365 F&O and Local AI Assessment

Status labels: **Implemented, source verified** for code paths read here; **Tested in repository** where a test exists (not run in this assignment); **Live unknown** for tenant, model and VHD behavior; **Proposed** for any roadmap item.

## 1. D365 integration (source verified, live unknown)

### 1.1 Authentication and request behavior

| Area | Evidence | Assessment |
|---|---|---|
| Auth modes | `src/d365/auth.ts:13–24,56–75,86–95,136–221` | Entra client-credentials OAuth with cached token, or a legacy static bearer token. No interactive user-delegated OAuth is evidenced. |
| Token endpoint and audience | `src/config.ts:482–523`; `src/d365/auth.ts:61–71` | Token URL can be derived from `D365_TENANT_ID`; scope can be derived from the D365 base URL. Explicit values are validated/warned. |
| Token lifecycle | `src/d365/auth.ts:31,80–134,144–176` | 60-second expiry skew, concurrent-refresh dedupe, failed-token invalidation, up to three network attempts with short backoff, structured OAuth errors, no token/secret logging. |
| OData client | `src/d365/client.ts:58–107,149–184,259–265,272–358,398–432,470–487` | GET only; `/data` base; validated entity-set names; response byte cap; timeout/cancellation; `@odata.count`; bounded paging with same-origin/path nextLink checks; one 401 refresh+retry; structured upstream error mapping. |
| Retry boundary | `src/d365/auth.ts:144–176`; `src/d365/client.ts:425–432` | Retries cover token network failures and D365 401 only. No general 5xx retry, circuit breaker or bulkhead is evidenced. |
| Diagnostics/redaction | `src/d365/client.ts:28–56,305–327,433–488`; `src/logger.ts` | Request diagnostics redact user/pass/query/fragment; no payload values are logged. Live log configuration remains unverified. |

`npm run smoke:d365` exists (`scripts/smoke-d365.ts:1–45`) and performs read-only service-document, metadata and one-record checks, but it was **not run** in this assignment. `LIVE_VERIFICATION_REPORT.md` is a historical document, not evidence of current live behavior.

### 1.2 Query, metadata and analytics governance

| Control | Evidence | Assessment |
|---|---|---|
| Entity and field validation | `src/query/builder.ts:99–113,228–314,327–433` | Unknown/disallowed entities and fields are rejected; select, order, expand, top and skip are bounded. Empty allowlist behavior is a deployment risk (SEC-02). |
| Filter safety | `src/query/filter.ts:38–341` | Restricted AST parser supports comparisons, `and/or/not`, parentheses, literals and `contains/startswith/endswith`; raw OData passthrough is not accepted except empty. Tests exist for injection patterns. |
| Metadata discovery | `src/metadata/parser.ts:110–360`; `src/metadata/service.ts:11–146`; `src/metadata/catalog.ts` | Service document + CSDL parsed into entity/property/navigation catalog; local `metadata-cache.json`; stale fallback on refresh failure; searchable catalog with business resolver. |
| Business resolver | `src/metadata/business.ts:1–220` | Deterministic English/Arabic token mapping to candidate domains/fields. It resolves candidates from metadata; it does not prove business correctness. |
| Completeness reporting | `src/d365/client.ts:309–347`; `src/analytics/analytics.ts:109–121,164–220,300–430` | Partial scans are labeled; `complete` is true only when fully scanned or server count proves the bound. Zero count is distinguished from unavailable. |
| Metric guards | `src/analytics/metrics.ts:14–189`; `src/financial-leakage/calculations.ts:1–124` | Zero/negative denominators and non-finite values are guarded; mixed currency is not silently summed. |
| Financial leakage detectors | `src/financial-leakage/service.ts:279–833` | Five deterministic detectors: margin deterioration, purchase cost increase, high-revenue low-profit customers, production cost variance and inefficient inventory. Missing required fields returns unavailable/partial with limitations; issues include source records and read-only/deterministic flags. |

These controls are meaningful engineering safeguards. They do **not** replace approved accounting definitions, role policy, legal-entity scoping, or live metadata validation.

### 1.3 Entities actually mapped by the app

Fixed dashboard catalogue (`src/dashboard/modules.ts:32–264`, 15 entity sets):

| Domain | Entity sets |
|---|---|
| Master / reference | `CustomersV3`, `CustomerGroups`, `VendorsV2`, `VendorGroups`, `ReleasedProductsV2`, `ExchangeRates`, `MainAccounts`, `FinancialDimensionValues` |
| Sales / returns / invoices | `SalesOrderHeadersV4`, `ReturnOrderHeadersV2`, `FreeTextInvoiceHeaders` |
| Journals | `CustomerPaymentJournalHeaders`, `LedgerJournalHeaders`, `ExpenseJournalHeaders` |
| Users | `SystemUsers` |

`DashboardService` adds 35 fixed breakdown definitions over these entities and a sales-vs-returns comparison card (`src/dashboard/service.ts:135–413,579–756`). `GET /api/users` separately calls `UserODatasCollection` (`src/app.ts:496–502`) and is a legacy raw-data endpoint, not a governed dashboard module.

Tool/domain services refer to discoverable live metadata and additional candidate sets (for example sales lines, purchase lines, on-hand and production entities). They are **not** claimed to exist in this tenant until live CSDL is reviewed. The Postman collections under `integrationMap/` reference additional OData, DMF/package, connector and service endpoints, including PATCH/POST examples; those are reference artifacts only and are not called by the inspected runtime.

### 1.4 Business question/data map

| Domain | Currently evidenced | Missing/validation needed for trusted analysis | Candidate questions |
|---|---|---|---|
| Sales / returns | Order headers, free-text invoices, return headers, 35 deterministic breakdowns and leakage signals on invoice lines | Lines, shipment/invoice completion, reason codes, currency and net/gross definitions | Order backlog, returns by product/reason, period changes |
| Procurement | Vendor master/groups; purchase-cost detector references PO lines/headers | Lines, receipts, promised dates, price normalization, quality and lead times | Vendor price/lead-time consistency, late supply exposure |
| Inventory | Inventory-summary tools and leakage slow-moving exposure proxy; product master | Entity/field mapping, inventory dimensions, on-hand snapshot, transaction signs, valuation and aging | Shortage/excess risk, stock movement and aging |
| Production | Production variance threshold rules and assistant vocabulary; no fixed production dashboard module | Actual production entities and fields, BOM versions, route/job reporting, consumption, RAF, scrap, status history | Planned vs actual, yield, variance, delay |
| Finance | Ledger journals, main accounts, dimensions, expense/customer payment headers, invoices | Posted ledger facts, subledger reconciliation, currency/conversion, cost allocation, fiscal calendar | Cost/margin bridge, period comparison, outliers |
| Quality | Not evidenced as a governed module | Quality orders, nonconformance, defect taxonomy and product linkage | Defect/rework hotspots and loss impact |
| Maintenance | Not evidenced | Asset register, work orders, downtime events and production linkage | Downtime recurrence and cost exposure |

### 1.5 Conceptual entity map (relationships require live proof)

```mermaid
flowchart TD
  C[CustomersV3] -. account/company keys to verify .-> SO[SalesOrderHeadersV4]
  SO -. order key and line entity to discover .-> SL[Sales line / shipment / invoice: unknown]
  V[VendorsV2] -. vendor key to verify .-> PO[Purchase order header/line: not fixed catalogue]
  P[ReleasedProductsV2] -. item/product keys to verify .-> I[Inventory transactions/on-hand: unknown]
  P -. BOM/version and production links to verify .-> PR[Production order / BOM / route: unknown]
  PR -. item and order linkage to verify .-> Q[Quality / maintenance: unknown]
  J[LedgerJournalHeaders / MainAccounts] -. dimensions and posted fact mapping to verify .-> F[Financial ledger facts: unknown]
```

Do not infer a relationship merely from similar field labels. Validate entity navigation metadata, key uniqueness, legal entity scope, date fields, transaction signs, units, currencies and duplicate behavior with D365 administrators and finance/operations owners.

## 2. Local model infrastructure

| Area | Evidence | Assessment |
|---|---|---|
| Provider set | `src/config.ts:536–541,626–641` | Exactly one provider: local Ollama. `providerOrder` is `['ollama']`, `fallbackEnabled: false`. Legacy cloud env names only trigger warnings and do not create providers. |
| Request shape | `src/ai/ollama.ts:471,486` | `POST {baseUrl}/api/chat` with `stream: false`; registered tools included when enabled; native tool calls and a JSON compatibility format are parsed and filtered to allowed tools. |
| Loopback constraint | `src/config.ts:536–538` | Ollama URL is loopback-only; a model runtime on another VM needs a deliberate topology/security change. |
| Bounds | `src/config.ts:643–660`; `src/ai/agent.ts:69–75` | Prompt/completion/context/tool-result/history limits and bounded iterations. They reduce runaway cost but are not capacity benchmarks. |
| Evidence gates | `src/ai/agent.ts:81–89,99–120,660–720,848`; `src/ai/prompt.ts:20–80` | ERP lookup questions require evidence; partial-result notices and answer guards are applied. Images and workbooks are explicitly labelled non-ERP evidence in the prompt. |
| SSE contract | `src/app.ts:419–492` | `ready`, redacted `status`, then `final` or `error`; heartbeat and abort on disconnect. No token streaming. |
| Model profiles | `src/config.ts:97,308,343–350`; `Modelfile`, `Modelfile.phi` | Registry profiles/labels are configuration hints. Source files name Qwen3.5-4B Q4_K_M with a vision projector and Phi-4-mini-instruct Q8_0 text-only, but installed models, versions and hardware are **Live unknown**. |
| Evaluation | `scripts/eval-six-chats.ts:19–26,39–81` | Six fixed Arabic/English questions; outputs answers, tools, sources, timing and artifacts to `data/eval-six-chats.json`. No pass/fail rubric or scoring threshold is present. |

`npm run smoke:ollama` and `npm run eval:chats` exist but were not run. No model has a disclosed benchmark here for numerical reasoning, Arabic/Egyptian dialect, manufacturing terminology, tool-call reliability, speed or resource consumption. Role labels in the registry are not evidence of fitness.

### Proposed responsibility matrix (not validated model scores)

| Responsibility | Suitable method | Model acceptance evidence required |
|---|---|---|
| ERP retrieval and exact counts/totals | Validated tool + deterministic code | Tests for entity/filter correctness, completeness and reconciliation; LLM should not calculate authoritative totals. |
| Metric explanation / follow-up | LLM grounded in bounded tool output | Arabic/English grounded benchmark with citations and abstention scoring. |
| Root-cause hypotheses | Deterministic variance decomposition first, LLM to narrate candidates | Historical labelled cases and human review; show evidence and uncertainty. |
| Forecasting | Statistical/ML pipeline outside LLM | Backtest by product/material and time; compare baselines; monitor error/drift. |
| Workbook/image understanding | Vision/text model only when required | Prompt injection, extraction accuracy and privacy tests; uploaded content remains untrusted. |
| Executive brief | Deterministic KPI snapshot plus LLM summarization | Reconciled figures, traceable source/time, no unsupported causal claims. |

## 3. AI reliability and security controls / gaps

Implemented controls include a tool allowlist; metadata/query validation; deterministic metric tools; no arbitrary SQL/JS/shell; prompt and result bounds; tool iteration bound; sensitive technical status redaction; user-owned conversation checks; evidence/partial guards; and local-only provider configuration. These materially reduce but do not eliminate prompt injection, misleading answers, data leakage or unauthorized business access.

Priority controls to add/validate: per-user and per-role entity/field/legal-entity policy before tool execution (`F01`); source/time/entity/completeness provenance in visible answers (`F02`); adversarial tests for prompt injection in ERP fields and workbooks; deterministic response schema and numeric reconciliation; policy-based model input minimization; audit of who queried which data without persisting values; conversation/file retention and access controls; model crash/load limits; and published evaluation sets in Arabic and English. Never permit the LLM to compose executable OData or perform state changes.

## 4. Source/test evidence register

| Area | Source evidence | Repository tests (not run here) |
|---|---|---|
| Token and OData | `src/d365/auth.ts:31–221`; `src/d365/client.ts:58–487` | `tests/d365-client.test.ts`: URL/entity validation, nextLink host, bearer GET, count, 401 retry, error mapping, timeout |
| Query/filter | `src/query/builder.ts:99–433`; `src/query/filter.ts:38–341` | `tests/query-builder.test.ts`, `tests/query-filter.test.ts`: allow/deny, injection rejection, type/function validation, clamping |
| Metadata | `src/metadata/parser.ts`, `service.ts`, `catalog.ts`, `business.ts` | `tests/metadata-parser.test.ts`, `tests/metadata-service.test.ts`, `tests/metadata-catalog.test.ts` |
| Dashboard/analytics | `src/dashboard/modules.ts:32–264`, `service.ts`, `excel.ts`; `src/analytics/*` | `tests/dashboard.test.ts`, `tests/dashboard-records.test.ts`, `tests/analytics.test.ts` |
| Financial leakage | `src/financial-leakage/*`; `src/config.ts:708–727` | `tests/financial-leakage.test.ts`, `tests/financial-leakage.service.test.ts`, `tests/metrics.test.ts` |
| AI | `src/ai/*`; `src/chat/*`; `scripts/eval-six-chats.ts` | Chat/agent/Ollama test files exist; eval harness records artifacts without scoring |
