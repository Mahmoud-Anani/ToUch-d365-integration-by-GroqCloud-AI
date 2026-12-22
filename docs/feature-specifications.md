# Detailed Feature Specifications

This document expands the summary register in [feature-recommendations.md](feature-recommendations.md) using the requested specification template. All records are **proposals**, not implemented functionality. Origins: **Repo-derived** (extends an evidenced code capability or addresses an evidenced gap), **Industry-informed** (common manufacturing practice, no confirmed Touch problem), **Stakeholder-led** (requires internal discovery). Data availability labels follow the assignment: *Already available in the current application*, *Available in ERP but not currently integrated*, *Requires additional ERP customization*, *Requires a new data source*, *Requires manual data collection*, *Unknown and requires investigation*.

---

## F01 — Governed Data Access and Metric Definitions

**Category:** Foundation / security and governance
**Origin:** Repo-derived

**Business Problem:** The current application has local `admin`/`analyst`/`viewer` roles and a shared configured D365 integration identity, but no evidenced role-, department-, field- or legal-entity-level policy. Different users can therefore see the same ERP scope, and disputed KPI definitions can produce conflicting decisions.

**Proposed Solution:** Introduce a server-side policy layer that evaluates every dashboard and AI tool request against user role, department, company (`dataAreaId`), entity and field sensitivity. Pair it with a versioned KPI dictionary that stores formula, denominator, source entity, filters, currency/unit rules and owner.

**Target Users:** IT/security administrators, finance, department managers, all end users.

**Business Value:** Reduces disclosure and compliance risk, removes argument about what a number means, and creates a safe base for wider assistant rollout.

**Required Data:** Local user/role records; D365 metadata and legal-entity list; entity/field sensitivity classification; approved KPI definitions and owners.

**Data Availability:** User roles already available in the current application; metadata partially available; permission matrix and KPI definitions require internal validation/manual governance.

**AI Involvement:** No AI. Deterministic policy evaluation and metadata validation only.

**Proposed User Experience:** Users see only permitted modules/fields; denied requests show a clear reason and request ID. Administrators maintain policy and metric versions in a controlled screen or configuration process; no raw secret values are exposed.

**Technical Requirements:** Policy service and guards applied before query construction and tool execution; policy DTOs; deny auditing; KPI definition repository; unit tests for role × entity × company combinations.

**Dependencies:** Prerequisite for F02–F18. Requires stakeholder-approved permission matrix and D365 least-privilege review.

**Implementation Complexity:** Medium.
**Expected Business Impact:** High — unsafe broad access is a major risk and blocks assistant expansion.
**Implementation Priority:** P0.

**Measurable Success Indicators:** 100% of authorization tests pass; zero unauthorized field/entity access in test suite; all priority KPIs have approved owners and definitions; access reviews completed on schedule.

**Risks and Limitations:** Overly restrictive policy blocks legitimate work; overly broad policy preserves current exposure. Maintaining a large matrix is operational work, not a one-off build.

**Validation Required:** Confirm real job roles, segregation-of-duty rules, legal entities, sensitive fields, who may approve changes, and whether existing D365 service identity already restricts data.

---

## F02 — Source Freshness and Reconciliation Panel

**Category:** Foundation / data trust
**Origin:** Repo-derived

**Business Problem:** Live OData results and cached metadata can be partial, stale or scoped to a different company/period. Users currently have no consistent way to see freshness, completeness or reconciliation status before acting on a figure.

**Proposed Solution:** Attach a provenance envelope to every analytical response: source system, entity set, company, period, filters, query time, cache status, row/sample completeness, transformation version and reconciliation status. Show it in the UI and export it with reports.

**Target Users:** All users, especially finance and analysts.

**Business Value:** Prevents decisions on incomplete or stale data and shortens disputes about figures.

**Required Data:** Existing metadata status and completeness flags; D365 query timestamps; approved authoritative totals; transformation/version metadata.

