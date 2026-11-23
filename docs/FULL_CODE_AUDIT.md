# NIM Production — Deep Source Code Audit and Remediation Plan

**Audit date:** 22 November 2026  
**Primary evidence:** user-supplied `apps(3).rar`, extracted into `api/` and `web/` (508 files).  
**Approach:** static inspection of source, schemas, SQL migrations, API controllers, security/authentication, critical services, frontend architecture and tests; cross-file scans. **NOT** an executed penetration test, complete runtime integration test, nor a complete line-by-line semantic verification of every file.

## 0. Executive judgement

**Keep the architecture. Do not rewrite the project.** This is a serious application with real industrial behavior and substantial domain complexity. However **do not approve workshop production deployment yet**, because the physical feasibility of cutting suggestions, dependency/security exposure, privacy of shared devices, operational validation of production consistency and a fully reproducible build need attention.

Strongest areas: modular NestJS backend, Postgres/Prisma relational model, explicit operation and quality history, versioned writes, some serializable transactions and SQL uniqueness constraints, advanced cutting optimizer (HiGHS MILP + fallback), operator tablet workflows, dedicated screens, useful tests, proper Argon2id hashing and session token hashing.

Most important risks: missing saw-kerf modeling in all optimization methods, insecure pinned `xlsx` version, credentials/media in the uploaded archive, over-broad service-worker caching, overly broad websocket broadcasts with no continuous session revocation, partial client cache cleanup at logout, lifecycle synchronization of bar-based and unit-based work, ambiguity in quality/dashboard counters, and inability to run a full clean workspace build from this `apps` subset.

## 1. What was actually provided

- **508 files total**: 318 under `api/`, 190 under `web/`.
- **33 SQL migration directories** in `api/prisma/migrations/`.
- `api/prisma/schema.prisma`: ~858 lines, 32 models, 23 enum definitions.
- `api/test`: 30 test files, ~215 `it`/`test` declarations.
- `web/test`: 11 test files, ~117 `it`/`test` declarations.
- Includes compiled `api/dist/`, `web/tsconfig.tsbuildinfo`, `api/.env`, and an uploaded-looking media file under `api/storage/media/`.
- The archive does **not** contain the monorepo root `pnpm-workspace.yaml`, root manifest/lockfile, or `packages/{types,validation,ui}`; these are required to run the whole workspace reproducibly.

**Verification boundary:** Existence of tests is not evidence of passing tests. Builds, Prisma deployment, E2E, network conditions and actual machine behavior were not executed. The archive may not match the latest GitHub state.

## 2. Detailed findings: verified code or high-confidence code risks

### F01 — P0 — Missing saw kerf and reusable offcut rules in cutting optimization

**Evidence:** `api/src/faconnage/cutting-optimizer.ts` `bestFitDecreasing()` subtracts only `requirement.lengthMm` when filling bars; `faconnage.types.ts` exposes only raw lengths and required lengths/quantities; the optimizer / relevant application sources have no explicit kerf/offcut threshold field. The HiGHS optimizer and the fallback use the same length-only abstraction.

**Impact:** The mathematical plan may fit exactly but the physical saw cuts consume length. Example: three pieces of 4,000 mm from a 12,000 mm bar appear to fit; at 3 mm per required cut, they do not. Whether every part needs a saw cut and any end-squaring allowance must be confirmed with NIM. An offcut of 400+ mm may be reusable stock, not waste.

**Fix:** Establish official machining policy (kerf in mm, cut count per bar, allowances, reusable threshold). Use one `physicalUsedLength` calculation shared by heuristic, exhaustive pattern generation, MILP and report metrics; persist a snapshot of policy with each approved cutting plan; distinguish unrecoverable waste versus reusable offcut.

**Acceptance tests:** exact-fit without kerf must be rejected with kerf; valid near-fit accepted; alternative raw lengths; mixed profiles; limit-stock; validation/recalculation consistency; invariants for approved bars and generated reports. Do not blindly encode 3 mm / 400 mm without NIM confirming them.

### F02 — P0 — Vulnerable Excel parsing dependency

**Evidence:** `api/package.json`: `"xlsx": "0.18.5"`; imported by `api/src/pieces/pieces.service.ts` and `api/src/material-profiles/material-profiles.service.ts`, which parse files received from users.

