# Configuration and Environment Reference

This document records **variable names and purposes only**. No secret, credential, token, tenant identifier, employee record or real endpoint value is reproduced. The repository already contains `.env.example`; do not overwrite it. If a deployment template is needed, copy the existing example and replace every value with a clearly fake placeholder.

Source of truth for this inventory: `src/config.ts:435–742`, `src/server.ts:10–69`, `src/runtime.ts:55–256` and route usage in `src/app.ts`. This is a source inventory, not proof that any variable is set correctly in the deployed VHD.

## 1. Runtime and startup

`package.json` defines the runtime contract:

- **Runtime:** CommonJS TypeScript application compiled by `tsc`; development uses `tsx --watch`. Both commands pass `--use-system-ca`. No `engines` field pins a Node version.
- **Development:** `npm run dev` starts `src/server.ts` via `tsx --watch`.
- **Build / production:** `npm run build` then `npm start` runs `dist/server.js`. Root `server.js` is a fallback loader that reports when compiled output is missing.
- **Verification scripts:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run smoke:d365`, `npm run smoke:ollama`, `npm run eval:chats`, `npm run hash-password`.
- **Optional MCP:** `npm run mcp` builds and starts a separate stdio MCP server (`src/mcp/local-server.ts`).

`src/server.ts` loads config, creates the runtime service graph (`src/runtime.ts`) and Express app (`src/app.ts`), selects HTTP or HTTPS when both certificate paths are configured, attaches WebSockets, listens, warms D365 metadata asynchronously, and handles SIGINT/SIGTERM shutdown. No container, reverse-proxy or service-manager definition is present in the repository.

## 2. Required services and network dependencies

| Dependency | Purpose | Evidence / caveat |
|---|---|---|
| Node.js process | Hosts Express API, static frontend, chat/SSE, WebSocket pairing | Single-process modular monolith; no external DB/queue evidenced. |
| Dynamics 365 F&O OData endpoint | Authoritative ERP data source (`/data`, `/data/$metadata`, entity sets) | Must be reachable from the Node process. Tenant, rights and entity availability are deployment facts, not source proof. HTTPS is required except for localhost (`src/config.ts:423–433`). |
| Microsoft Entra ID token endpoint | Recommended client-credentials OAuth for D365; static bearer fallback exists | `src/d365/auth.ts:33–230`, `src/runtime.ts:55–111`. No interactive user-delegated OAuth evidenced. |
| Ollama-compatible local runtime | Local LLM inference via `/api/chat` | Loopback URL validation; therefore the runtime must be reachable as localhost from Node. A separate VM requires a deliberate topology/security change. |
| Local filesystem | Optional conversation JSON, metadata cache, audit JSONL, user directory | File-backed state constrains horizontal scaling; OS permissions and retention are operational requirements. |
| TLS certificates (optional) | HTTPS for the app and required for device pairing route | Both `HTTPS_KEY_FILE` and `HTTPS_CERT_FILE` are required; certificate files are excluded from documentation and git. |
| Local LAN phone / browser | QR pairing and scanner workflow | Requires private LAN address, HTTPS and WebSocket reachability. |

## 3. Environment variable inventory

### 3.1 Core server and HTTP

| Variable | Purpose | Source |
|---|---|---|
| `NODE_ENV` | Deployment mode; affects secure-cookie default, HSTS and diagnostics. | `src/config.ts:546`, `:548–550`, `:690` |
| `HOST` | Bind address read directly by the server; default is non-loopback. | `src/server.ts:16–21` |
| `PORT` | Listening port. | `src/config.ts:593` |
| `TRUST_PROXY` | Trust one proxy hop for protocol/host resolution; affects WebSocket origin checks. | `src/config.ts:596`, `src/app.ts:118` |
| `REQUEST_BODY_LIMIT` | JSON body cap. | `src/config.ts:595` |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_CHAT_MAX` | Global and chat-specific in-process rate limits. | `src/config.ts:600–604` |
| `LOG_LEVEL` | Logging verbosity. Audit events are emitted regardless of level. | `src/config.ts:594`, `src/logger.ts:92–104` |
| `APP_API_KEY` | Deprecated and ignored; a warning is emitted when set. | `src/config.ts:437–439` |
| `HTTPS_KEY_FILE`, `HTTPS_CERT_FILE` | Both required together to enable local HTTPS. | `src/config.ts:694–697`, `:737–739` |