**Data Availability:** Query completeness signals partially available in the current application; authoritative totals and freshness SLA require internal validation.

**AI Involvement:** Deterministic metadata capture and display; no AI required.

**Proposed User Experience:** Every KPI card includes an information link showing scope and freshness; stale or partial data is visibly marked; exports embed the same provenance.

**Technical Requirements:** Provenance DTO, cache-status propagation through services, frontend badge component, export template changes, contract tests.

**Dependencies:** F01. Requires finance/operations sign-off on authoritative values and cadence.

**Implementation Complexity:** Low–Medium.
**Expected Business Impact:** High — facts become auditable and comparable.
**Implementation Priority:** P0.

**Measurable Success Indicators:** Percentage of KPI responses carrying complete provenance; reconciliation variance within agreed tolerance; reduction in “which number is correct” incidents.

**Risks and Limitations:** Provenance creates false confidence if underlying entity mappings are wrong; frequent live checks can burden ERP.

**Validation Required:** Agree freshness SLA, legal-entity scope, snapshot versus live rules, and reconciliation ownership.

---

## F03 — Executive Daily Briefing and Exception Board

**Category:** Executive management intelligence
**Origin:** Repo-derived

**Business Problem:** Management must navigate multiple modules to understand what changed and where attention is needed; current dashboard breakdowns are not organized as an accountable daily decision list.

**Proposed Solution:** Build a prioritized daily board using approved KPIs and threshold/statistical exceptions across sales, inventory, finance and (when available) production. Each item shows metric, period comparison, evidence, owner and acknowledgement state. Optional LLM produces plain-language narration strictly from verified figures.

**Target Users:** Factory management, department heads, analysts.

**Business Value:** Faster attention allocation and a traceable management routine.

**Required Data:** Approved KPI snapshots, comparable periods, department owners, thresholds, verified exception calculations.

**Data Availability:** Some dashboard and leakage inputs already available in the current application; production/inventory/finance facts are partially integrated or unknown.

**AI Involvement:** Deterministic ranking and calculations; LLM only for optional wording, with no calculated authority.

**Proposed User Experience:** A single landing page ordered by severity, with drill-down to evidence and an acknowledgement action; briefing export in Arabic/English.

**Technical Requirements:** Snapshot/job service, exception rules, briefing assembler, notification state model, role-scoped queries.

**Dependencies:** F01, F02, approved KPI definitions; production data for full scope.

**Implementation Complexity:** Medium.
**Expected Business Impact:** High if exception precision is credible; low if alerts are noisy.
**Implementation Priority:** P1.

**Measurable Success Indicators:** Review completion time, percentage of acknowledged items resolved, false-alert rate, executive usage rate.

**Risks and Limitations:** Alert fatigue, comparability errors, and over-reliance on AI prose.

**Validation Required:** Confirm cadence, recipients, escalation path, severity thresholds and which departments own which exceptions.

---

## F04 — Exception Alerting and Acknowledgement

**Category:** Executive / operational management
**Origin:** Repo-derived

**Business Problem:** Existing financial-leakage thresholds are computed on request; there is no evidenced proactive notification, ownership or resolution tracking.

**Proposed Solution:** Add a scheduler that evaluates governed rules, deduplicates findings, routes them to owners, and records acknowledgement/resolution. Notifications start in-app; email/Teams only after policy approval.

**Target Users:** Managers, finance, production and inventory owners.

**Business Value:** Reduces time to detect and resolve material deviations.

**Required Data:** Verified threshold rules, owner directory, alert state, source provenance.

**Data Availability:** Threshold rules exist in code; owner routing and durable state require new data/infrastructure.

**AI Involvement:** No AI; deterministic rules and statistics. LLM may summarize an alert only after facts are fixed.

**Proposed User Experience:** Inbox with severity filters, evidence links, mute/snooze controls, acknowledgement and resolution notes.

**Technical Requirements:** Durable job scheduler, idempotent rule execution, alert repository, audit trail, dedupe logic.