**Impact:** Public advisories report high-severity prototype-pollution and ReDoS weaknesses in this version. The software is handling untrusted spreadsheets.

**Fix:** Migrate to a maintained security-reviewed parser or patched distribution and re-run import/export behavioral tests. Retain file size and row limits and make malformed ZIP/spreadsheet parsing fail safely. Add import abuse tests and a dependency audit in CI.

**Reference:** https://security.snyk.io/package/npm/xlsx ; https://github.com/advisories/GHSA-5pgg-2g8v-p4x9

### F03 — P0 — Credentials and media included in shared archive

**Evidence:** `api/.env` is present (contains populated secret/admin-seed fields), and a client media file exists under `api/storage/media`. Actual values deliberately omitted from this report.

**Impact:** Credentials and business-related media should not appear in code-sharing bundles; exposure scope cannot be determined from an archive alone.

**Fix:** Remove from shared archives, enforce root `.gitignore` and deployment ignore rules, provide only sanitized `.env.example`, verify `git ls-files` in the real repository, rotate any exposed credentials, review access logs as necessary. Keep uploads in managed private volume or object storage, not source trees.

### F04 — P1 — Package security baseline for Next.js requires resolution

**Evidence:** `web/package.json`: `"next": "^15.1.3"`; missing workspace lockfile means **actual installed version is unknown**. Old releases in the 15.1.x line have multiple published advisories.

**Fix:** Check resolved `pnpm why next` and locked version, upgrade to a currently supported patched line after Next/React compatibility tests, rerun UI tests, build and security scan. Do not claim the deployed application is vulnerable solely from a caret range.

### F05 — P1 — Service worker caches all successful same-origin GETs too broadly

**Evidence:** `web/public/sw.js`: fetch handler handles any same-origin GET, calls `cache.put(request, copy)` for successful responses, and returns cached response offline.

**Impact:** Authenticated pages or user-specific HTML/assets may be persisted and served on shared workshop tablets. The service worker is not an offline-safe production command queue.

**Fix:** Allowlist immutable public static assets and a safe offline shell only; bypass API, authenticated routes and sensitive responses; use separate cache names and explicit logout cache cleanup. Write tests verifying no user-specific responses are persisted.

### F06 — P1 — Manager logout leaves business query cache in memory

**Evidence:** `web/features/auth/auth-provider.tsx`: `logout()` calls `logoutRequest()` and only `queryClient.setQueryData(["auth","me"], null)`. The operator flow (`operator-tablet-session-view.tsx`) removes `['tablet']` queries, but not an app-wide account-scoped cache policy.

**Impact:** On a shared browser, cached manager data can linger across logout/account switch until the cache is evicted. Not proof of access to protected backend endpoints, but a privacy and cross-account UI risk.

**Fix:** On logout and role/account switch, cancel outstanding requests, clear/remove user-scoped queries and reset volatile UI state. Persist no confidential production data in shared browser storage without explicit policy. Test two consecutive users on one browser.

### F07 — P1 — Realtime events broadcast to all connected manager sessions

**Evidence:** `api/src/realtime/realtime.gateway.ts`: `broadcast()` loops over all `server.sockets.sockets` and emits to any `client.data.auth`. No role/offer rooms or per-event visibility decisions.

**Impact:** Broad publication of event entity identifiers, timestamps and actors to all authenticated sockets, regardless of business visibility. Current event payloads are relatively small, but the design is not least privilege and can leak more if expanded.

**Fix:** Enforce role/resource-specific recipient rules and/or emit only non-sensitive invalidation signals. Test admin, manager, quality and operator visibility.

### F08 — P1 — WebSocket session is only validated at connect time

**Evidence:** `realtime.gateway.ts` authenticates in `handleConnection()`, stores `client.data.auth`, and only checks its existence on later broadcasts. No per-message/session-expiry recheck in `broadcast()`.

**Impact:** Disabling a user or revoking a session may not immediately disconnect an already-open socket, violating the spirit of immediate access revocation.

**Fix:** On account/session revocation, disconnect matching sockets; optionally periodically revalidate/expire sockets and verify authorization when sending. Test logout/disabling a user while socket remains open.

### F09 — P1 — Two overlapping manufacturing representations need invariants