### 3.2 Authentication and sessions

| Variable | Purpose | Source |
|---|---|---|
| `USERS_FILE` | Path to the local JSON user directory. | `src/config.ts:686`, `src/auth/users.ts:34–120` |
| `SESSION_SECRET` | HMAC signing secret for stateless cookie sessions; required and at least 32 characters in production. Value must never be documented or committed. | `src/config.ts:552–563`, `src/auth/session.ts:62–79` |
| `SESSION_COOKIE_NAME` | Cookie name. | `src/config.ts:565–568` |
| `SESSION_TTL_MS` | Session lifetime. | `src/config.ts:688` |
| `SESSION_COOKIE_SECURE` | Adds `Secure` to the session cookie; defaults on in production or when HTTPS key is configured. | `src/config.ts:690`, `src/auth/session.ts:136–147` |
| `LOGIN_RATE_LIMIT_WINDOW_MS`, `LOGIN_RATE_LIMIT_MAX` | Login-specific rate limit. | `src/config.ts:691–692` |
| `APP_TRUST_USER_HEADER` | Configuration flag; no request-header authentication use was found in the inspected code. Do not enable in an untrusted network. | `src/config.ts:598` |

Roles are **not** configurable through an environment matrix. Only `admin`, `analyst` and `viewer` are accepted in the local user file, and no route-level role checks were found (`src/auth/users.ts:6,24,89–94`; `src/app.ts:198`).

### 3.3 Dynamics 365 F&O

| Variable | Purpose | Source |
|---|---|---|
| `D365_BASE_URL` | Base URL for the F&O OData `/data` service; `D365_URL` is a legacy alias. | `src/config.ts:440–465`, `:423–433` |
| `D365_URL` | Legacy alias for `D365_BASE_URL`. | `src/config.ts:440` |
| `D365_CLIENT_ID`, `D365_CLIENT_SECRET` | Recommended Entra client-credentials inputs. | `src/config.ts:467–480` |
| `D365_TOKEN` | Legacy static bearer token fallback; labelled legacy by config warnings. | `src/config.ts:469–479`, `src/runtime.ts:89–99` |
| `D365_TENANT_ID` | Used to derive the Microsoft OAuth v2 token endpoint. | `src/config.ts:482–491` |
| `D365_TOKEN_URL` | Explicit token endpoint; must be HTTPS without embedded credentials. | `src/config.ts:483–507` |
| `D365_SCOPE` | OAuth scope/audience; can be derived from `D365_BASE_URL` origin when omitted. | `src/config.ts:441`, `:509–523` |
| `D365_DATA_AREA` | Optional validated legal-entity/company scope. | `src/config.ts:613–616` |
| `D365_ENTITY_ALLOWLIST`, `D365_ENTITY_DENYLIST`, `D365_FIELD_ALLOWLIST`, `D365_FIELD_DENYLIST` | Entity/field access policy for query construction and metadata discovery. Production defaults must be reviewed. | `src/config.ts:621–624` |
| `D365_PAGE_SIZE`, `D365_ANALYTICS_MAX_ROWS`, `D365_MAX_RESPONSE_BYTES`, `D365_REQUEST_TIMEOUT_MS` | Paging, row/byte caps and timeout bounds. | `src/config.ts:612–619` |
| `D365_INCLUDE_COUNT` | Controls whether `$count` is requested. | `src/config.ts:620` |

### 3.4 Metadata cache

| Variable | Purpose | Source |
|---|---|---|
| `METADATA_CACHE_DIR` | Local directory for cached metadata. | `src/config.ts:540`, `:698–701` |
| `METADATA_MAX_BYTES` | Maximum metadata document size. | `src/config.ts:701` |
| `AI_METADATA_CACHE_TTL` | Cache lifetime, multiplied by 1000 ms in config. | `src/config.ts:699` |

### 3.5 Local model / Ollama