**Dependencies:** F01–F03 and a reviewed threshold catalogue.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium–High, dependent on precision and adoption.
**Implementation Priority:** P1.

**Measurable Success Indicators:** Time to detect/acknowledge/close, precision rate, duplicate rate, alert volume per user.

**Risks and Limitations:** Incorrect thresholds or missing context can create noise and distrust.

**Validation Required:** Confirm threshold math, ownership and whether alerts are advisory only.

---

## F05 — Production Order Plan-versus-Actual

**Category:** Production intelligence
**Origin:** Industry-informed

**Business Problem:** Supervisors need to see whether production orders are completing to plan and where output shortfalls occur; the fixed dashboard catalogue does not evidence production orders, routes or reported-as-finished quantities.

**Proposed Solution:** Reconcile planned quantity, started/ended status, reported-as-finished quantity and unit conversions by order/product/period, with variance decomposition and status timeline.

**Target Users:** Production managers, supervisors, planners, analysts.

**Business Value:** Earlier schedule intervention and a reliable baseline for yield/variance work.

**Required Data:** Production order header/line, status history, scheduled dates, output journals, BOM/route references, units, `dataAreaId`.

**Data Availability:** Unknown / requires investigation; not in the fixed catalogue. Likely available in ERP but not currently integrated; may require additional D365 customization depending on configuration.

**AI Involvement:** Deterministic calculations first; LLM may explain patterns only from retrieved evidence.

**Proposed User Experience:** Order list with completion variance, filter by product/date/status, and drill-down to source records and timestamps.

**Technical Requirements:** ERP entity mapping, production domain service, validated joins, authoritative unit conversion, tests with synthetic orders.

**Dependencies:** F01, F02, D365 production module discovery.

**Implementation Complexity:** High.
**Expected Business Impact:** High if production is managed in D365; otherwise low.
**Implementation Priority:** P1 (conditional on data discovery).

**Measurable Success Indicators:** Percentage of orders with complete plan/actual data, variance reconciliation, reduction in late-order discovery time.

**Risks and Limitations:** Status codes and backdated postings can mislead; production may live outside D365.

**Validation Required:** Confirm module use, status semantics, quantity definitions and whether shop-floor events are posted timely.

---

## F06 — Material Consumption and Scrap Analysis

**Category:** Production / financial intelligence
**Origin:** Industry-informed

**Business Problem:** Excessive component consumption and scrap directly damage margin, but the current app has no verified BOM, consumption or scrap mapping. Plant-wide percentages hide which order/component is responsible.

**Proposed Solution:** Compare actual issue/return journals with effective BOM standards per order, separate quantity from price effects, and analyze scrap by reason/product/period with consistent denominators.

**Target Users:** Production, cost accounting, inventory, quality.

**Business Value:** Focuses loss reduction on measurable order/component causes and improves cost variance explanations.

**Required Data:** Effective BOM versions, actual consumption, output, scrap/rework reasons, item units, standard costs, dates, order keys.

**Data Availability:** Requires additional ERP integration and business validation; likely available in D365 if production/costing modules are active, but currently unknown.

**AI Involvement:** Deterministic variance math; statistical grouping; LLM hypotheses only from evidence, never as authoritative loss figures.

**Proposed User Experience:** Variance bridge by order/component with units, reasons, reversals and links to source journals.

**Technical Requirements:** BOM effective-date resolution, transaction sign handling, reconciliation tests, reason taxonomy, governed cost rules.

**Dependencies:** F05 and F01/F02; finance sign-off.

**Implementation Complexity:** High.
**Expected Business Impact:** High where losses are material.
**Implementation Priority:** P1 (conditional).

**Measurable Success Indicators:** Variance per good unit, confirmed scrap cost, percentage of variance explained by reason, reduction in unresolved variance.

**Risks and Limitations:** BOM changes, substitutes, unit conversions, unposted transactions and manual scrap capture can invalidate comparisons.