**Evidence:** Prisma has `PieceUnit` statuses including `status`, `productionStatus`, `qualityStatus`; also `ProductionOperation` per unit, `CuttingBar`, `MachineBarAssignment`, `ProductionRun` for bar session, plus `NonConformity` and `QualityDisposition`.

**Impact:** Complexity is justified, but inconsistencies could arise (bar completed while a unit still pending, unit reworked while bar finalized, cancelled run with stale assignment). Static inspection does NOT establish that these bugs currently occur.

**Fix:** Document invariants and transition matrix and add database-backed integration tests for all cross-model flows (start/cancel/finish bar, release units, nonconformity, rework, partial quantities, equipment maintenance). Keep a single orchestrator for related state changes and audit events.

### F10 — P1 — Quality summary mixes inspections with unique units

**Evidence:** Prisma `QualityControl` has `cycle` and allows repeat inspections per piece unit. `api/src/dashboard/dashboard.service.ts` groups **all** quality controls by result and sets `inspectedUnits = conformUnits + nonConformUnits`.

**Impact:** After a unit fails inspection, is reworked and then passes, it can count in BOTH failed and conform events. That is valid as an inspection-event statistic, but not as the current conformity rate of distinct units. Could materially mislead workshop KPIs.

**Fix:** Define two separate metrics: total inspection events and latest/current quality result per distinct unit. Change UI labels, aggregation query and tests accordingly; preserve historical cycle analytics.

### F11 — P1 — Day boundaries may not use Tunisia timezone consistently

**Evidence:** `dashboard.service.ts` uses server local `setHours(0...)` for today, while trend grouping uses `DATE_TRUNC('day', ... AT TIME ZONE 'UTC')` and UTC date boundaries.

**Impact:** Counts near midnight may differ from the business day in `Africa/Tunis`, depending on host timezone and expected rules.

**Fix:** Choose `Africa/Tunis` for production reporting, store UTC, convert date-window boundaries predictably, test records around 23:00–01:00 local and different server TZ settings.

### F12 — P1 — Reproducible full verification unavailable in this archive

**Evidence:** no root pnpm workspace/lock, no `packages/*` dependencies, no `node_modules`; imports from `@nim/types`, `@nim/validation`, `@nim/ui`.

**Fix:** Run complete CI from repository root, including `pnpm install --frozen-lockfile`, `prisma validate`, migrate deploy to fresh DB, seed in test mode only, lint/typecheck/test/build for both apps, and E2E with real PostgreSQL. Provide exact logs and failing test names. Avoid overwriting existing migration history.

### F13 — P1 — Permission alignment needs client sign-off

**Evidence:** `api/src/machines/machines.controller.ts` gives both `ADMIN` and `PRODUCTION_MANAGER` the machine create/edit/delete endpoints. Original business specifications gave technical machine management primarily to Admin, with maintenance possibly shared.

**Impact:** Could be intentional evolution, but permission creep should be confirmed with NIM. Also operator session team max 2 should be verified against shared Zod schemas, which are absent in this archive.

**Fix:** Generate an API method-by-role matrix from controller decorators, compare with signed business rules, add 403 integration tests. Confirm machine creation/deactivation ownership and operator/helper headcount.

### F14 — P2 — Very large service and frontend files

**Evidence:** `api/src/pieces/pieces.service.ts` 2158 lines; `api/src/production/tablet-production.service.ts` 1862; `web/features/pieces/pieces-view.tsx` 1994; `web/features/auth/auth-client.ts` 1970; `web/features/quality/quality-view.tsx` 1325.

**Impact:** Harder regression review, accidental API/UI coupling and risky changes.

**Fix:** Split by use-case only after tests and high-priority fixes; preserve public contracts. Good boundaries: piece import, piece CRUD, images, search; tablet machine session vs run lifecycle vs NC; API client by domain; table filters/actions/dialogs.

### F15 — P2 — CSS and UI design tokens inconsistent

**Evidence:** `web/app/globals.css` and many `web/features/*` pages still use literal `slate-*` classes and hard-coded colors beside NIM tokens. Some print templates hardcode different reds (e.g., `#e30613`, `#dc0000`).

**Impact:** Dark-mode inconsistency, increased maintenance and failure to follow the minimalist black/white/red identity.

**Fix:** Establish semantic design tokens, theme-safe component variants, responsive tablet states, semantic status badges. Migrate incrementally, not a big-bang redesign. Visual regression screenshots at 375 / 768 / 1440 px.

