# Touch El Zenouki – Intelligent Manufacturing & Decision Support Platform: Product Vision

## A. Current product position

The current product is a read-only D365 workspace with a bilingual native web UI, local sign-in, a fixed module browser, deterministic dashboard and financial-leakage analyses, a tool-grounded local assistant, workbook interaction, QR scanning and an MCP interface. The code is a modular Node/TypeScript/Express monolith with local JSON and in-process state. Its strengths are a real D365 adapter, metadata validation, bounded reads, deterministic analytics and a local model boundary. Limitations are narrow/uncertain production-domain coverage, no demonstrated fine-grained employee-to-ERP permissions, limited durable history, one process, no proven live infrastructure/model benchmarks, and no verified predictive analytics. It is not yet an MES, planning engine or autonomous agent.

## B. Future product vision

Create an internal decision-support platform where governed D365 facts, carefully defined KPIs, historical snapshots, additional quality/maintenance/shop-floor signals where justified, deterministic analytics and local LLM explanations work together. Every answer should show company/period, freshness, completeness, source evidence and uncertainty. Users receive exceptions and guided investigations, not opaque AI conclusions. All purchasing, production or inventory recommendations remain advisory until an explicitly approved workflow and controls exist.

## C. Value by user

- **Factory management:** concise daily exceptions, reconciled performance, accountable follow-up and cross-functional evidence.
- **Department managers and supervisors:** order/material/quality/downtime drill-downs, clear definitions and reason-coded actions.
- **Operational employees:** quick search, role-appropriate explanations, bilingual terminology and task context without exposing unrelated records.
- **Finance:** reproducible cost/variance calculations with ledger reconciliation and controlled currency/accounting rules.
- **Warehouse/procurement:** shortage, aging, supplier lead-time and price views with advisory recommendations.
- **Quality/maintenance:** recurring issue patterns linked to production and product outcomes, if source data is captured reliably.
- **Analysts:** self-service governed queries, reusable metric definitions, export and traceable reports.

## D. Feature ecosystem

An illustrative production variance investigation could begin with a deterministic exception on an order/product. The system would retrieve plan, output and consumption; resolve the applicable BOM/version; compare material issues and returns; check stock movement and supplier lots; add quality or downtime events only if their linkage is proven; then produce a variance bridge and list plausible explanations with evidence. The LLM can translate those facts into Arabic or English and suggest follow-up questions. It cannot invent a missing BOM link, claim causality from correlation, or make an ERP change. This scenario depends on production, inventory, procurement, quality and maintenance data not yet established in current integration.

## E. Practical business scenarios

Each scenario is a proposal. Product families are based on public Touch material; actual factory processes are not assumed.