**Validation Required:** Confirm BOM versioning, issue/return posting practice, scrap reason codes and costing method.

---

## F07 — Inventory Health, Shortage and Excess

**Category:** Inventory and supply chain intelligence
**Origin:** Repo-derived

**Business Problem:** The application has inventory-related tool intent but no verified on-hand, reservation, aging or valuation mapping. Planners and finance need usable stock and working-capital visibility.

**Proposed Solution:** Build an inventory health view combining usable on-hand by warehouse/dimensions, reservations, demand, movement history, aging buckets and valuation. Produce advisory shortage/excess signals with explicit units and cutoff rules.

**Target Users:** Warehouse, planning, procurement, finance.

**Business Value:** Fewer expedites, lower excess stock and better cash planning.

**Required Data:** On-hand, inventory dimensions, reservations, transactions, valuation, item master, demand/planned orders, history retention.

**Data Availability:** Released products mapped; inventory transactions not evidenced in the fixed catalogue. Likely available in ERP but not currently integrated; dimensions and valuation require validation.

**AI Involvement:** Deterministic availability and aging rules; statistical methods later. No autonomous stock changes.

**Proposed User Experience:** Filter by site/warehouse/item with shortage date, aging bucket, value, blocked/quarantine flags and movement evidence; all actions advisory.

**Technical Requirements:** Inventory domain adapter, snapshot history, unit/valuation policy, pagination and freshness labels.

**Dependencies:** F01, F02, supply data map.

**Implementation Complexity:** High.
**Expected Business Impact:** High.
**Implementation Priority:** P1.

**Measurable Success Indicators:** Stockout incidents, excess value, days of inventory, forecast/alert precision, working-capital change.

**Risks and Limitations:** Incorrect reservation/blocked-stock assumptions and valuation differences can cause bad decisions.

**Validation Required:** Confirm warehouse/dimension model, reservation logic, valuation method, item lifecycle and movement retention.

---

## F08 — Supplier Performance and Purchasing Price/Lead Time

**Category:** Procurement intelligence
**Origin:** Industry-informed

**Business Problem:** Vendor master data exists in the app, but comparable receipt, price and promised-date facts are not evidenced. Procurement lacks defensible supplier performance evidence.

**Proposed Solution:** Calculate on-time-in-full, lead-time variability and normalized purchase price variance by item/vendor/category, isolating currency and UOM effects. Rank suppliers only within comparable cohorts.

**Target Users:** Procurement, finance, quality (for supplier defect links).

**Business Value:** Better negotiation, sourcing and supplier-risk discussions.

**Required Data:** PO lines, confirmed/promised dates, receipts, invoice prices, currency rates, UOM conversions, vendor master, quality receipts.

**Data Availability:** Vendors available in current application; PO lines/receipts likely in ERP but not currently integrated; currency/UOM rules require validation.

**AI Involvement:** Deterministic analytics; LLM only narrative if approved.

**Proposed User Experience:** Supplier scorecard with trend, comparable cohort, exclusions and drill-down to orders.

**Technical Requirements:** Procurement adapter, normalization service, currency handling, data-quality checks.

**Dependencies:** F01, F02, F07 where material availability is involved.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium–High.
**Implementation Priority:** P2.

**Measurable Success Indicators:** OTIF, lead-time variance, PPV reconciliation, supplier concentration, savings realized.

**Risks and Limitations:** Non-comparable items, partial receipts and contract-specific terms can distort rankings.

**Validation Required:** Define promised date, partial receipt rules, currency source and which categories are comparable.

---

## F09 — Production Delay and Bottleneck Investigation

**Category:** Production intelligence / cross-department
**Origin:** Stakeholder-led

**Business Problem:** A late order may be caused by material shortage, capacity, quality hold or downtime. Single-module views cannot explain it, and users currently perform manual cross-checks.

**Proposed Solution:** Assemble a time-linked order evidence view from production status, material availability, purchase receipts, quality events and downtime; classify observed blockers using rules and present hypotheses separately from confirmed facts.

