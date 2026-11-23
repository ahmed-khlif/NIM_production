# Batch A audit verification

Date: 2026-11-23

This document records the first correction batch from the security and reliability audit. The scope is intentionally limited to existing infrastructure: dependency hygiene, spreadsheet parsing, service-worker privacy, authenticated cache isolation, and realtime authorization. No new production business workflow was introduced and no database reset or migration redesign was performed.

## Corrections applied

- Replaced the direct `xlsx` dependency with the maintained `exceljs` path for client and material-profile exports and for XLSX imports. Tekla HTML-compatible `.xls` imports remain supported through a constrained HTML-table parser; binary legacy `.xls` files are not silently interpreted as XLSX.
- Updated the web runtime from Next `15.5.27` to `15.5.29`.
- Restricted the service worker to public shell assets (`/_next/static/`, `/assets/`, and explicitly listed public files). Navigations, API responses, authenticated pages, and other private same-origin GET requests are not cached.
- Logout now aborts in-flight authenticated requests and clears the complete TanStack Query cache, not only the current-user query. Auth request epochs prevent late responses from repopulating cleared state.
- Realtime sockets now retain their session token, revalidate it before each broadcast, disconnect revoked sessions, and apply role/recipient scoping. Broad events are limited to administrative/production-management roles; targeted events can be delivered with `recipientUserIds`.
- Removed real-looking password literals from authentication tests and replaced them with test-only values.
- Corrected the scoped planning timeline so an offer- or machine-specific board remains visible and actionable even when its current range has no events.
- Corrected compact material-report formatting, reliquat confirmation copy, maintenance bulk-selection feedback, machine bar-summary copy, and material-profile edit labels so the UI remains deterministic and accessible.
- Added workspace-level security overrides for patched transitive versions of `body-parser`, `deepmerge-ts`, `effect`, `js-yaml`, `multer`, `postcss`, `qs`, and `uuid`. The lockfile was regenerated and a frozen install completed successfully.
- Completed the Zod security migration: API, web, and shared validation now use Zod `4.6.6`, and the web uses `@hookform/resolvers` `4.1.3` so form error mapping remains compatible with Zod 4.

## Audit disposition

| Finding | Disposition |
| --- | --- |
| Spreadsheet dependency risk (`xlsx`) | Corrected in this batch. ExcelJS is used for supported XLSX workflows. Binary legacy `.xls` compatibility requires a representative file validation before being called complete. |
| Next.js vulnerable version | Corrected to `15.5.29`. |
| Service-worker privacy boundary | Corrected and covered by a focused policy test. |
| Logout/cache isolation | Corrected and covered by auth-client tests. |
| Realtime authorization and revocation | Corrected and covered by gateway tests. |
| Tracked environment/media/archive secrets | The tracked-file scan found no tracked `.env`, media, storage, key, or certificate files. Archive contents were not verified because no 7-Zip/RAR reader was available in the environment; no archive was extracted or modified. |

## Verification

The following checks were run during this batch:

- API typecheck: PASS
- Web typecheck: PASS
- API lint: PASS
- Web lint: PASS
- API test suite: PASS (31 files, 220 tests)
- Focused web auth/service-worker tests: PASS (8 tests)
- Full web test suite: PASS (12 files, 119 tests)
- `pnpm audit --prod`: PASS (0 vulnerabilities; 441 production dependencies, 129 optional dependencies).
- Prisma schema validation: PASS (`The schema at prisma\\schema.prisma is valid`)
- API production build: PASS (`tsc -p tsconfig.build.json`)
- Web production build: PASS (Next `15.5.29`, all 30 static pages generated)
- `git diff --check`: PASS

Prisma migrations are not reset or rewritten. The build emitted only the existing Next ESLint-plugin migration warning; it did not fail the build.

## Explicitly not completed in Batch A

- No new business features were added.
- No database reset was performed.
- No broad Prisma or Nest major-version upgrade was attempted. The required Zod v4 migration was completed with API, web, validation-package, and form-resolver tests.
- No archive cleanup was performed without being able to inspect the archive contents safely.
- Legacy binary `.xls` support was not claimed without a representative binary fixture.

Batch A is complete. Any future work should be a separately scoped feature or maintenance batch.