### F16 — P2 — Corrupted French strings and spelling

**Evidence:** `api/src/planning/planning.service.ts` contains `VÃ©rifiez`, `paramÃ¨tres`, `Ã `; material catalog uses user-facing `Longeure` in service and UI.

**Fix:** UTF-8 check, correct displayed strings, accept legacy column aliases for import compatibility, but export the proper `Longueur` heading. Add tests for error messages and header mapping.

### F17 — P2 — Login attempt limiter is process-local

**Evidence:** `api/src/auth/auth.service.ts` and `api/src/operators/operator-auth.service.ts` use `Map` for failed login counters.

**Impact:** Limits reset on restart and are not shared between instances. Current design may suffice for a single local deployment with additional edge protections.

**Fix:** For public/multi-instance deployment, use shared Redis/DB-backed or reverse-proxy rate limiting and retention policy. Include lockout UX without enabling account enumeration.

### F18 — P2 — In-memory realtime and dashboard invalidation not multi-instance ready

**Evidence:** `api/src/realtime/realtime.service.ts` uses a local Set of subscribers; `DashboardService` uses local TTL Map caches and subscribes to local events.

**Impact:** With multiple NestJS replicas, one instance's writes may not invalidate or broadcast to clients attached to another instance.

**Fix:** Document single-instance constraint; if scaling, use transactional outbox + shared event bus / Socket.IO adapter and invalidate metrics globally. Avoid Redis until demonstrably needed.

### F19 — P2 — Dashboard progress semantics need clarification

**Evidence:** `dashboard.service.ts` counts `COMPLETED`, `QUALITY_PENDING`, `ACCEPTED`, and `REJECTED` in `completedUnits` for manufacturing progress.

**Impact:** Correct for physically manufactured quantity; wrong if UI labels this simply “finished successfully” without quality distinction.

**Fix:** Label it “Fabrication terminée” and keep a separate “Contrôle conforme” percentage and rejected count. Define denominator, archived behavior and time window in user-visible help text.

### F20 — P2 — Media persistence and retention need deployment design

**Evidence:** `api/src/pieces/piece-image.storage.ts` uses local filesystem storage; archive includes a file under `api/storage/media/`.

**Impact:** In containerized or multi-node deployment, local file storage must use persistent private volume or proper object storage; backup/recovery and privacy rules must cover uploads.

**Fix:** Keep server-side file validation, move media root to persistent private storage outside source tree, restrict access through authorized endpoints, backup media and database together.

### F21 — P2 — Unclear offline-write readiness

**Evidence:** `web/public/sw.js` implements GET caching and an offline error fallback. `web/components/pwa/offline-status.tsx` indicates connectivity, but no robust IndexedDB command queue + server idempotency key + reconciliation workflow appears in provided files.

**Fix:** Do NOT claim production writes work offline. Keep read-only online-required actions clearly blocked, then design an explicit offline command protocol as a later phase.

### F22 — P2 — Repository artifacts and environment hygiene

**Evidence:** `api/dist/`, `web/tsconfig.tsbuildinfo`, environment and uploaded media included in the archive. Next dev allowed origin is a fixed LAN IP in `web/next.config.ts`.

**Fix:** Update ignore files, archive/export scripts, reproducible builds, env-based allowedDevOrigins and least-privilege deployment. Never package live environment files.

### F23 — P2 — Audit retention and permission enforcement need operational proof

**Evidence:** Prisma `HistoryEvent` exists and core services create audit records in transactions, while some models use cascade deletes for dependent media/session metadata.

**Risk:** “Never delete history” is a deployment and database privilege policy, not guaranteed solely by application-level coding.

**Fix:** Add policy tests on cancellations, media deletion, user disable, offer archive and bar removal; protect history table permissions at DB level, document retention/privacy constraints and restore tests.

### F24 — P2 — Production UX regression risk from feature size

**Evidence:** Operator session screen, pieces view, quality view and machine detail are each very large. Each has extensive filters, actions and dialogs.

**Fix:** Perform physical tablet scenarios: 1–2 touches to validate next unit; readable machine and piece; visible unsynced/offline state; avoid accidental finish/cancel; gloves-friendly controls and error recovery. Break up components only after behavior is protected with UI tests.