**Target Users:** Planners, supervisors, production managers, analysts.

**Business Value:** Shorter diagnosis time and more reliable corrective action.

**Required Data:** Production event history, inventory transactions, PO receipts, quality holds, asset downtime, timestamps and keys.

**Data Availability:** Requires additional ERP integration/new sources; unknown whether quality and downtime are captured.

**AI Involvement:** Rules/decomposition first; LLM may narrate candidates with confidence and explicit evidence, never assert unverified causation.

**Proposed User Experience:** Timeline per order with “known evidence” and “hypotheses to check” sections, owner and next action.

**Technical Requirements:** Cross-domain event model, stable joins, provenance, hypothesis labeling, evaluation cases.

**Dependencies:** F05–F08 plus quality/maintenance data.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium–High once data exists.
**Implementation Priority:** P2.

**Measurable Success Indicators:** Time to identify blocker, confirmed-cause rate, late-order hours avoided.

**Risks and Limitations:** Timestamp misalignment and correlation presented as causation.

**Validation Required:** Validate event capture, key stability, delay taxonomy and human review process.

---

## F10 — Cost Variance Bridge

**Category:** Financial intelligence
**Origin:** Repo-derived

**Business Problem:** A margin or cost alert does not explain material, labor, overhead, volume or mix effects. Finance needs a reconciled bridge tied to approved accounting rules.

**Proposed Solution:** Build a deterministic bridge from posted cost/ledger facts and production cost categories, showing each contributor with account/order drill-through and reconciliation to ledger totals.

**Target Users:** Finance, cost accounting, plant management.

**Business Value:** Focuses cost action and shortens month-end investigation.

**Required Data:** Posted ledger lines, main accounts, dimensions, production costs, output, standard/actual costing, currency rules.

**Data Availability:** Ledger headers and accounts mapped; posted lines and cost accounting details unknown/not currently integrated.

**AI Involvement:** Deterministic calculations only for amounts; optional LLM explanation after reconciliation.

**Proposed User Experience:** Waterfall chart with traceable contributors, close-status indicator and exclusions list.

**Technical Requirements:** Finance domain service, allocation rules, versioned formulas, reconciliation tests.

**Dependencies:** F01, F02, F05/F06, finance sign-off.

**Implementation Complexity:** High.
**Expected Business Impact:** High.
**Implementation Priority:** P1 (conditional on finance data).

**Measurable Success Indicators:** Bridge-to-ledger reconciliation variance, time to explain cost change, confirmed cost savings.

**Risks and Limitations:** Allocations, open periods, currency translation and incomplete postings can break reconciliation.

**Validation Required:** Confirm costing method, close calendar, account mapping and who approves the bridge.

---

## F11 — Product and Customer Profitability Review

**Category:** Financial intelligence
**Origin:** Repo-derived

**Business Problem:** Sales amounts alone do not show contribution after returns, discounts and costs; management needs product/customer cohort views without exposing sensitive customer records.

**Proposed Solution:** Produce period-qualified contribution views using sales/return lines, product costs, discounts and approved allocations, with explicit exclusions and confidence labels.

**Target Users:** Finance, commercial leadership, management.

**Business Value:** Better pricing and product-mix decisions.

**Required Data:** Sales/return lines, product/customer keys, COGS, discounts, freight, overhead allocation, currency.

**Data Availability:** Headers and products mapped; lines and cost components not evidenced/currently integrated.

**AI Involvement:** Deterministic contribution math; LLM may summarize mix changes.

**Proposed User Experience:** Cohort table with contribution bridge, filters, exclusions, and role-limited customer detail.

**Technical Requirements:** Profitability service, allocation policy, data minimization, export controls.

**Dependencies:** F10, F01.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium–High.
**Implementation Priority:** P2.

**Measurable Success Indicators:** Reconciled contribution, decisions influenced, correction rate.

