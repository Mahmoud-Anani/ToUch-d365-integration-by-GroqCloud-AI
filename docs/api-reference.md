# API Reference (Source Inventory)

Routes below were inventoried from `src/app.ts:114–713` and `src/http/auth-routes.ts:42–127`. No OpenAPI contract is currently generated. Bodies/responses are summarized from source, not tested against a running deployment.

## 1. Boundary and middleware order

`/api/health` is registered at `src/app.ts:124` before identity middleware (`:170`) and `requireSession` (`:198`), so it is public. `/api/auth/*`, the phone pairing callback (`src/app.ts:187–197`), `/login` and `/device-scan/:id` are also public by design. All remaining `/api/*` routes require only a valid session — not a particular role — because `src/app.ts:198` uses `requireSession` and no route-level role guard was found. Model identifiers are protected separately at `src/app.ts:200–206`.

| Order | Middleware / boundary | Evidence |
|---|---|---|
| 1 | Request ID, security headers, strict JSON parser with body limit | `src/app.ts:120–122` |
| 2 | Public health route | `src/app.ts:124–158` |
| 3 | Same-origin guard, auth identity resolution, auth router | `src/app.ts:169–179` |
| 4 | Global in-process rate limit on `/api` | `src/app.ts:181` |
| 5 | Public pairing callback with its own limiter | `src/app.ts:183–197` |
| 6 | `requireSession` for remaining `/api` routes | `src/app.ts:198` |
| 7 | Route-specific chat/device/upload limits, validation, service call | `src/app.ts:208–606` |
| 8 | `/api` JSON 404, static/login pages, final error converter | `src/app.ts:608–710` |

Same-origin guard details: safe methods pass; state-changing requests reject a disallowed `Sec-Fetch-Site` or cross-origin `Origin`; requests with neither header are allowed (`src/http/security.ts:42–76`).

## 2. Authentication and health

| Method / path | Purpose and contract | Client / notes |
|---|---|---|
| GET `/api/auth/me` | Current public user/session state | `public/login.js:209`, `public/app.js:1175` |
| POST `/api/auth/login` | Username/password JSON → session cookie and user or public auth error | Login form; login-specific rate limiter (`src/http/auth-routes.ts:66`) |
| POST `/api/auth/logout` | Clear session cookie | `public/app.js:1165` |
| GET `/api/health` | Generic readiness/degraded status, uptime, metadata/D365/AI status and selected warnings | **Public**; `ai.configured` is hardcoded true in `src/runtime.ts:251` |
| GET `/api/ai/models` | Browser-safe configured local model profiles and availability | Authenticated; actual model identifiers returned here, unlike generic health (`src/app.ts:200–206`) |

Example — public liveness/readiness probe (no secrets):

```bash
curl -s https://app.example.internal/api/health
```

Illustrative response shape (values are examples only):

```json
{
  "application": "Touch El-Zanouki Business Intelligence",
  "status": "degraded",
  "version": "2.0.0",
  "readOnly": true,
  "ai": { "available": false, "configured": true },
  "d365": { "configured": true, "authMode": "clientCredentials" },
  "metadata": { "loaded": true, "stale": false },
  "authRequired": true
}
```

Example — login (placeholders only):

```bash
curl -s -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"username":"<username>","password":"<password>"}' \
  https://app.example.internal/api/auth/login
```

## 3. Metadata and conversations

| Method / path | Inputs | Purpose / response | Evidence |
|---|---|---|---|
| GET `/api/metadata/status` | — | Cache/catalog status plus configured flags | `src/app.ts:252–261` |
| GET `/api/metadata/search?q=&limit=` | `q` required, max 200 chars; limit capped 25 | Entity search results | `:263–275` |
| GET `/api/metadata/entities/:name?fieldContains=&maxFields=` | name ≤200, field filter ≤100, fields max 500 | Entity schema, properties, keys, navigation, truncation state | `:277–296` |
| GET `/api/metadata/entities/:name/related?limit=` | limit capped 100 | Metadata relationship summary | `:298–311` |
| POST `/api/metadata/refresh` | — | Refresh catalog, status/duration; audit event | `:313–326` |
| GET `/api/conversations` | — | Current user’s summaries | `:328–334` |
| POST `/api/conversations` | optional `{title}` | Create owned conversation, 201 | `:336–343` |
| GET `/api/conversations/:id` | — | Retrieve owned conversation | `:345–351` |
| PATCH `/api/conversations/:id` | `{title}` | Rename owned conversation | `:353–360` |
| DELETE `/api/conversations/:id` | — | Delete owned conversation, 204 | `:362–368` |

Observed frontend consumers: metadata status and refresh are used (`public/app.js:5098,5115`); conversation list/get/patch/delete are used (`:3994,4011,4902,4927`). Metadata search, entity schema, related, and `POST /api/conversations` were not found in current frontend calls; confirm with access logs before deprecation.

## 4. Chat and device sessions

| Method / path | Inputs | Purpose / response | Evidence |
|---|---|---|---|
| POST `/api/chat` | `message`, optional `conversationId`/`locale`/`images`/`files`/`model` | Complete turn and conversation/message JSON; chat rate limit | `src/app.ts:370–401` |
| POST `/api/chat/stream` | Same as chat | SSE `ready`, redacted `status`, `final` or `error`; heartbeat; abort on disconnect; no token streaming | `:403–494` |
| POST `/api/device-connections/sessions` | `modelId`, optional `qr-session`/`theme` | Create owner-bound pairing session and QR; requires HTTPS and private LAN IPv4 | `:208–236` |
| GET `/api/device-connections/sessions/:id` | — | Read owner’s pairing status | `:238–241` |
| DELETE `/api/device-connections/sessions/:id` | — | Cancel owner’s pairing, 204 | `:243–250` |
| POST `/api/device-connections/sessions/:id/pair` | `pairingToken`, optional `deviceLabel` | **Public** pairing callback; separate limiter. Pair token is the capability. | `:187–197` |

