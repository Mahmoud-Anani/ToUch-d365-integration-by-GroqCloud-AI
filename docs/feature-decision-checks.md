# Practicality Checks for Proposed Features

This table answers the ten strategic questions required for every major recommendation. It is a decision aid, not a commitment to implement. "D365?" means *can Dynamics 365 F&O plausibly provide the data* — for most production/quality/maintenance items the answer is **conditional** because the live tenant configuration is unknown. "AI?" distinguishes deterministic math from LLM assistance. Full specifications are in [feature-specifications.md](feature-specifications.md).

| Feature | Real problem solved? | Data available? | D365? | Actually needs AI? | Deterministic alternative? | Operational benefit | Complexity | Extra infrastructure | Main risk | Success measure |
|---|---|---|---|---|---|---|---|---|---|---|
| F01 Governed access | Yes — shared identity/role labels vs department data rights | Roles yes; policy matrix no | Metadata yes; permissions admin-configured | No | Yes, policy engine | Lower disclosure/dispute risk | Medium | Policy store, audit sink | Policy too broad/narrow | Authorization tests, review completion |
| F02 Provenance | Yes — stale/partial figures drive decisions | Partial | Yes, via query metadata | No | Yes | Fewer wrong decisions | Low–Med | Provenance DTO, snapshot store | False confidence in wrong mapping | % responses with provenance |
| F03 Executive briefing | Yes — managers hunt across modules | Partial | Yes for mapped domains; production unknown | Optional wording only | Yes | Faster triage | Medium | Snapshot/job service | Alert fatigue | Review time, action closure |
| F04 Alerting | Yes — no ownership/acknowledgement today | Rules yes; owner routing no | Yes for existing signals | No | Yes | Faster detection/resolution | High | Scheduler, durable state | Noise, wrong thresholds | Time to detect/close, precision |
| F05 Plan vs actual | Yes — schedule adherence invisible | Unknown | Conditional on production module | No for math | Yes | Early intervention | High | ERP mapping, domain service | Production not in D365 | % orders with complete data |
| F06 Consumption/scrap | Yes — material loss cost | Unknown | Conditional on production/costing | Hypotheses only | Yes | Loss reduction | High | BOM/journals mapping | BOM/transaction semantics | Variance per good unit |
| F07 Inventory health | Yes — stock/working capital blind spots | Partial | Likely yes; dimensions unknown | No | Yes | Fewer expedites, lower stock | High | Snapshots, valuation rules | Reservation/valuation errors | Stockouts, excess value |
| F08 Supplier performance | Yes — supplier discussions lack evidence | Vendor yes; lines no | Likely yes | No | Yes | Better sourcing | High | PO/receipt adapter | Non-comparable cohorts | OTIF, lead time, PPV |
| F09 Delay diagnosis | Yes — cross-module root cause | Unknown | Conditional; quality/downtime maybe external | Narrative only | Rules first | Faster diagnosis | High | Event model, joins | False causality | Time to identify blocker |
| F10 Cost bridge | Yes — cost alert lacks explanation | Partial | Conditional on costing lines | No for amounts | Yes | Targeted cost action | High | Finance domain service | Allocation/close issues | Ledger reconciliation variance |
| F11 Profitability | Yes — revenue not contribution | Partial | Conditional on lines/COGS | Narrative only | Yes | Pricing/mix decisions | High | Allocation policy | Customer data exposure | Reconciled contribution |
| F12 Quality/returns | Yes — repeat defects costly | Return headers yes; quality no | Conditional on quality module | Clustering only | Statistics | Faster containment | High | Quality adapter, taxonomy | Return reason noise | Confirmed defect rate |
| F13 Maintenance | Yes — downtime impacts output | No | Conditional/additional CMMS | ML only later | Yes | Less lost output | High | Asset events, CMMS/IoT | Missing/labelled events | MTBF/MTTR, downtime cost |
| F14 Grounded assistant | Yes — self-service with safe boundaries | Partial | Via governed tools | Yes, for language | No (language task) | Reporting friction reduction | High | Policy guard, eval harness | Injection/leak/hallucination | Grounded answer, bypass tests |
| F15 Investigation workspace | Yes — cross-department cases | Unknown | Conditional | Narrative only | Rules/evidence graph | Faster root cause | High | Case store, snapshots | Confirmation bias | Cycle time, accepted causes |
| F16 Forecasting | Yes — planning uncertainty | No retained history | Conditional on history | No for numbers | Yes, statistical baseline | Inventory/service trade-off | High | Snapshot pipeline, backtests | Overfitting, short history | WAPE/MASE vs baseline |
| F17 What-if simulation | Yes — quantify trade-offs | Constraints unknown | Conditional | No for optimization | Yes, solver | Better planning | Very high | Solver, scenario store | Invalid constraints | Scenario-to-decision use |
| F18 Bilingual reports | Yes — manual reporting latency | UI strings yes; snapshots no | Via F02 snapshots | Narrative only | Yes | Faster consistent reporting | Med–High | Templates, export tests | Unsupported AI claims | Prep time, correction rate |

## Interpretation

- **Nine features (F01–F04, F07, F10, F11, F14, F18) have at least partial data or tooling already evidenced in the repository**, making them the realistic first wave — subject to governance and data validation.
- **Five features (F05, F06, F08, F12, F13) depend on ERP modules or external sources not yet proven**; they should start with a metadata/process discovery task, not a UI build.
- **F09, F15, F16 and F17 are genuinely cross-department or advanced**; they require the earlier features to create the data foundation.
- **Only F14 has an unavoidable AI component** (natural-language interaction). In all other cases deterministic calculations, statistics or optimization are more reliable for the authoritative result; AI is optional narration or hypothesis generation.
