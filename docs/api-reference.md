# API Reference (Source Inventory)

Routes below were inventoried from `src/app.ts` and `src/http/auth-routes.ts`. No OpenAPI contract is currently generated. Bodies/responses are summarized from source, not tested against a running deployment. All API routes are session-protected except login/session bootstrap behavior and the phone pairing callback, subject to global same-origin/rate middleware; `/api/health` is protected by the later `/api` session requirement in the current middleware order.

## Authentication

| Method / path | Purpose and contract | Client / notes |
|---|---|---|
| GET `/api/auth/me` | Current public user/session state | `public/login.js`, `public/app.js` |
| POST `/api/auth/login` | Username/password JSON → session cookie and user or public auth error | Login form; login-specific rate limiter |
| POST `/api/auth/logout` | Clear session cookie | Auth route |
| GET `/api/health` | Readiness/degraded status, uptime, generic AI/D365/metadata status | Public route registered before session middleware; review the operational information exposed before network-wide deployment. |
| GET `/api/ai/models` | Browser-safe configured local model profiles and availability | Authenticated; actual Ollama model names are returned here, unlike generic health |

## Metadata and conversations

| Method / path | Inputs | Purpose / response |
|---|---|---|
| GET `/api/metadata/status` | — | Cache/catalog status plus configured flags |
| GET `/api/metadata/search?q=&limit=` | q required, max 200 chars; limit capped 25 | Entity search results |
| GET `/api/metadata/entities/:name?fieldContains=&maxFields=` | limits: name 200, field filter 100, fields max 500 | Entity schema, properties, keys, navigation, truncation state |
| GET `/api/metadata/entities/:name/related?limit=` | limit capped 100 | Metadata relationship summary |
| POST `/api/metadata/refresh` | — | Refresh catalog, status/duration; audit event |
| GET `/api/conversations` | — | Current user’s summaries |
| POST `/api/conversations` | optional `{title}` | Create owned conversation, 201 |
| GET `/api/conversations/:id` | — | Retrieve owned conversation |
| PATCH `/api/conversations/:id` | `{title}` | Rename owned conversation |
| DELETE `/api/conversations/:id` | — | Delete owned conversation, 204 |

## Chat and device sessions

| Method / path | Inputs | Purpose / response |
|---|---|---|
| POST `/api/chat` | message, optional conversationId/locale/images/files/model | Complete turn and conversation/message JSON; chat rate limit |
| POST `/api/chat/stream` | Same as chat | SSE `ready`, redacted `status`, `final` or `error`; heartbeat; abort on disconnect; no token streaming |
| POST `/api/device-connections/sessions` | modelId, optional qr-session/theme | Create owner-bound pairing session and QR; requires HTTPS and private LAN IPv4 |
| GET `/api/device-connections/sessions/:id` | — | Read owner’s pairing status |
| DELETE `/api/device-connections/sessions/:id` | — | Cancel owner’s pairing, 204 |
| POST `/api/device-connections/sessions/:id/pair` | pairingToken, optional deviceLabel | Public pairing callback registered before `requireSession`; separate limiter. Pair token is the capability; keep the route constrained to intended LAN deployment. |

## Dashboard, financial leakage and spreadsheet

| Method / path | Inputs | Purpose / response |
|---|---|---|
| GET `/api/users` | — | Legacy D365 `UserODatasCollection` top 100 endpoint |
| GET `/api/dashboard/overview?refresh=` | refresh true/1 to force | Overview cached/live data |
| GET `/api/dashboard/analysis` | — | Dashboard analysis breakdowns |
| GET `/api/dashboard/analysis/:id/drilldown?key=` | breakdown ID + group key | Drill-down records |
| GET `/api/dashboard/modules` | — | Fixed dashboard module catalogue |
| GET `/api/dashboard/modules/:id/records?search=&top=&skip=&scan=` | top capped 100; nonnegative skip | Module data page/search/scan |
| POST `/api/dashboard/modules/:id/records/export` | selected record/export request body | XLSX attachment, no-store |
| GET `/api/financial-leakage/dashboard?dateFrom=&dateTo=&compareDateFrom=&compareDateTo=&company=` | optional period/company filters | Deterministic threshold-based leakage dashboard |
| POST `/api/spreadsheets/upload` | encoded workbook request | Bounded workbook parse; upload-specific limiter |
| POST `/api/spreadsheets/export` | workbook/table data | XLSX attachment, no-store |

Unknown `/api/*` paths return a JSON 404. Static app pages/assets are served after auth with an explicit public asset allowlist; see `src/app.ts` lines around static handling. The WebSocket endpoint is mounted in `src/device-connections/websocket.ts`, not an HTTP route table; inspect its handshake and message contract before external documentation or security changes.

## General response and errors

Successful responses are route-specific; there is no single uniform envelope. Typed errors are converted by the final error middleware to `{error:{code,message,...}}` and include a request ID in logging/headers. Common classes include validation, auth/forbidden, not found, D365 auth/upstream, AI unavailable/context/model, and rate limit. SSE errors use an event named `error` containing the public error body and requestId. Do not assume the upstream error text is safe; D365 client attempts to strip stack traces and maps auth status.

## Further API contract work

For NestJS migration, first capture schemas in DTOs and OpenAPI, including ownership/authorization rules, paging/completeness, currency/unit semantics, `dataAreaId`, attachment bounds, and SSE event variants. Then add contract tests against this source behavior before changing implementation.