## 3. Security — balanced assessment

Positive verified controls:

- `argon2.argon2id` for passwords.
- Session tokens generated from `randomBytes`, stored as SHA-256 hashes with secret pepper; HttpOnly cookies, `SameSite=Lax`, `Secure` when production.
- Auth guards use server-side session validation per HTTP request, including disabled account validation.
- `helmet()`, restricted CORS origins, mutating-request Origin rejection when Origin is supplied, global whitelist/transform ValidationPipe and stable exception filter.
- Explicit roles on many controllers; uploads have some file-size checks; storage keys prevent path traversal.
- Multiple use cases run in transactions and sometimes use `Serializable` isolation and SQL locking.

These are meaningful safeguards, but are not a substitute for dependency updates, role matrix testing, websocket revocation, shared-device cache hygiene and a security audit on a real deployment.

## 4. Workflow-by-workflow quality checklist

| Workflow | Present in source | What to validate before go-live |
|---|---|---|
| Auth/user lifecycle | Yes | role 403 matrix; disable while connected; stale cache; password reset |
| Clients/affaires | Yes | archive/restore preserving links; client isolation; print/export escaping |
| Pieces/exemplars | Yes | import duplicate handling; unit quantity adjustment after plan |
| Material profiles | Yes | normalization, aliases, missing weights, secured Excel parser |
| Façonnage | Yes (advanced) | kerf, offcuts, raw stocks, solver fallback, physics and objective |
| Plan validation | Yes | revision invalidation, reapproval, reserved units, rollback |
| Cutting bars | Yes | cross-offer isolation, release/unassign, bar-item invariants |
| Machine assignments | Yes | maintenance blocking, priority and concurrent assignment |
| Operator sessions | Yes | max 2 people/machine; no simultaneous sessions; identity and device sharing |
| Production run | Yes | duplicate start/finish/cancel, concurrent operators, partial runs |
| Quality/NC | Yes | cycle changes, dispositions, retests, reject/rework state propagation |
| Planning calendar | Yes | operator/machine overlaps, DST/Tunisia date, cancellation |
| History | Yes | all transitions, append-only guarantees, immutable references |
| Dashboard | Yes | current units vs inspection events, timezone, staleness, definitions |
| Realtime | Yes | recipient visibility, disabling connected users, reconnect |
| Offline | Limited | do not promise offline mutation yet |
| Frontend UX | Many screens | tablet and mobile physical tests, semantic tokens, keyboard |

## 5. Technical mapping: where to work

### Core backend

- `api/src/auth/*`, `users/*`, `operators/operator-auth.*`: sessions, role/user lifecycle. Keep Argon2id; fix logout/cache/revocation and centralized limiter later.
- `api/src/machines/*`, `assignments/*`: machine status, scheduling/assignment guards; test maintenance and concurrent transitions.
- `api/src/pieces/*`, `material-profiles/*`: piece exemplar lifecycle, media and Excel parsing; upgrade parser and split imports.
- `api/src/faconnage/cutting-optimizer.ts`, `highs-cutting-solver.ts`, `faconnage.service.ts`: kerf/offcut physical constraints across all optimization paths, plan validation.
- `api/src/cutting-bars/*`: bar-to-machine placement and historical membership.
- `api/src/production/production.service.ts`, `tablet-production.service.ts`: two production flows; prove cross-model invariants.
- `api/src/quality/*`: inspections, nonconformities and rework/dispositions.
- `api/src/planning/*`: schedule dates, locks, overlap and UTF-8 strings.
- `api/src/dashboard/*`: KPI semantics, correct denominators and dates.
- `api/src/history/*`, `notifications/*`: traceability and event delivery.
- `api/src/realtime/*`: broadcast recipient checks, session revocation, multi-instance constraints.
- `api/prisma/schema.prisma`, `prisma/migrations/*`: model/constraint review, migration reproducibility.

### Frontend

