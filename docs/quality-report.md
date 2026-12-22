# Discovery Quality Report

**Assessment date:** 21 December 2026  
**Scope:** read-only repository inspection, source-level deep-dives, public-web research and documentation synthesis. No application code, configuration, ERP, VHD, infrastructure, package installation, live endpoint or test execution was performed by this assignment.

**Evidence labels:** **Implemented, source verified** means a code path was inspected; **Tested in repository** means a test file exists but was not run here; **Live verified** is not claimed; **Proposed** means a recommendation; **Unknown** requires live system, metadata or stakeholder confirmation.

## 1. Completed deliverables

| Deliverable | Status | What was completed | Evidence strength |
|---|---|---|---|
| [README.md](README.md) index | Updated | Root operational context retained; scope and evidence conventions documented | Source verified |
| [docs/README.md](README.md) | Updated | Index for all discovery documents, evidence labels and scope/limitations | Source verified |
| [existing-system.md](existing-system.md) | Updated | Feature coverage, backend module map, frontend observations, route boundaries and business workflows | Source verified; accessibility/status unknown |
| [architecture.md](architecture.md) | Updated | Current/target architecture diagrams, startup/request lifecycle, trust boundaries, ERP/AI/export flows and evidence index | Source verified; live topology unknown |
| [api-reference.md](api-reference.md) | Updated | Full route inventory, middleware order, public/session boundaries, curl/SSE examples and route evidence index | Source verified; no contract run against a live deployment |
| [integrations.md](integrations.md) | Updated | D365 auth/OData/query/metadata/analytics assessment, AI provider assessment, entity map and test evidence register | Source verified; tenant/model live behavior unknown |
| [research.md](research.md) | Updated | Official company/brand/product facts, industry context, source register, dates and fetch limitations | Public primary sources directly reviewed where possible; some secondary fetches constrained |
| [feature-recommendations.md](feature-recommendations.md) | Retained | P0–P3 feature register | Proposals |
| [feature-specifications.md](feature-specifications.md) | Added | Full-template specifications F01–F18 | Proposals grounded in source/industry context |
| [feature-decision-checks.md](feature-decision-checks.md) | Added | Ten-question practicality matrix for F01–F18 | Proposals |
| [findings-register.md](findings-register.md) | Added/consolidated | SEC/REL/PERF/UX/AI findings with `file:line` evidence and remediation dependencies | Source verified risks; no live exploit testing |
| [configuration-reference.md](configuration-reference.md) | Added | Environment variable names, purposes and risk notes only; no secret values | Names verified against `src/config.ts` |
| [product-vision.md](product-vision.md) | Verified retained | Required strategic title and 18 practical business scenarios remain present | Existing document verified |
| [quality-and-migration.md](quality-and-migration.md) | Updated | Testing strategy, findings summary, NestJS module map, Next.js guidance and incremental migration roadmap | Source-informed proposal |
| [final-report.md](final-report.md) | Added | Consolidated project, architecture, D365, AI, company, feature, improvement, future architecture, inventory and next-step report | Source and public research synthesis |

A small, source-verified correction was made to the earlier public-health statement: `/api/health` is registered at `src/app.ts:124`, before identity middleware at `src/app.ts:170` and `requireSession` at `src/app.ts:198`. The rest of the pre-existing documentation was extended rather than duplicated or replaced.

## 2. Final QA checks performed