| Variable | Purpose | Source |
|---|---|---|
| `AI_PROVIDER` | Only `ollama` is active; non-Ollama values trigger a legacy warning. | `src/config.ts:525`, `:626–640` |
| `AI_ACTIVE_MODEL` | Selects an enabled entry from `AI_MODEL_REGISTRY`; must match the registry. | `src/config.ts:527–535` |
| `AI_MODEL_REGISTRY` | Configured model profiles/labels/capabilities exposed to the selector. | `src/config.ts:526`, `:632–635` |
| `OLLAMA_BASE_URL` | Loopback-only runtime endpoint. | `src/config.ts:536–538` |
| `OLLAMA_MODEL`, `OLLAMA_MODEL_LABEL` | Model profile and fallback browser label when no registry label applies. | `src/config.ts:527–534`, `:632–634` |
| `OLLAMA_NUM_CTX`, `OLLAMA_TIMEOUT`, `OLLAMA_TEMPERATURE`, `OLLAMA_THINKING` | Runtime context, request timeout, sampling and thinking controls. `OLLAMA_TIMEOUT` defaults to 300000 ms; the first timeout is retried once with an extended budget for cold local-model starts. | `src/config.ts:643–647`; `src/ai/ollama.ts:466–560` |
| `OLLAMA_MAX_PROMPT_CHARS`, `OLLAMA_MAX_COMPLETION_TOKENS` | Prompt and completion bounds. | `src/config.ts:647–648` |
| `AI_PROVIDER_COOLDOWN_MS`, `AI_PROVIDER_MAX_COOLDOWN_MS` | Provider cooldown bounds; the current provider set contains only local Ollama. | `src/config.ts:641–642` |
| `AI_MAX_TURN_COMPLETION_TOKENS`, `AI_MAX_TOOL_ITERATIONS`, `AI_MAX_RESULT_ROWS`, `AI_MAX_TOOL_RESULT_ROWS`, `AI_MAX_HISTORY_MESSAGES`, `AI_MAX_CONTEXT_CHARS`, `AI_MAX_SCHEMA_FIELDS`, `AI_MAX_GROUPS` | Bounds on generation, agent loops, tool results, conversation history, prompt context, schema exposure and grouping. | `src/config.ts:649–660` |
| `AI_ENABLE_READ_ONLY` | Config switch; `false` is ignored and forced back to `true`. The application is always read-only. | `src/config.ts:661`, `:732–735` |
| `AI_DIAGNOSTICS` | Diagnostics flag; ignored in production. | `src/config.ts:547–551`, `:662` |

Legacy cloud-related names are detected and warned about but do not create a provider path: `GROQ_API_KEY`, `GEMINI_API_KEY`, `CEREBRAS_API_KEY`, `SAMBANOVA_API_KEY`, `OPENROUTER_API_KEY`, `HUGGINGFACE_API_KEY`, `AI_FALLBACK_PROVIDERS`, `AI_PRIMARY_PROVIDER`, `AI_PROVIDER_ORDER`, `AI_FALLBACK_ENABLED` (`src/config.ts:228–390`). These names are listed only for configuration cleanup; no provider is enabled by them.

**Important operational caveat:** `src/runtime.ts:251` hardcodes `aiConfigured: true`. `/api/health` combines this with the provider status and metadata/D365 flags (`src/app.ts:124–158`), so the `configured` flag is not by itself evidence that Ollama is reachable or a model is installed.

### 3.6 Chat, conversations and attachments

| Variable | Purpose | Source |
|---|---|---|
| `CONVERSATION_STORE` | `file` or `memory`. | `src/config.ts:541–545`, `:664–670` |
| `CONVERSATION_FILE` | File path when the store is file-backed. | `src/config.ts:666` |
| `CONVERSATION_MAX_PER_USER`, `CONVERSATION_MAX_MESSAGES`, `CONVERSATION_RETENTION_DAYS` | Conversation limits and retention. | `src/config.ts:667–669` |
| `CHAT_IMAGE_MAX_BYTES`, `CHAT_IMAGE_MAX_PER_MESSAGE`, `CHAT_IMAGE_MAX_PER_CONVERSATION` | Image attachment bounds. | `src/config.ts:570–579`, `:671–675` |
| `CHAT_EXCEL_MAX_BYTES`, `CHAT_EXCEL_MAX_ROWS`, `CHAT_EXCEL_MAX_COLUMNS`, `CHAT_EXCEL_MAX_CELL_CHARS`, `CHAT_EXCEL_MAX_CONTEXT_CHARS`, `CHAT_EXCEL_MAX_PER_MESSAGE`, `CHAT_EXCEL_MAX_PER_CONVERSATION` | Workbook parsing and context bounds. | `src/config.ts:580–589`, `:676–684` |

### 3.7 Device connections