- `web/features/auth/*`, `components/realtime/*`: query-cache hygiene and connection lifecycle.
- `web/public/sw.js`, `components/pwa/*`: safe offline-shell cache policy.
- `web/features/operator/*`: tablet production critical path, touch ergonomics.
- `web/features/pieces/*`, `features/offers/*`, `features/assignments/*`: pieces -> façonnage -> bars -> machine assignments.
- `web/features/quality/*`, `features/history/*`, `features/planning/*`: operational consistency and clarity.
- `web/features/dashboard/*`: quality KPI clarification, trends, density.
- `web/features/users/*`, `features/machines/*`, `features/settings/*`: admin permissions, machine maintenance, material catalog.
- `web/components/ui/*`, `web/app/globals.css`: shadcn UI consistency, NIM tokens and accessibility.

## 6. Recommended implementation batches

### Batch A — Security and source hygiene (must do first)

1. Verify tracked `.env`/media; remove from archives and rotate potentially exposed credentials.
2. Replace or patch `xlsx@0.18.5`; run malicious/malformed spreadsheet regression tests.
3. Resolve installed Next.js/React versions from actual lockfile and update safely.
4. Add tests asserting the service worker never caches authenticated pages; fix worker.
5. Clear manager query caches on logout/account switch and disconnect/revoke websocket clients.

**Exit criteria:** No credentials/media in source archive, resolved dependencies free of known high/critical advisories, protected pages not stored in PWA cache, logout/account-disable behavior verified.

### Batch B — Factory correctness

1. Agree kerf/end-trim/offcut policy with NIM.
2. Implement one shared physical length equation in optimization and reports.
3. Verify all HiGHS/heuristic/fallback paths give feasible plans.
4. Write Postgres integration tests for bar/run/unit/quality state transitions.
5. Verify max 2 operators per machine and planning overlap rules.

**Exit criteria:** Physical bar feasibility; no duplicate/contradictory unit or bar state under concurrent calls; audit events always correct.

### Batch C — Operational confidence

1. Run full workspace install, lint, typecheck, Prisma validate, migrations, test, build.
2. Fix reporting semantics (unique inspected units vs inspection events; Tunisia business-day boundaries).
3. Test actual production workflow with representative NIM Excel files and tablet interactions.
4. Verify backup/restore of Postgres + media and network reconnection.

**Exit criteria:** Reproducible clean deployment and signed-off workshop acceptance scenarios.

### Batch D — Maintainability and visual consistency

1. Split >1000-line service and view modules behind regression tests.
2. Standardize NIM semantic tokens and shadcn components.
3. Fix French text encoding, import/export headings, responsive/keyboard behaviors.
4. Instrument key workflows and profile slow endpoints.

**Exit criteria:** No behavior regression; consistent light/dark UI; performance acceptable at real data volumes.

### Batch E — Later features

Only after the above: durable offline production command queue, QR scanning, refined analytics, expansion of stock/reusable drops, advanced reporting and multi-instance real-time architecture.

## 7. Verification commands to run from the full repository root

```bash
pnpm install --frozen-lockfile
pnpm --filter @nim/api prisma:generate
pnpm --filter @nim/api prisma:validate
pnpm --filter @nim/api lint
pnpm --filter @nim/api typecheck
pnpm --filter @nim/api test
pnpm --filter @nim/api build
pnpm --filter @nim/web lint
pnpm --filter @nim/web typecheck
pnpm --filter @nim/web test
pnpm --filter @nim/web build
pnpm audit --prod
```

With a disposable PostgreSQL instance, separately test migrations with `prisma migrate deploy` and actual integration/E2E tests. The commands above are suggestions, not commands executed in this audit. Back up data before any production migration.

## 8. Release gates

**NO-GO** if any of the following remain unverified: exposed/reused credentials, insecure spreadsheet parser, optimizer generating physically infeasible bars, missing production concurrency tests, unexplained status discrepancies, protected browser caching, no reproducible clean build/migration, or no backup/restore test.

**GO** only after NIM signs off on cut parameters and real bar workflows; all high-priority automated tests and production-build checks pass; mobile/tablet operational acceptance is completed; security and data retention reviews are documented.

## 9. Scope and evidentiary limits

- Static source evidence supports each cited location above. The risk ranking is an engineering recommendation, not a proven exploit or production incident.
- `P0` means address before live deployment, not necessarily immediate application breakage.
- No live environment, real workshop network, running database, full workspace, lockfile, browser automation or CI logs were available with the `apps(3).rar` archive.
- Actual security version of installed Next is unknown; `package.json` only specifies a semver range.
- No actual user or customer identifiers, credentials or media content were reproduced in this report.