**Risks and Limitations:** Arbitrary allocation and customer-data exposure.

**Validation Required:** Approve allocation rules, customer visibility and which costs are included.

---

## F12 — Quality Defects and Returns Linkage

**Category:** Quality intelligence
**Origin:** Industry-informed

**Business Problem:** Returns are visible at header level but are not equivalent to factory defects. Quality teams need recurring defect patterns tied to product/batch/order where possible.

**Proposed Solution:** Join return reasons with product/service notes and, where keys exist, quality/nonconformance records and production batches. Apply a human-reviewed taxonomy and Pareto analysis; AI may cluster free text but not define defect truth.

**Target Users:** Quality, after-sales, product engineering, management.

**Business Value:** Faster containment, fewer repeat defects and lower return cost.

**Required Data:** Return lines and reasons, product/batch/serial, nonconformance/test records, supplier lots, production link, service notes.

**Data Availability:** Return headers mapped; lines, batch linkage and quality data unknown/require additional sources.

**AI Involvement:** Statistical grouping; LLM summarization of notes with human review.

**Proposed User Experience:** Pareto by product/family/reason with evidence links, cohort denominators and confidentiality controls.

**Technical Requirements:** Quality adapter, taxonomy, text-mining pipeline (only if notes exist), access policy.

**Dependencies:** F01, F02, F05 where production linkage is needed.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium–High if quality data exists.
**Implementation Priority:** P2.

**Measurable Success Indicators:** Confirmed defect rate, repeat-defect rate, return cost reduction, containment time.

**Risks and Limitations:** Return reason noise, missing traceability and privacy exposure.

**Validation Required:** Confirm quality module usage, reason taxonomy, batch/serial capture and after-sales data access.

---

## F13 — Maintenance Downtime and Reliability

**Category:** Quality and maintenance intelligence
**Origin:** Industry-informed

**Business Problem:** Recurring equipment failures may disrupt production, but no asset or work-order data is evidenced in the current integration.

**Proposed Solution:** Build an asset event history with downtime, work orders, MTBF/MTTR and production impact. Introduce failure-risk indicators only after reliable labelled history exists.

**Target Users:** Maintenance, production management.

**Business Value:** Better maintenance prioritization and reduced lost output.

**Required Data:** Asset register, work orders, failure codes, downtime start/end, production schedule/output, maintenance costs.

**Data Availability:** Requires additional ERP module/customization or a new CMMS/IoT source; unknown.

**AI Involvement:** Deterministic/statistical first; ML only with sufficient labels and backtesting; LLM for explanation only.

**Proposed User Experience:** Asset timeline, recurrence view, downtime cost estimate with assumptions, and work-order drill-down.

**Technical Requirements:** Asset adapter, event model, join to production, data-quality checks.

**Dependencies:** Confirmed maintenance process; F05 for impact linkage.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium, highly site-dependent.
**Implementation Priority:** P3.

**Measurable Success Indicators:** MTBF/MTTR trend, planned-maintenance compliance, downtime hours/cost avoided.

**Risks and Limitations:** Missing or manually entered downtime events; weak asset identity; false predictive claims.

**Validation Required:** Confirm whether D365 asset management, a CMMS or paper/spreadsheets capture events.

---

## F14 — Role-Aware Grounded Assistant

**Category:** AI-powered employee assistant
**Origin:** Repo-derived

**Business Problem:** The existing assistant uses a tool allowlist but not employee-specific data policy; answers can be grounded in ERP tool data yet still exceed a user's business permissions or omit provenance.

**Proposed Solution:** Enforce F01 policy before tool execution and retrieval, require evidence and freshness in answers, and evaluate grounding/abstention in Arabic and English. Model explains; tools and deterministic code own facts.

**Target Users:** All roles: management, production, inventory, procurement, finance, quality, maintenance, analysts.

**Business Value:** Safer self-service and less reporting friction.

**Required Data:** User/department/role policy, bounded tool results, KPI dictionary, conversation ownership, evaluation set.