| Variable | Purpose | Source |
|---|---|---|
| `DEVICE_CONNECTION_SESSION_TTL_MS` | Pairing session lifetime. | `src/config.ts:704` |
| `DEVICE_CONNECTION_LAN_IP` | Private LAN IPv4 advertised in the QR URL. | `src/config.ts:705`, `:744–750` |
| `DEVICE_CONNECTION_MAX_SESSIONS_PER_USER` | Active session cap per user. | `src/config.ts:706` |

### 3.8 Financial-leakage thresholds

All variables in this group are configurable thresholds for deterministic rules in `src/config.ts:708–727`. They must be approved by finance before any business use.

`LEAKAGE_MARGIN_DROP_WARNING_PCT`, `LEAKAGE_MARGIN_DROP_HIGH_PCT`, `LEAKAGE_MARGIN_DROP_CRITICAL_PCT`, `LEAKAGE_LOW_MARGIN_WARNING_PCT`, `LEAKAGE_PURCHASE_INCREASE_WARNING_PCT`, `LEAKAGE_PURCHASE_INCREASE_HIGH_PCT`, `LEAKAGE_PURCHASE_INCREASE_CRITICAL_PCT`, `LEAKAGE_CUSTOMER_LOW_MARGIN_WARNING_PCT`, `LEAKAGE_CUSTOMER_LOW_MARGIN_HIGH_PCT`, `LEAKAGE_CUSTOMER_LOW_MARGIN_CRITICAL_PCT`, `LEAKAGE_CUSTOMER_MIN_REVENUE`, `LEAKAGE_PRODUCTION_VARIANCE_WARNING_PCT`, `LEAKAGE_PRODUCTION_VARIANCE_HIGH_PCT`, `LEAKAGE_PRODUCTION_VARIANCE_CRITICAL_PCT`, `LEAKAGE_INVENTORY_SLOW_DAYS`, `LEAKAGE_INVENTORY_EXPOSURE_WARNING`, `LEAKAGE_INVENTORY_EXPOSURE_HIGH`, `LEAKAGE_INVENTORY_EXPOSURE_CRITICAL`.

### 3.9 Audit

| Variable | Purpose | Source |
|---|---|---|
| `AUDIT_LOG_FILE` | Optional JSON-lines event destination. Audit events also go to stdout; file write failures are swallowed intentionally. No ERP values or secrets should be written there. | `src/config.ts:728`, `src/logger.ts:92–118` |

## 4. Safe placeholder guidance

The existing `.env.example` is the authoritative setup template. Because it contains credential-like setup notes, do not paste it into shared documentation. For a new environment, create a private copy and replace every value with a clearly fake placeholder:

```dotenv
# Placeholder only — never commit real values.
NODE_ENV=development
HOST=127.0.0.1
PORT=<port>
SESSION_SECRET=<generated-secret>
D365_BASE_URL=<internal-odata-base-url>
D365_TENANT_ID=<tenant-id>
D365_CLIENT_ID=<client-id>
D365_CLIENT_SECRET=<client-secret>
OLLAMA_BASE_URL=<loopback-ollama-url>
OLLAMA_MODEL=<installed-local-model>
USERS_FILE=<path-to-private-user-file>
HTTPS_KEY_FILE=<private-key-path>
HTTPS_CERT_FILE=<certificate-path>
```

No production value, real hostname, certificate, token or user record is included above. Validate every placeholder against the live deployment policy before use.

## 5. Configuration risks to review

1. Empty or overly broad D365 allowlists can expose more entities than intended; production policy needs explicit defaults and startup validation.
2. A loopback-only Ollama URL conflicts with a model runtime hosted on a different VM unless topology is deliberately changed.
3. `D365_TOKEN` static bearer and `APP_TRUST_USER_HEADER` must not be used outside tightly controlled development/isolated operation.
4. Local file state (users, conversations, metadata, audit) requires explicit OS permissions, backup and retention.
5. In-process rate limits and stateless sessions do not coordinate across replicas; there is also no server-side session revocation list.
6. `HOST` defaults to a non-loopback interface; network firewall and HTTPS must be reviewed, especially for camera/WebSocket pairing.
7. `/api/health` is public. Review whether its generic readiness, uptime and warning fields are acceptable for the deployment network.
8. `aiConfigured: true` is hardcoded; do not use it alone as a readiness signal.
9. Financial-leakage thresholds are operational assumptions, not audited accounting definitions.
