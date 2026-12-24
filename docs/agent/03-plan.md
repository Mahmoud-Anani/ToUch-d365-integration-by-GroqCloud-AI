# 03 — Plan (Phase 3)

Ordered small tasks. Each task: show diff, run `npm run typecheck && npm run lint && npm test && npm run build`, update this file with status. No commit until a coherent phase is verified. No `any`, no secrets, no changes to `Staging/`.

## T1 — Fix baseline lint errors (15 unused vars)
- Acceptance: `npm run lint` PASS with zero errors; `typecheck`, `test`, `build` still PASS.

## T2 — Unify provider contract and fix staging metadata catalog
- Define `ErpDataProvider` (the existing `ErpReadClient` contract, plus `getCatalogData?()` and `testConnection?()`), implemented by `D365ODataProvider` (rename of `D365Client`) and `StagingJsonProvider` (rename of `StagingClient`). `DataSourceRouter implements ErpDataProvider` and forwards `getCatalogData()` / `testConnection()` to the active provider, with no fallback.
- Fix `MetadataService.fetchCatalog` to call `this.client.getCatalogData()` through the interface (remove the cast / CSDL-only path for staging).
- Acceptance: in STAGING mode `GET /api/metadata/status` returns `loaded:true`, `entityCount:23`, `dataSourceMode:'staging'`; `GET /api/metadata/search?q=SalesOrder` returns staging entity sets; no `"CSDL XML is not used"` error in any staging API. LIVE metadata still loads from disk cache/network.

## T3 — Harden StagingJsonProvider file discovery & structure parsing
- Replace hardcoded `ARRAY_MARKER` with streaming structure detection supporting direct arrays `[...]`, `{"value":[...]}`, `{"data":[...]}`, and single record `{...}`; handle whitespace, `@odata.context` prefix, UTF-8 BOM, empty/malformed/unreadable files without crashing.
- Record per-file diagnostics (`status`, `reason`, `recordCount`) in `StagingEntityInfo`/status; exclude bad files from queryable entities but expose the reason in `GET /api/data-source`.
- Acceptance: synthetic fixture tests (temp dir, never `Staging/`) for all structures + bad/empty files; profiler output for real `Staging/` unchanged (23 entities); `GET /api/data-source` `staging.reason` populated when a bad file exists.

## T4 — Staging query parity & company handling
- Align `$filter` translation with `src/query/filter.ts` typed validation (invalid filter → `ValidationError`), fix `collectParams` to emit parameters in predicate order directly, validate `$top`/`$skip`/`$orderby` (invalid → error instead of silent ignore), support `dataAreaId` company scoping consistent with LIVE `D365_DATA_AREA`, and keep `$select`/`$count`/pagination deterministic.
- Acceptance: unit tests comparing LIVE-style OData params vs staging SQL results for filter, sort, paging, select, count, company, invalid query; 3 real staging records verified by exact field values.

## T5 — Safe source switching, Live connection test, no fallback
- `POST /api/data-source` validates availability before `setUserMode` and returns an error (no silent fallback); `live.status` reflects a real `testConnection()` probe (cached briefly), `staging` exposes availability + diagnostics; add `POST /api/data-source/test` for "Test connection" with clear messages (auth failure, timeout, ERP unreachable, invalid mode).
- Invalidate all mode-keyed caches on mode change (metadata states, dashboard, intelligence, financial leakage) and ensure no cache crosses provider boundaries.
- Acceptance: switching to an unavailable mode returns 400/422 and does not mutate user mode; LIVE test connection reports real failure when ERP unreachable; switching STAGING↔LIVE without restart changes every API result with no stale reads.

## T6 — Backend-authoritative UI source selector & status
- Replace `localStorage` header in `public/intelligence.js` with backend-authoritative status shared with `public/app.js` (or a shared module); show active source, Live connection status, Staging availability/index status, meaningful error messages, and guard switching while operations are in flight. Preserve the existing design system and bilingual labels.
- Acceptance: browser shows active source on dashboard and intelligence pages; switching source updates all sections without restart; errors shown plainly.

## T7 — Entity/field alias coverage for staging features
- Extend `STAGING_ENTITY_ALIASES` and field maps only where genuinely equivalent to the 23 staging exports, so dashboard modules, breakdowns, AI tools, financial leakage, and intelligence read real staging records; absent entities/fields degrade with explicit "not present in staging snapshot" messages, never invented values.
- Acceptance: for every feature, at least 3 real staging records can be retrieved and compared field-by-field; unavailable modules show clear limitations.

## T8 — LLM evidence boundary & MCP parity
- Verify all AI tools (`ToolRegistry`), `Agent`, `ChatService`, and `src/mcp/local-server.ts` use the router-selected provider and pass only bounded relevant records (never whole entity files); if any prompt/tool path bypasses the provider, fix it.
- Acceptance: chat and MCP queries in STAGING mode return answers grounded in 3 verified staging records; prompt payloads contain only selected rows; LIVE unreachable produces a clear error, never staging fallback.

## T9 — End-to-end browser verification with Playwright
- Start real backend + frontend + Ollama; drive a real browser for every page/feature in STAGING and LIVE: happy path, empty result, invalid input, wrong credentials, ERP unreachable, LLM unreachable, switching source without restart; compare ≥3 records per feature against source records; ask LLM real business questions.
- Save screenshots and `docs/agent/04-e2e-report.md` (Scenario | Mode | Steps | Expected | Actual | PASS/FAIL). Fix every FAIL and re-run; mark LIVE data tests NOT TESTED with reason if ERP remains unreachable.

## Status
- [x] T1 — `npm run lint` PASS (0 errors); `typecheck`, `test` (27 files / 419 tests) PASS.
- [x] T2 — `ErpDataProvider` / `D365ODataProvider` / `StagingJsonProvider` + router-forwarded `getCatalogData()`; real STAGING probe: `GET /api/metadata/status` → `loaded:true, entityCount:26, source:"staging"`; `GET /api/metadata/search?q=SalesOrder` → 10 results; `GET /api/dashboard/overview` no longer emits CSDL error.
- [ ] T3
- [ ] T4
- [ ] T5
- [ ] T6
- [ ] T7
- [ ] T8
- [ ] T9