**Data Availability:** Assistant and conversations exist; fine-grained policy and evaluations require implementation/validation.

**AI Involvement:** LLM for language, intent and explanation; deterministic retrieval/policy/math.

**Proposed User Experience:** Chat with cited entity/period/filters, source links, “data not available” abstention, and follow-up suggestions; Arabic/English and RTL support.

**Technical Requirements:** Authorization guard inside tool execution, provenance DTO, prompt/context minimization, eval harness, prompt-injection tests.

**Dependencies:** F01, F02; F03/F07 etc. for useful domains.

**Implementation Complexity:** High.
**Expected Business Impact:** High when governed; high risk if ungoverned.
**Implementation Priority:** P0 for policy foundation, P1 for broad rollout.

**Measurable Success Indicators:** Permission-bypass test pass rate, grounded-answer rate, unsupported-claim rate, Arabic quality rating, abstention quality.

**Risks and Limitations:** Prompt injection from ERP fields/workbooks, data leakage, hallucinated causality and over-trust in fluent answers.

**Validation Required:** Define per-role data access, acceptable answer style, terminology and escalation to a human.

---

## F15 — Cross-Department Investigation Workspace

**Category:** Cross-department intelligence
**Origin:** Industry-informed

**Business Problem:** Material variance, late orders or margin changes span several modules; current point-in-time tools do not preserve an evidence trail for a guided investigation.

**Proposed Solution:** Provide a case workspace that assembles verified facts from production, inventory, procurement, quality and finance, records hypotheses and evidence, and exports a reviewable conclusion with traceability.

**Target Users:** Analysts, department managers, cross-functional teams.

**Business Value:** Shorter root-cause cycles and reusable organizational knowledge.

**Required Data:** Joined history across domains, stable keys/timestamps, prior investigation notes.

**Data Availability:** Requires additional ERP integration and new case storage; unknown for quality/maintenance.

**AI Involvement:** Rules/decomposition for evidence; LLM for narrative and candidate questions only.

**Proposed User Experience:** Timeline/evidence graph with “verified” and “hypothesis” separation, owner assignment and exportable case report.

**Technical Requirements:** Domain APIs, snapshot service, case repository, evidence linking, provenance and access controls.

**Dependencies:** F05–F12 subset with confirmed data.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium–High.
**Implementation Priority:** P2.

**Measurable Success Indicators:** Cycle time, accepted-cause rate, reuse of prior cases, audit completeness.

**Risks and Limitations:** False causality and confirmation bias; incomplete joins.

**Validation Required:** Work through historical cases with operations/finance to validate evidence requirements and review workflow.

---

## F16 — Statistical Demand and Material Forecasting

**Category:** Advanced analytics / predictive intelligence
**Origin:** Industry-informed

**Business Problem:** Planning and replenishment need forward estimates; intuition or a single average can create shortages and excess stock.

**Proposed Solution:** Start with seasonal-naive and statistical baselines by product/material, produce prediction intervals, backtest against held-out history, and only then consider ML. Never use an LLM to generate numeric forecasts.

**Target Users:** Planning, procurement, sales, management.

**Business Value:** Better inventory/service trade-offs and production plans.

**Required Data:** Historical orders/shipments, open orders, seasonality/calendars, promotions, lead times, BOM/yield, stable snapshots.

**Data Availability:** Requires new historical data pipeline; current app has no retained analytical history. Availability in ERP unknown.

**AI Involvement:** Classical statistics/ML; LLM only to explain assumptions after forecast is computed.

**Proposed User Experience:** Forecast with intervals, backtest accuracy, assumption panel and planner override feedback.

**Technical Requirements:** Snapshot storage, feature pipeline, backtest harness, drift/error monitoring, reproducibility.

**Dependencies:** F02, F07, F08 and sufficient clean history.

**Implementation Complexity:** High.
**Expected Business Impact:** Medium until validated; high if forecast beats baseline.
**Implementation Priority:** P3.

