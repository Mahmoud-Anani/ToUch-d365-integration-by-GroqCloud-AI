# Checklist of files read (Phase 1)

## Root / config / docs
- [x] `package.json`
- [x] `AGENTS.md`
- [x] `.gitignore`
- [x] `.env.example`
- [x] `.env` (key names only; no secret values printed)
- [x] `config/users.json` (hashes not reproduced)
- [x] `README.md` (auth section)
- [x] `docs/configuration-reference.md` (grep)
- [x] `docs/api-reference.md` (grep)
- [x] `docs/findings-register.md` (grep)

## Core backend
- [x] `src/config.ts`
- [x] `src/app.ts`
- [x] `src/server.ts`
- [x] `src/runtime.ts`
- [x] `src/errors.ts`
- [x] `src/logger.ts`
- [x] `src/d365/auth.ts`
- [x] `src/d365/client.ts`
- [x] `src/data-source/router.ts`
- [x] `src/data-source/aliases.ts`
- [x] `src/data-source/staging-store.ts`
- [x] `src/data-source/staging-client.ts`
- [x] `src/metadata/service.ts`
- [x] `src/query/builder.ts`
- [x] `src/ai/tools.ts`
- [x] `src/ai/agent.ts`
- [x] `src/ai/ollama.ts` (grep)
- [x] `src/mcp/local-server.ts`
- [x] `src/dashboard/service.ts`
- [x] `src/dashboard/modules.ts`
- [x] `src/http/intelligence-routes.ts`
- [x] `src/http/auth.ts`
- [x] `src/intelligence/erp.ts`
- [x] `src/http/auth-routes.ts` (grep)

## Frontend
- [x] `public/index.html`
- [x] `public/connection-provider.js`
- [x] `public/app.js` (key data-source sections)
- [x] `public/intelligence.js` (line 299)
- [x] `public/login.html`, `public/login.js`, `public/mobile-scan.html`, `public/mobile-scanner.js`, `public/qr-scanner.js` (file listing)

## Scripts / tests
- [x] `scripts/profile-staging.ts` (created and iterated in this session)
- [x] `scripts/smoke-d365.ts`
- [x] `scripts/hash-password.ts`
- [x] `tests/helpers.ts`
- [x] `tests/spreadsheet.test.ts` (grep)
- [x] `tests/erp-lifecycle-acceptance.test.ts` (grep)

## Data (read-only, profiled via script, never loaded wholesale)
- [x] `staging/*.json` — all 23 files profiled for structure, size, record count, field names/types, and 2 sample records; output in `docs/agent/staging-profile.txt`.

## Remaining to read in Phase 1
- [ ] `src/metadata/catalog.ts`, `src/metadata/parser.ts`, `src/metadata/business.ts`, `src/metadata/types.ts`
- [ ] `src/query/filter.ts`
- [ ] `src/ai/{prompt,tool-actions,intent,business,attachments,status,types}.ts`
- [ ] `src/analytics/{analytics,metrics}.ts`
- [ ] `src/dashboard/excel.ts`
- [ ] `src/intelligence/{service,metrics,leakage,predictive,assistants,crossDepartment,reporting,pdf}.ts` and `src/intelligence/or/*.ts`
- [ ] `src/financial-leakage/*.ts`
- [ ] `src/chat/*.ts`, `src/spreadsheet/*.ts`, `src/device-connections/*.ts`, `src/http/{rate-limit,role-guard,security}.ts`, `src/auth/*.ts`
- [ ] `public/app.js` (complete), `public/intelligence.js` (complete)