1. **Morning executive exceptions.** Management lacks a quick cross-department picture. Use approved daily KPI snapshots, prior comparable period and owner thresholds. Deterministic exception ranking plus optional LLM plain-language summary. Show source time, scope, metric, variance and action owner. Benefit: quicker triage. First: KPI definitions, access policy and snapshots.
2. **Sales order backlog.** Commercial operations needs a list of open/late orders. Use order headers and, if available, lines, confirmations, delivery/ship dates and status history. Rules group by age/status; LLM explains patterns. Show aging buckets and drill-through. Benefit: service follow-up. First: confirm line entity and date semantics.
3. **Returns by product family.** Quality/after-sales sees rising returns. Use return headers plus line, product and reason codes; normalize by shipped quantity where possible. Statistical Pareto, LLM summarizes notes only. Show counts/rates and sample evidence. Benefit: focus investigation. First: verify line/batch linkage and denominators.
4. **Production order completion.** Supervisor needs planned vs reported output. Use production order, scheduled/started/ended statuses, RAF and unit conversions. Deterministic variance. Show order list and completion variance. Benefit: early schedule action. First: confirm D365 production entity and status workflow.
5. **Component consumption deviation.** Cost/production asks why a run used more material. Use effective BOM, actual issue/return journals and output by order. Compute normalized usage; AI proposes candidates only from evidence. Show component bridge with units and variance. Benefit: identify waste or setup issues. First: reconcile transaction signs and BOM dates.
6. **Scrap and yield trend.** Operations wants to distinguish low yield from high volume. Use good output, scrap quantities/reasons, rework and production totals. Deterministic yield by product/order/period; LLM narrates changes. Show rate with reason mix. Benefit: prioritize process improvement. First: confirm scrap capture consistency.
7. **Raw material shortage risk.** Planner wants to know which planned builds may be blocked. Use usable on-hand by warehouse, reservations, demand, lead times and planned orders. Deterministic availability projection. Show shortage date and implicated orders. Benefit: fewer expedites. First: establish inventory dimensions/reservation semantics.
8. **Aging/excess stock review.** Finance and warehouse review working capital. Use dated inventory transactions, on-hand and valuation, with item lifecycle/forecast demand. Rules/aging buckets; no AI for amounts. Show age, value and movement evidence. Benefit: reduce tied-up stock. First: validate valuation, currency and movement history retention.
9. **Supplier delivery performance.** Procurement needs evidence for vendor discussions. Use PO promised/confirmed/receipt dates and quantities by item. Calculate on-time-in-full and lead-time variability. Show comparable supplier cohort. Benefit: more reliable supply. First: define promised date and partial receipt rules.
10. **Purchase price variance.** Finance asks whether unit prices moved. Use comparable item/vendor purchase lines, currency, UOM and date. Deterministically normalize price and isolate currency effects. Show price bridge and contracts if available. Benefit: negotiation and budget control. First: validate currency rate and unit conversions.
11. **Production cost bridge.** Finance needs a reason for cost change. Use posted cost/ledger facts, production cost categories, output and standard/actual costing. Deterministic bridge; AI explains categories. Show reconciled account/order-level contributors. Benefit: target cost action. First: finance sign-off on allocation and close status.
12. **Repeated quality defect investigation.** Quality manager wants recurring defect types. Use nonconformance, test results, product/batch/serial, supplier lot and production order. Statistical clustering; LLM groups descriptions with human review. Show recurrence and links. Benefit: faster containment. First: confirm quality module use and taxonomy.
13. **Maintenance downtime impact.** Maintenance manager wants recurring asset failures tied to lost output. Use asset work orders, start/end downtime and production schedule. Calculate MTTR/MTBF and affected output. ML only after enough labelled history. Show asset event timeline. Benefit: prioritize maintenance. First: discover CMMS/D365 asset event capture.
14. **Working capital review.** Finance wants inventory and receivables/payables context. Use ledger/subledger balances, inventory valuation, due dates and currency. Deterministic reconciled measures; AI summarizes. Show trend, scope and exclusions. Benefit: cash planning. First: reconcile source balances and aging rules.
15. **Role-aware ERP question.** An employee asks in Arabic about an authorized KPI. Resolve identity/department policy before query; retrieve validated data and calculate totals; LLM explains with source and freshness. Show answer plus evidence and missing-data caveats. Benefit: lower reporting friction. First: implement F01 and bilingual grounded evaluations.
16. **Cross-functional late order diagnosis.** A planner asks why an order slipped. Join production timeline, material availability, purchase receipt, quality hold and downtime. Rules identify observed blockers; LLM explains hypotheses with confidence. Show event timeline, not asserted causation. Benefit: shorter investigation. First: reliable keys/timestamps across modules.
17. **Demand and build planning scenario.** Planner explores high/low demand. Use historical shipments, seasonality, open orders, lead times, capacity calendar and BOM. Statistical forecast and constrained simulation; LLM can explain assumptions. Show intervals, constraints and scenario comparison. Benefit: better planning. First: retain clean snapshots and backtest baseline.
18. **Product/customer margin decision.** Management sees revenue but needs contribution after returns and cost. Use sales/return lines, costs, discounts, currency and allocation rules. Deterministic contribution analysis; LLM narrates mix changes. Show bridge and excluded cost components. Benefit: informed pricing/mix. First: approve cost allocation and customer permissions.

## F. Long-term differentiation

The differentiation would come from combining the company’s governed operational context with cross-module analysis and follow-up traceability—not from a chatbot wrapper. Build a curated metric layer, historical snapshots, exception ownership, evidence-linked investigations, role-specific bilingual experience and backtested analytical methods. Proactive alerts should be explainable and tunable. Predictive models should beat simple baselines in historical tests and stay monitored. Scenario simulation should expose assumptions and constraints. Knowledge management can preserve approved metric definitions and resolution notes, never unreviewed AI explanations as facts.

## Phased direction

1. Make access, metric definitions, completeness and auditability trustworthy.
2. Extend data mapping and validate high-value sales/inventory/finance measures.
3. Prove production order and consumption use cases with operations/finance.
4. Add quality/maintenance only where process capture exists and can be linked.
5. Introduce forecasting and optimization after historical data and backtesting are ready.
6. Migrate toward NestJS/Next.js incrementally while preserving user workflows and contracts.
