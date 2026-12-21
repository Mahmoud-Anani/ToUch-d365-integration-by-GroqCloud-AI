# Discovery Quality Report

## Completed

- Inspected repository file inventory, package scripts/dependencies, root README and environment template, TypeScript application modules, front-end entry points, D365/auth/metadata/query paths, AI/agent/model paths, dashboard/analytics/financial leakage, device workflow, spreadsheet features, tests and integration collections by source references.
- Documented actual architecture, request/data flows, endpoint inventory, fixed D365 module/entity-set mappings, model profiles and business process evidence boundaries.
- Researched the official El Zenouki Group Touch page and official storefront; reviewed UNIDO public manufacturing digitalization sources with clear limitations.
- Created a practical, prioritized proposal register and product vision with detailed scenarios, migration strategy, quality assessment and open questions.
- No application source, ERP, infrastructure, package installation or tests were changed/run.

## Incomplete / insufficient evidence

- No access to the running Hyper-V VM, D365 tenant, live CSDL, Entra configuration, Ollama `/api/tags`, model runtime logs, CPU/GPU inventory, network topology, firewall, reverse proxy, or deployment settings. Connectivity, actual entities, permissions, model versions loaded and performance remain unverified.
- Current feature inventory is complete for code paths examined but not a formal line-by-line commentary of every statement in the large `src/ai/tools.ts` and `public/app.js`; exact per-tool schemas/response DTOs should be expanded from a live OpenAPI/contract effort.
- Company public research verifies group/brand/product and a listed group contact location only. It does not verify the business-provided 10th of Ramadan factory site, plant processes, capacity, workforce, actual pain points, partners or company initiatives. UNIDO search publication details should be checked directly before quoting specific report passages in board material.
- No real ERP sample or synthetic full-journey scenario was run; no operational KPI calculation was validated with finance or production owners.
- No security test, test suite, lint, build, load, accessibility or visual audit was run. Test files exist but execution status is unknown.

## Unresolved technical questions

1. What is the actual topology: where does Node run relative to D365 and Ollama, and is local Ollama genuinely colocated with Node? Current URL validation requires loopback.
2. Which D365 legal entities are in scope? What service-principal roles, entity/field restrictions and production safeguards exist?
3. Which production, inventory, procurement, quality, asset-management and cost-accounting entities are enabled, customized and historical? What keys/relations and data retention apply?
4. Which model profiles are installed/active in deployment, what are exact model files/versions, available RAM/VRAM, concurrency and response latency, and which support tool calling/vision in the actual runtime?
5. What is the intended operational state: one local instance or multiple? What are backup, retention, RPO/RTO and audit requirements?
6. Should identity use Entra or remain local? How should role, department, company and sensitive-finance access be administered?
7. What does each financial-leakage metric mean, how are threshold values owned, and does source data reconcile to approved finance reports?
8. How are D365 data exports and user conversation/attachment data classified, retained and deleted?

## Business validation questions

- Confirm whether the relevant manufacturing facility is in 10th of Ramadan City and distinguish it from group office/distribution locations.
- Name the first three decisions management wants improved and establish baseline time/cost/quality measures.
- Validate current production planning, BOM/version, route reporting, scrap, rework and quality workflows, including whether they occur in D365 or another system.
- Confirm inventory reservation, quarantine, valuation, unit conversion and aging conventions with warehouse and finance.
- Confirm priority product families, SKU/variant dimensions and realistic forecast horizons without sharing customer-sensitive records.
- Define user groups, approval authority, Arabic/Egyptian terminology and what data each group may see.
- Decide whether recommendations can ever create ERP actions; default roadmap is advisory/read-only.

## Recommended next steps

1. Run a stakeholder discovery workshop (operations, production, inventory, procurement, quality, maintenance, finance, IT/security) and approve a small number of measurable use cases.
2. Have D365 administrators provide sanitized metadata and a read-only entity/role matrix; validate joins, dataAreaId, units, currencies, date statuses and historical retention.
3. Reconcile current dashboard/leakage metrics against signed-off finance and operations reports; document gaps and denominators.
4. Establish per-role policy and evidence/freshness UX before broadening assistant access.
5. Benchmark deployed model profiles on synthetic Arabic/English grounded questions and concurrency; select by measured capability, not filename or label.
6. Capture current API contracts and run existing tests in an approved development environment before any migration; plan an incremental NestJS/Next.js path.
7. Select one P1 pilot with complete data (likely governed dashboard/exception briefing after validation), baseline KPIs, owner, review cadence and rollback criteria.