| Check | Result | Evidence / note |
|---|---|---|
| Secret-value scan across `docs/*.md` | Pass | Pattern scan for API keys, client secrets, passwords, tokens, bearer values and credentials found no secret-like assigned values. Only environment variable names and placeholders are documented. |
| Stale/unsupported environment alias scan | Pass | No unsupported legacy D365 token or entity/field-list aliases remained in docs. Source-verified names follow `src/config.ts`. |
| Local Markdown link check | Pass | All local links in `docs/*.md` resolve to existing files. External URLs are recorded in [research.md](research.md). |
| Public boundary source spot-check | Pass | `/api/health` at `src/app.ts:124`; `authMiddleware` at `:170`; `requireSession` at `:198`. |
| AI readiness source spot-check | Pass | `aiConfigured: true` at `src/runtime.ts:251`; Ollama `stream: false` at `src/ai/ollama.ts:471`; provider order/fallback at `src/config.ts:638–640`. |
| Legacy endpoint source spot-check | Pass | `GET /api/users` at `src/app.ts:496–502` and no current frontend consumer found. |
| MCP identity source spot-check | Pass | Fixed `userId: 'local-mcp-client'` at `src/mcp/local-server.ts:30`; audit suppression is documented from `:10–15`. |
| Frontend defect spot-check | Pass | Missing leakage translation keys are called at `public/app.js:1336,1427` and declared as `data-i18n` at `public/index.html:466–467`; no corresponding dictionary entries were found. `#chat-nav` is hidden at `public/index.html:113`, while `#dashboard-go-chat` is visible at `:394`. |
| Application/config change check | Pass for this assignment | All assignment edits are documentation files. Pre-existing non-doc changes (`README.md`, `package.json`, `scripts/setup-ollama.ps1`) were not modified by this work. |
| Test/build/lint/load/accessibility execution | Not performed | No pass status is claimed. Repository test files and scripts exist but execution requires an approved environment. |

Final `git status --short` at the close of the documentation work:

```text
 M README.md
 M docs/README.md
 M docs/api-reference.md
 M docs/architecture.md
 M docs/existing-system.md
 M docs/integrations.md
 M docs/quality-and-migration.md
 M docs/research.md
 M package.json
?? docs/configuration-reference.md
?? docs/feature-decision-checks.md
?? docs/feature-specifications.md
?? docs/final-report.md
?? docs/findings-register.md
?? scripts/setup-ollama.ps1
```

`docs/quality-report.md` is the report being updated here; its modification is expected in the final state. No commit was created.

## 3. Incomplete or insufficiently evidenced deliverables

| Area | Limitation | Consequence |
|---|---|---|
| Live D365 tenant | No tenant, live CSDL, Entra configuration, legal-entity list, service-principal roles or audit logs were accessed. | Entity/field existence, row-level rights, data quality and actual performance remain Unknown. Fixed mappings are source-verified, not tenant-verified. |
| Live local model runtime | No Ollama `/api/tags`, installed Modelfile result, runtime logs, RAM/VRAM, CPU/GPU inventory or concurrency test was available. | Model versions, vision/tool-call capability, latency and fitness for Arabic manufacturing questions are Unknown. Registry labels are not benchmarks. |
| VHD / Hyper-V topology | No VM disk, host configuration, network topology, firewall/proxy or deployment environment was inspected. | Colocation of Node, D365 reachability and Ollama loopback assumptions cannot be confirmed. |
| Test execution | No typecheck, lint, unit test, build, smoke script, load test or API contract suite was run. | Existing tests are evidence of intent, not of passing quality. Root README counts may be stale. |
| Security assessment | No penetration test, authentication bypass test, prompt-injection test or live endpoint probe was performed. | Findings are source-based risks, not confirmed incidents or CVSS scores. |
| UX/accessibility | No browser walkthrough, screen-reader test, RTL visual review, mobile-device test or keyboard audit was run. | ARIA/labels are implemented, but accessibility and visual quality remain Unknown. The localization and navigation defects are source-verified. |
| Business process truth | No stakeholder interview or approved operational data was provided. | Production, planning, quality, maintenance, capacity, pain points, KPI definitions and thresholds are not confirmed. |
| Company research | Public sources verify group/brand/product facts and a public Touch contact address; they do not prove which factory/ERP/VHD is analyzed. Some PDF/page fetches were blocked, so official-domain search results were used and limitations recorded. | Do not transfer group/brand claims to Touch plant volumes or internal processes. |

## 4. Weak evidence and contradiction handling

- **Historical documents are not live proof.** `LIVE_VERIFICATION_REPORT.md` and Postman collections are reference artifacts. They do not establish the current app's runtime behavior.
- **Source-verified defect vs. assumption.** The leakage translation defect (`t('leakage_*')` with no dictionary entries), hidden chat nav versus visible chat button, public health route, hardcoded AI readiness, fixed MCP identity and raw `/api/users` endpoint are confirmed from source. Production/quality/maintenance/forecasting gaps are recorded as **Unknown**, not as proven absence.
- **Postman writes are not app writes.** The inspected `src/d365/client.ts` issues GET only. Write/DMF examples in `integrationMap/` are not called by the runtime.
- **Capability labels are not benchmarks.** Model registry names and capability flags describe configuration, not measured performance or production readiness.
- **Public research scope.** The Touch contact page partially corroborates a headquarters address, but no public source identifies the analyzed factory, ERP instance or VHD environment. The Master brand's “5 new markets / 1.1 million units in 2026” announcement must not be attributed to Touch.
- **Completeness flags are data-level, not UX-proof.** The D365 client reports partial scans, but each consuming view must surface them; F02 remains a foundational proposal.
- **Export escaping is not provenance.** ExcelJS escaping reduces formula risk, but client-provided rows are not re-queried from D365 before being labelled as ERP records.