**Measurable Success Indicators:** WAPE/MASE versus baseline, bias, stockouts, excess inventory, override acceptance.

**Risks and Limitations:** Structural demand changes, promotional noise, short history and data leakage in backtests.

**Validation Required:** Confirm horizon, granularity, history depth and who owns overrides.

---

## F17 — What-If Scenarios and Capacity/Material Simulation

**Category:** Advanced analytics / scenario planning
**Origin:** Industry-informed

**Business Problem:** Managers cannot easily quantify the impact of demand changes, supplier delay or capacity constraints before committing.

**Proposed Solution:** Provide explicit assumption editors and deterministic simulation/optimization for material and capacity constraints, comparing scenarios with traces. Recommendations remain advisory; no automatic ERP write-back.

**Target Users:** Executives, production planning, procurement, finance.

**Business Value:** Quantified trade-offs and more resilient plans.

**Required Data:** Capacity calendars, routings, lead times, BOM, inventory, costs, demand scenarios and operating constraints.

**Data Availability:** Requires new data sources and validation; most constraints not evidenced in the current application.

**AI Involvement:** Optimization/simulation; LLM only to explain assumptions and results.

**Proposed User Experience:** Scenario comparison table/chart with editable assumptions, constraint warnings, and “no ERP action taken” label.

**Technical Requirements:** Solver/simulation service, versioned scenarios, validation rules, audit of assumptions.

**Dependencies:** F05–F09 and F16.

**Implementation Complexity:** Very high.
**Expected Business Impact:** Potentially high; unproven until data and solvers are validated.
**Implementation Priority:** P3.

**Measurable Success Indicators:** Scenario-to-decision usage, forecast error under scenarios, planner override rate.

**Risks and Limitations:** Invalid constraints produce misleading recommendations; adoption depends on planner trust.

**Validation Required:** Confirm real constraints, objective functions, approval authority and acceptable solver transparency.

---

## F18 — Arabic/English Management Reports with Traceability

**Category:** Reporting / localization
**Origin:** Repo-derived

**Business Problem:** The UI has bilingual strings but no evidenced reliable bilingual management report generation; manually prepared reports are slow and can diverge from approved figures.

**Proposed Solution:** Generate templated period reports from approved KPI snapshots, with deterministic tables and optional LLM narrative in Arabic or English, including RTL-safe layout, source/time footnotes and review workflow.

**Target Users:** Executives, analysts, finance, department managers.

**Business Value:** Faster reporting and consistent terminology/figures.

**Required Data:** Approved snapshots, KPI dictionary, report templates, terminology glossary, reviewer rules.

**Data Availability:** Bilingual UI strings exist; approved snapshots/templates require implementation and validation.

**AI Involvement:** Deterministic figures; LLM narrative only, with human review before distribution.

**Proposed User Experience:** Report builder with language switch, RTL preview, export to PDF/XLSX, source footnotes and approval status.

**Technical Requirements:** Report service, template engine, export tests, terminology catalog, evaluation of Arabic quality.

**Dependencies:** F02, F03, F14.

**Implementation Complexity:** Medium–High.
**Expected Business Impact:** Medium–High.
**Implementation Priority:** P2.

**Measurable Success Indicators:** Preparation time, correction rate, figure reconciliation, reviewer approval time.

**Risks and Limitations:** LLM wording can introduce unsupported claims; RTL/formatting defects reduce credibility.

**Validation Required:** Approve templates, terminology, reviewer authority and distribution list.

---

## Cross-feature notes

- No recommendation is prioritized merely because it uses AI; deterministic calculations own authoritative numbers throughout.
- F01/F02 are prerequisites for safe expansion and should not be skipped even if they have no visible "AI" label.
- F05–F13 depend on ERP data discovery; until proven, they are conditional proposals, not commitments.
- F16/F17 require historical snapshots, backtesting and operating constraints that the current repository does not contain.
