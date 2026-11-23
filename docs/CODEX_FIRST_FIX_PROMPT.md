# Codex — NIM Production hardening prompt (first correction batch)

You are a senior NestJS/Next.js/Prisma engineer auditing the EXISTING NIM Production monorepo. **Do not rebuild from scratch.**

## Read first

1. Read `AGENTS.md`, README, docs and package manifests.
2. Inspect root workspace and complete lockfile.
3. Read `FULL_CODE_AUDIT.md` from the provided audit pack.
4. Verify each finding against the current checkout; the uploaded archive may be older than `main`.
5. Report TRUE / ALREADY FIXED / NOT REPRODUCED / NEEDS TEST for each P0/P1 item.

## Scope for first correction PR

Security/hygiene only; do not refactor all services.

1. Verify `.env` and uploads are not tracked and are excluded from source bundles; produce sanitized `.env.example`. Never print or commit secrets. Do not rotate credentials automatically: report what the owner must rotate securely.
2. Replace or safely upgrade `xlsx@0.18.5` in pieces and material-profile import/export, retaining current CSV/XLS/XLSX behavior and error messages where feasible. Add malformed/oversized workbook regression tests.
3. Resolve current Next.js/React versions from lockfile. Move to patched supported versions with necessary compatibility fixes, run full tests.
4. Change `web/public/sw.js` to cache only explicitly safe, public static resources. Never persist authenticated HTML or user-specific responses. Test logout and offline behavior on shared tablets.
5. Make manager/logout account switching clear private TanStack Query caches, cancel pending requests and reset session-specific UI state; test user A -> logout -> user B.
6. Tighten WebSocket broadcasting to authorized recipients and ensure session/account revocation stops existing sockets. Test connected user's disable/logout.

## Operating constraints

- Maintain existing API contracts, routes, Prisma schema and UI behavior unless essential for security; document any unavoidable change.
- Do NOT create commits/branches/push unless explicitly authorized.
- Do NOT add fake production data or remove business features.
- Add regression tests first for bugs when possible.
- Run root lint/typecheck/tests/build plus Prisma validate and a clean DB migration test if feasible.
- If environment prevents a command, report it as NOT EXECUTED, not PASS.

## Before editing

Provide a table with file paths, actual status of P0/P1 findings, proposed minimal changes and tests. Then implement this batch only; stop before manufacturing optimizations.

## Final report

Return changed files, exact tests/commands and results, security advisories addressed, remaining issues, and next targeted batch (cutting optimizer / bar-unit invariants). Do not say the app is production ready without deployment tests.