## 5. Unresolved technical questions

1. Where does Node run relative to D365 and Ollama? Is Ollama genuinely colocated with Node? Current validation requires a loopback Ollama URL.
2. Which D365 legal entities are in scope, and what least-privilege roles and entity/field restrictions exist for the integration identity and end users?
3. Which production, inventory, procurement, quality, asset-management and cost-accounting entities are enabled, customized, populated and retained? What are the keys, navigation properties, dataAreaId scope, units and currencies?
4. Which model profiles are installed and active, with exact file/version, context/tool/vision support, RAM/VRAM and measured latency at expected concurrency?
5. Is deployment strictly single-instance? What are the backup, retention, RPO/RTO, audit and cross-process write requirements?
6. Should identity remain local JSON or move to Entra/SSO? How are role, department, company and sensitive-finance permissions administered and revoked?
7. Are the public health route and same-origin behavior acceptable for the deployment network? Where do TLS termination, reverse-proxy headers and host validation live?
8. Are there any consumers of `/api/users`, metadata search/entity/related endpoints, plain `/api/chat` or `POST /api/conversations` outside the current UI?
9. What are the authoritative definitions, owners, denominators, currencies and reconciliation rules for dashboard and financial-leakage KPIs?
10. How should conversation, attachment, audit and exported workbook data be classified, retained, deleted and protected?

## 6. Unresolved business questions

- Confirm the relevant manufacturing facility and distinguish headquarters, factory and distribution locations.
- Name the first three management decisions to improve and establish baseline time, cost, quality and service measures.
- Map production planning, BOM versions, route reporting, scrap, rework and quality workflows; confirm whether they occur in D365 or another system.
- Confirm inventory reservation, quarantine, valuation, unit conversion and aging conventions with warehouse and finance owners.
- Identify priority product families, SKU/variant dimensions and realistic forecast horizons without sharing customer-sensitive records.
- Define user groups, approval authority, Arabic/Egyptian terminology and the data each group may see.
- Decide whether any future recommendation may create ERP actions; the current roadmap default is advisory and read-only.

## 7. Recommended next steps

1. Hold a stakeholder workshop with operations, production, inventory, procurement, quality, maintenance, finance and IT/security; choose a small number of measurable decisions.
2. Obtain sanitized D365 metadata, legal-entity list and least-privilege role matrix; validate fixed entity/field mappings, relationships, signs, units and currencies.
3. Reconcile dashboard and leakage figures against signed-off finance/operations reports; approve KPI definitions, thresholds and owners.
4. Fix the source-verified defects in a controlled change: govern or retire `/api/users`, derive truthful AI readiness, add EN/AR leakage keys with a key-coverage test, resolve chat navigation, add export provenance and define MCP identity/audit.
5. Run typecheck, lint, tests, build, non-prod smoke scripts, load checks and an accessibility baseline; record tool versions and results. Never use production credentials for exploratory checks.
6. Benchmark installed local models on synthetic Arabic/English grounded questions at expected concurrency; create a scoring rubric and record model/prompt/hardware versions.
7. Implement F01 policy and F02 provenance before broadening assistant access; then pilot F03 with an owner, baseline, review cadence, precision target and rollback criteria.
8. Only after data discovery, evaluate F05/F06/F07/F10. Keep forecasting, predictive maintenance and simulation in later phases with statistical baselines first.

## 8. Final QA conclusion

The documentation set is internally consistent, contains no discovered secret values or stale environment aliases, and all local links resolve. It preserves a clear boundary between source-verified implementation, source-verified gaps, public research, proposals and Unknown live/business facts. The assignment is complete at the discovery/documentation level. Production or migration decisions should not proceed until the unresolved evidence and validation items above are closed.