Example — SSE chat turn (placeholder session cookie):

```bash
curl -N -b cookies.txt -H 'Content-Type: application/json' \
  -H 'Accept: text/event-stream' \
  -d '{"message":"What changed in returns this month?","locale":"en"}' \
  https://app.example.internal/api/chat/stream
```

Event sequence:

```text
event: ready
data: {"conversationId":"<id>","title":"<title>","created":true}

event: status
data: {"phase":"<redacted-progress-phase>"}

event: final
data: {"conversation":{...},"message":{...}}
```

Error alternative: `event: error` with public error body plus `requestId`. Internal tool names, entity sets, fields and query details are stripped from `status` (`src/app.ts:453–457`).

WebSocket endpoints are mounted separately: `/api/device-connections/sessions/:id/socket` is used by the desktop app (`public/app.js:3541`) and `/api/device-connections/sessions/:id/mobile-socket` by the phone client (`public/connection-provider.js:45`). Inspect `src/device-connections/websocket.ts` for handshake and message contracts before external documentation.

## 5. Dashboard, financial leakage and spreadsheet

| Method / path | Inputs | Purpose / response | Evidence |
|---|---|---|---|
| GET `/api/users` | — | Legacy D365 `UserODatasCollection` top 100 raw response; session-only; no current frontend consumer found | `src/app.ts:496–502` |
| GET `/api/dashboard/overview?refresh=` | `refresh=true|1` to force | Overview cached/live data | `:505–511` |
| GET `/api/dashboard/analysis` | — | 35 fixed breakdown definitions + decision cards | `:513–518` |
| GET `/api/dashboard/analysis/:id/drilldown?key=` | breakdown ID + group key | Drill-down records | `:520–526` |
| GET `/api/dashboard/modules` | — | Fixed 15-module catalogue | `:528–530` |
| GET `/api/dashboard/modules/:id/records?search=&top=&skip=&scan=` | `top` capped 100; nonnegative `skip`; `scan=true|1` | Module data page/search/scan | `:532–548` |
| POST `/api/dashboard/modules/:id/records/export` | selected record/export request body | XLSX attachment, no-store | `:550–564` |
| GET `/api/financial-leakage/dashboard?dateFrom=&dateTo=&compareDateFrom=&compareDateTo=&company=` | optional period/company filters | Five deterministic threshold detectors | `:566–579` |
| POST `/api/spreadsheets/upload` | encoded workbook request | Bounded workbook parse; upload-specific limiter | `:581–587` |
| POST `/api/spreadsheets/export` | workbook/table data | XLSX attachment, no-store | `:589–606` |

Example — module records:

```bash
curl -s -b cookies.txt \
  'https://app.example.internal/api/dashboard/modules/products/records?search=<term>&top=25&skip=0'
```

Example — leakage dashboard with optional period filters:

```bash
curl -s -b cookies.txt \
  'https://app.example.internal/api/financial-leakage/dashboard?dateFrom=2026-01-01&dateTo=2026-03-31'
```

Export caveat: `buildRecordsWorkbook` validates field-name shape, bounds rows/columns and escapes formula-like text, but it formats the rows supplied by the client rather than re-querying D365 (`src/dashboard/excel.ts:5–13,113–127`). Do not treat an export as a server-verified ERP snapshot until provenance is added.

## 6. Static pages and 404 behavior

Unknown `/api/*` paths return a JSON 404 (`src/app.ts:608–612`). `/login`, `/login.html` and `/device-scan/:id` are public; `/device-scan/:id` validates a UUID-like id. A public asset allowlist is defined at `src/app.ts:614–630`. Other HTML GET requests redirect to login when unauthenticated and serve `index.html` when authenticated (`:646–673`).

## 7. General response and errors

Successful responses are route-specific; there is no single uniform envelope. Typed errors are converted by the final error middleware to `{error:{code,message,...}}` and include a request ID in logging/headers (`src/app.ts:675–710`). Common classes include validation, auth/forbidden, not found, D365 auth/upstream, AI unavailable/context/model, evidence unavailable and rate limit. SSE errors use an event named `error` containing the public error body and `requestId`. Do not assume upstream error text is safe; the D365 client maps auth status and attempts to strip stack traces.

## 8. Route evidence index

| Route group | Source lines | Authorization |
|---|---|---|
| Health | `src/app.ts:124–158` | Public |
| Auth | `src/http/auth-routes.ts:42–127`; mounted `src/app.ts:171–179` | Public |
| Pairing callback | `src/app.ts:187–197` | Public, pairing token |
| AI model catalog | `src/app.ts:200–206` | Session |
| Device sessions | `src/app.ts:208–250` | Session; owner checked |
| Metadata | `src/app.ts:252–326` | Session |
| Conversations | `src/app.ts:328–368` | Session; owner checked |
| Chat / SSE | `src/app.ts:370–494` | Session; chat limiter |
| Legacy users | `src/app.ts:496–502` | Session only |
| Dashboard | `src/app.ts:505–564` | Session only |
| Leakage | `src/app.ts:566–579` | Session only |
| Spreadsheets | `src/app.ts:581–606` | Session; upload limiter |

## 9. Further API contract work

For NestJS migration, first capture schemas in DTOs and OpenAPI, including ownership/authorization rules, paging/completeness, currency/unit semantics, `dataAreaId`, attachment bounds, SSE event variants, export provenance and compatibility-only routes. Then add contract tests against this source behavior before changing implementation.
