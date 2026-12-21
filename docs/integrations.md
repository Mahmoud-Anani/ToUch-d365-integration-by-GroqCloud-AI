# Dynamics 365 F&O and Local AI Assessment

## D365 integration (source verified, live unknown)

The adapter uses D365 OData v4 (`/data`, `/data/$metadata`, `/data/{EntitySet}`). `src/d365/auth.ts` supports Entra client-credentials OAuth with cached token and static bearer fallback. OAuth token URL/scope may be derived from environment config. Source does not demonstrate interactive user-delegated D365 OAuth. Application users share the configured integration identity for ERP calls.

`src/d365/client.ts` only issues GET, validates entity-set identifiers, builds the configured base `/data` path, bounds response bytes, validates pagination origin/path, supports count and bounded page scans, and refreshes token once after 401. It sends no D365 writes. No general circuit breaker is evident. Metadata service fetches service document and CSDL, parses XML, builds an entity catalog and relationship information, caches locally, and uses allow/deny entity and field policies in query construction. Cache freshness and policy defaults require deployment review.

### Entities actually mapped by the app

Fixed dashboard catalogue (see `src/dashboard/modules.ts`): `CustomersV3`, `CustomerGroups`, `VendorsV2`, `VendorGroups`, `ReleasedProductsV2`, `CustomerPaymentJournalHeaders`, `LedgerJournalHeaders`, `ExpenseJournalHeaders`, `FreeTextInvoiceHeaders`, `SalesOrderHeadersV4`, `ReturnOrderHeadersV2`, `ExchangeRates`, `MainAccounts`, `FinancialDimensionValues`, `SystemUsers`. `src/app.ts` also calls `UserODatasCollection`. Tool/domain services refer to discoverable live metadata and additional candidate sets; this document does not claim they all exist in the tenant. Verify each tool's source in `src/ai/tools.ts` and live CSDL before calling it an available ERP business process.

This evidence covers master/reference and some sales/finance header entities; it does **not** establish production orders, BOM, routes, inventory transactions/on-hand/aging, purchase order lines/receipts, quality orders, maintenance assets/work orders, actual costing, or MES signals. Such domains are unknown, not necessarily absent from ERP.

### Business question/data map

| Domain | Currently evidenced | Missing/validation needed for trusted analysis | Candidate questions |
|---|---|---|---|
| Sales / returns | Sales order headers, free text invoices, return headers and deterministic summaries | Lines, shipment/invoice completion, reason-code quality, currency and net/gross definitions | Order backlog, returns by product/reason, period changes |
| Procurement | Vendor master/groups; tool mentions purchasing trends | Purchase lines, receipts, prices, promised dates, quality and supplier lead times | Vendor price/lead-time consistency, late supply exposure |
| Inventory | Inventory summary tool and leakage signals; product master | Entity/field mapping, inventory dimensions, on-hand snapshot, transaction signs, valuation, aging | Shortage/excess risk, stock movement and aging |
| Production | Production variance threshold rules and assistant domain vocabulary | Actual production entities and fields, BOM versions, route/job reporting, consumption, RAF, scrap, status history | Planned vs actual, yield, variance, delay |
| Finance | Ledger journals, main accounts, dimensions, expense/customer payment headers | Posted ledger facts, subledger reconciliation, currency/conversion, cost accounting allocation, fiscal calendar | Cost/margin bridge, period comparison, outliers |
| Quality | Not evidenced | Quality orders, nonconformance, defect taxonomy and product linkage | Defect/rework hotspots and loss impact |
| Maintenance | Not evidenced | Asset register, work orders, downtime event and production linkage | Downtime recurrence and cost exposure |

### Conceptual entity map (relationships require live proof)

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

## Local model infrastructure

`src/config.ts` enforces loopback-only Ollama URL and local-only inference; there is no cloud fallback. `src/ai/ollama.ts` posts non-streaming `/api/chat`, includes registered tools when enabled, enforces prompt/message limits, parses native tool calls and a JSON compatibility format, filters to allowed tools, tracks status and retries some network/5xx failures. `src/ai/agent.ts` bounds tool iterations. The browser gets coarse statuses and model selector metadata. `Modelfile` refers to Qwen3.5-4B Q4_K_M plus an F16 vision projector; `Modelfile.phi` refers to Phi-4-mini-instruct Q8_0 text-only. Registry can contain these profiles, but only selected model runs per request; hardware, quantization runtime, loaded model list and context behavior are not live verified. File paths in Modelfiles are local to a machine and should not be relied on as a portable deployment manifest.

### Proposed responsibility matrix (not validated model scores)

| Responsibility | Suitable method | Model acceptance evidence required |
|---|---|---|
| ERP retrieval and exact counts/totals | Validated tool + deterministic code | Tests for entity/filter correctness, completeness and reconciliation; LLM should not calculate authoritative totals. |
| Metric explanation / follow-up | LLM grounded in bounded tool output | Arabic/English grounded benchmark with citations and abstention scoring. |
| Root-cause hypotheses | Deterministic variance decomposition first, LLM to narrate candidates | Historical labelled cases and human review; show evidence and uncertainty. |
| Forecasting | Statistical/ML pipeline outside LLM | Backtest by product/material and time; compare baselines; monitor error/drift. |
| Workbook/image understanding | Vision/text model only when required | Prompt injection, extraction accuracy and privacy tests; uploaded content remains untrusted. |
| Executive brief | Deterministic KPI snapshot plus LLM summarization | Reconciled figures, traceable source/time, no unsupported causal claims. |

No model in this repository has a disclosed benchmark result for numerical reasoning, Arabic Egyptian dialect, manufacturing terminology, speed, or resource consumption. Role labels in registry are configuration hints, not evidence of fitness.

## AI reliability and security controls / gaps

Implemented controls include a tool allowlist; metadata/query validation; deterministic metric tools; no arbitrary SQL/JS/shell; prompt and result bounds; tool iteration bound; sensitive technical status redaction; user-owned conversation checks; and local-only provider configuration. These materially reduce but do not eliminate prompt injection, misleading answers, data leakage or unauthorized business access.

Priority controls to add/validate: per-user and per-role entity/field/legal-entity policy before tool execution; source/time/entity/completeness provenance in visible answers; adversarial tests for prompt injection in ERP fields and workbooks; deterministic response schema and numeric reconciliation; policy-based model input minimization; audit of who queried which data without persisting values; conversation/file retention and access controls; model crash/load limits; and published evaluation sets in Arabic and English. Never permit the LLM to compose executable OData or perform state changes.
